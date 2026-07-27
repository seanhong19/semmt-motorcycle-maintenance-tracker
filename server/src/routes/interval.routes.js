import { Router } from 'express';
import prisma from '../lib/prisma.js';
import requireAuth from '../middleware/auth.js';
import { badRequest, notFound, requireFields, toInt } from '../lib/http.js';

/*
 * Mounted at /api/intervals — Prisma `ServiceInterval`.
 *
 * ServiceInterval has no userId. Ownership is reached through the motorcycle,
 * so every query filters on `motorcycle: { userId: req.userId }`.
 */
const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const { motorcycleId } = req.query;
  res.json(
    await prisma.serviceInterval.findMany({
      where: {
        motorcycle: { userId: req.userId },
        ...(motorcycleId ? { motorcycleId: String(motorcycleId) } : {}),
      },
      orderBy: { createdAt: 'asc' },
    }),
  );
});

router.post('/', async (req, res) => {
  requireFields(req.body, ['motorcycleId', 'itemName', 'intervalKm']);
  const motorcycleId = String(req.body.motorcycleId);

  // Confirm the caller owns the parent bike before attaching anything to it.
  const bike = await prisma.motorcycle.findFirst({
    where: { id: motorcycleId, userId: req.userId },
  });
  if (!bike) throw notFound('Motorcycle not found');

  const intervalKm = toInt(req.body.intervalKm, 'intervalKm');
  if (intervalKm <= 0) throw badRequest('intervalKm must be greater than 0');

  const interval = await prisma.serviceInterval.create({
    data: {
      motorcycleId,
      itemName: String(req.body.itemName).trim(),
      intervalKm,
      // Defaults to the bike's current odometer: "serviced as of now".
      lastServiceMileage:
        req.body.lastServiceMileage === undefined
          ? bike.currentMileage
          : toInt(req.body.lastServiceMileage, 'lastServiceMileage'),
    },
  });

  res.status(201).json(interval);
});

router.patch('/:id', async (req, res) => {
  const existing = await prisma.serviceInterval.findFirst({
    where: { id: req.params.id, motorcycle: { userId: req.userId } },
  });
  if (!existing) throw notFound('Service interval not found');

  const data = {};
  if (req.body.itemName !== undefined) data.itemName = String(req.body.itemName).trim();
  if (req.body.intervalKm !== undefined) {
    const intervalKm = toInt(req.body.intervalKm, 'intervalKm');
    if (intervalKm <= 0) throw badRequest('intervalKm must be greater than 0');
    data.intervalKm = intervalKm;
  }
  if (req.body.lastServiceMileage !== undefined) {
    data.lastServiceMileage = toInt(req.body.lastServiceMileage, 'lastServiceMileage');
  }

  res.json(await prisma.serviceInterval.update({ where: { id: req.params.id }, data }));
});

router.delete('/:id', async (req, res) => {
  const existing = await prisma.serviceInterval.findFirst({
    where: { id: req.params.id, motorcycle: { userId: req.userId } },
  });
  if (!existing) throw notFound('Service interval not found');
  await prisma.serviceInterval.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

export default router;
