import { Router } from 'express';
import prisma from '../lib/prisma.js';
import requireAuth from '../middleware/auth.js';
import { badRequest, notFound, requireFields, toInt } from '../lib/http.js';
import { removeUpload, toPublicUrl, uploadInvoice } from '../lib/upload.js';

/*
 * Mounted at /api/services — Prisma `Service`.
 *
 * Service has no userId; ownership goes through motorcycle.userId, so every
 * query filters on `motorcycle: { userId: req.userId }`.
 *
 * Serialisation contract the client depends on:
 *   - totalCost is Decimal(10,2) and serialises to a STRING ("182.50").
 *     Never coerce it to a float — that reintroduces the precision loss
 *     Decimal exists to prevent.
 *   - serviceDate is @db.Date and serialises to an ISO string.
 *
 * `uploadInvoice` is multer's .single('invoicePhoto'). It only touches
 * multipart requests, so JSON bodies (already parsed by express.json) pass
 * straight through and both content types work on the same route.
 */
const router = Router();
router.use(requireAuth);

const INCLUDE = { workshop: true, motorcycle: true };

/** Validates that the caller owns both referenced parents. */
async function assertOwnedParents(userId, motorcycleId, workshopId) {
  const [bike, shop] = await Promise.all([
    prisma.motorcycle.findFirst({ where: { id: motorcycleId, userId } }),
    prisma.workshop.findFirst({ where: { id: workshopId, userId } }),
  ]);
  if (!bike) throw notFound('Motorcycle not found');
  if (!shop) throw notFound('Workshop not found');
}

function parseDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw badRequest('serviceDate must be YYYY-MM-DD');
  return d;
}

function parseCost(value) {
  // Keep as a string all the way into Prisma so Decimal stays exact.
  const s = String(value).trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) {
    throw badRequest('totalCost must be a number with at most 2 decimal places');
  }
  return s;
}

router.get('/', async (req, res) => {
  const { motorcycleId } = req.query;
  res.json(
    await prisma.service.findMany({
      where: {
        motorcycle: { userId: req.userId },
        ...(motorcycleId ? { motorcycleId: String(motorcycleId) } : {}),
      },
      include: INCLUDE,
      orderBy: { serviceDate: 'desc' },
    }),
  );
});

router.get('/:id', async (req, res) => {
  const service = await prisma.service.findFirst({
    where: { id: req.params.id, motorcycle: { userId: req.userId } },
    include: INCLUDE,
  });
  if (!service) throw notFound('Service record not found');
  res.json(service);
});

router.post('/', uploadInvoice, async (req, res) => {
  requireFields(req.body, [
    'motorcycleId', 'workshopId', 'serviceDate', 'serviceMileage', 'totalCost',
  ]);
  const { motorcycleId, workshopId } = req.body;
  await assertOwnedParents(req.userId, String(motorcycleId), String(workshopId));

  const service = await prisma.service.create({
    data: {
      motorcycleId: String(motorcycleId),
      workshopId: String(workshopId),
      serviceDate: parseDate(req.body.serviceDate),
      serviceMileage: toInt(req.body.serviceMileage, 'serviceMileage'),
      totalCost: parseCost(req.body.totalCost),
      notes: req.body.notes?.trim() || null,
      invoicePhoto: req.file ? toPublicUrl(req.file.filename) : null,
    },
    include: INCLUDE,
  });

  res.status(201).json(service);
});

router.patch('/:id', uploadInvoice, async (req, res) => {
  const existing = await prisma.service.findFirst({
    where: { id: req.params.id, motorcycle: { userId: req.userId } },
  });
  if (!existing) throw notFound('Service record not found');

  const data = {};
  if (req.body.serviceDate !== undefined) data.serviceDate = parseDate(req.body.serviceDate);
  if (req.body.serviceMileage !== undefined) {
    data.serviceMileage = toInt(req.body.serviceMileage, 'serviceMileage');
  }
  if (req.body.totalCost !== undefined) data.totalCost = parseCost(req.body.totalCost);
  if (req.body.notes !== undefined) data.notes = req.body.notes?.trim() || null;

  if (req.body.motorcycleId !== undefined || req.body.workshopId !== undefined) {
    const motorcycleId = String(req.body.motorcycleId ?? existing.motorcycleId);
    const workshopId = String(req.body.workshopId ?? existing.workshopId);
    await assertOwnedParents(req.userId, motorcycleId, workshopId);
    data.motorcycleId = motorcycleId;
    data.workshopId = workshopId;
  }

  if (req.file) {
    data.invoicePhoto = toPublicUrl(req.file.filename);
    removeUpload(existing.invoicePhoto); // replaced — drop the old file
  }

  res.json(
    await prisma.service.update({
      where: { id: req.params.id },
      data,
      include: INCLUDE,
    }),
  );
});

router.delete('/:id', async (req, res) => {
  const existing = await prisma.service.findFirst({
    where: { id: req.params.id, motorcycle: { userId: req.userId } },
  });
  if (!existing) throw notFound('Service record not found');

  await prisma.service.delete({ where: { id: req.params.id } });
  removeUpload(existing.invoicePhoto);
  res.status(204).end();
});

export default router;
