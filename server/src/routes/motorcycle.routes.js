import { Router } from 'express';
import prisma from '../lib/prisma.js';
import requireAuth from '../middleware/auth.js';
import { conflict, notFound, requireFields, toInt } from '../lib/http.js';

/*
 * Mounted at /api/motorcycles — Prisma `Motorcycle`.
 * Every query is scoped by `userId: req.userId`.
 */
const router = Router();
router.use(requireAuth);

/** Loads a motorcycle the caller owns, or throws 404. */
async function ownedMotorcycle(id, userId) {
  const bike = await prisma.motorcycle.findFirst({ where: { id, userId } });
  if (!bike) throw notFound('Motorcycle not found');
  return bike;
}

router.get('/', async (req, res) => {
  res.json(
    await prisma.motorcycle.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'asc' },
    }),
  );
});

router.post('/', async (req, res) => {
  requireFields(req.body, ['plateNumber', 'motorcycleType', 'currentMileage']);
  const plateNumber = String(req.body.plateNumber).trim().toUpperCase();

  /*
   * plateNumber is @unique GLOBALLY, not per user. Check first so a clash
   * returns 409 rather than a raw Prisma P2002 -> 500. The message must not
   * reveal that the plate belongs to a different account.
   */
  if (await prisma.motorcycle.findUnique({ where: { plateNumber } })) {
    throw conflict('That plate number is already registered');
  }

  const bike = await prisma.motorcycle.create({
    data: {
      userId: req.userId,
      plateNumber,
      motorcycleType: String(req.body.motorcycleType).trim(),
      currentMileage: toInt(req.body.currentMileage, 'currentMileage'),
      avgKmPerDay: toInt(req.body.avgKmPerDay, 'avgKmPerDay', { optional: true }),
      // The figure typed at registration is a real reading taken now.
      mileageUpdatedAt: new Date(),
    },
  });

  res.status(201).json(bike);
});

router.get('/:id', async (req, res) => {
  const bike = await prisma.motorcycle.findFirst({
    where: { id: req.params.id, userId: req.userId },
    include: { intervals: { orderBy: { createdAt: 'asc' } } },
  });
  if (!bike) throw notFound('Motorcycle not found');
  res.json(bike);
});

/** Also serves the dashboard's "Update mileage" action. */
router.patch('/:id', async (req, res) => {
  const existing = await ownedMotorcycle(req.params.id, req.userId);

  const data = {};
  if (req.body.motorcycleType !== undefined) {
    data.motorcycleType = String(req.body.motorcycleType).trim();
  }
  if (req.body.currentMileage !== undefined) {
    data.currentMileage = toInt(req.body.currentMileage, 'currentMileage');
    /*
     * Only stamp the reading when the number actually moved. Saving the edit
     * form without touching mileage submits the same value back, and treating
     * that as a fresh reading would reset the staleness clock the reminder job
     * uses to decide whether its projection can still be trusted.
     */
    if (data.currentMileage !== existing?.currentMileage) {
      data.mileageUpdatedAt = new Date();
    }
  }
  if (req.body.avgKmPerDay !== undefined) {
    data.avgKmPerDay = toInt(req.body.avgKmPerDay, 'avgKmPerDay', { optional: true });
  }
  if (req.body.plateNumber !== undefined) {
    const plateNumber = String(req.body.plateNumber).trim().toUpperCase();
    const clash = await prisma.motorcycle.findUnique({ where: { plateNumber } });
    if (clash && clash.id !== req.params.id) {
      throw conflict('That plate number is already registered');
    }
    data.plateNumber = plateNumber;
  }

  res.json(await prisma.motorcycle.update({ where: { id: req.params.id }, data }));
});

router.delete('/:id', async (req, res) => {
  await ownedMotorcycle(req.params.id, req.userId);
  // Cascades to this bike's services and intervals (schema onDelete: Cascade).
  await prisma.motorcycle.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

export default router;
