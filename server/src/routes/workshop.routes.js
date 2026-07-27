import { Router } from 'express';
import prisma from '../lib/prisma.js';
import requireAuth from '../middleware/auth.js';
import { conflict, notFound, requireFields } from '../lib/http.js';

/*
 * Mounted at /api/workshops — Prisma `Workshop`.
 * Scoped by `userId: req.userId`.
 */
const router = Router();
router.use(requireAuth);

const FIELDS = [
  'workshopName',
  'workshopAddress',
  'workshopContact',
  'workshopWorkingHour',
];

router.get('/', async (req, res) => {
  res.json(
    await prisma.workshop.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'asc' },
    }),
  );
});

router.post('/', async (req, res) => {
  requireFields(req.body, FIELDS);
  const workshop = await prisma.workshop.create({
    data: {
      userId: req.userId,
      ...Object.fromEntries(FIELDS.map((f) => [f, String(req.body[f]).trim()])),
    },
  });
  res.status(201).json(workshop);
});

router.get('/:id', async (req, res) => {
  const workshop = await prisma.workshop.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!workshop) throw notFound('Workshop not found');
  res.json(workshop);
});

router.patch('/:id', async (req, res) => {
  const existing = await prisma.workshop.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) throw notFound('Workshop not found');

  const data = {};
  for (const f of FIELDS) {
    if (req.body[f] !== undefined) data[f] = String(req.body[f]).trim();
  }

  res.json(await prisma.workshop.update({ where: { id: req.params.id }, data }));
});

router.delete('/:id', async (req, res) => {
  const existing = await prisma.workshop.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) throw notFound('Workshop not found');

  /*
   * Service.workshop is onDelete: Restrict, so Postgres refuses the delete
   * while any service references it. Check explicitly and return a 409 the UI
   * can explain, rather than letting a raw P2003 surface as a 500.
   */
  const used = await prisma.service.count({ where: { workshopId: req.params.id } });
  if (used > 0) {
    throw conflict(
      `Cannot delete this workshop — ${used} service record${used === 1 ? '' : 's'} still reference${used === 1 ? 's' : ''} it.`,
    );
  }

  await prisma.workshop.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

export default router;
