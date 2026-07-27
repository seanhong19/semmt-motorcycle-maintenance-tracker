import { Router } from 'express';
import prisma from '../lib/prisma.js';
import requireAuth from '../middleware/auth.js';
import { buildReminders, summariseReminders } from '../lib/maintenance.js';

/*
 * Mounted at /api/dashboard.
 *
 * Everything here is DERIVED, never stored — see src/lib/maintenance.js, which
 * is kept in lockstep with client/src/lib/maintenance.js so the two sides can
 * never disagree about whether a bike is overdue.
 */
const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const motorcycles = await prisma.motorcycle.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'asc' },
  });

  if (motorcycles.length === 0) {
    return res.json({
      motorcycles: [],
      motorcycle: null,
      reminders: [],
      summary: { overdue: 0, dueSoon: 0, ok: 0 },
    });
  }

  const requestedId = req.query.motorcycleId ? String(req.query.motorcycleId) : null;
  const motorcycle =
    motorcycles.find((m) => m.id === requestedId) ?? motorcycles[0];

  const intervals = await prisma.serviceInterval.findMany({
    where: { motorcycleId: motorcycle.id },
    orderBy: { createdAt: 'asc' },
  });

  const reminders = buildReminders(intervals, motorcycle);

  return res.json({
    // The selector needs every bike; the rest is for the selected one.
    motorcycles,
    motorcycle,
    reminders,
    summary: summariseReminders(reminders),
  });
});

export default router;
