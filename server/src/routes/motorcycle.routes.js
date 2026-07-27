import { Router } from 'express';
import requireAuth from '../middleware/auth.js';

/*
 * Mounted at /api/motorcycles
 *
 * Backed by the Prisma `Motorcycle` model:
 *   userId, plateNumber (@unique), motorcycleType, currentMileage, avgKmPerDay?
 *
 * Every query must be scoped by `userId: req.userId` — a user must never be able
 * to read or mutate another user's bikes.
 *
 * Schema notes:
 *   - `plateNumber` is @unique GLOBALLY, not per user. A collision with another
 *     user's plate must return 409, and the message must not leak that the plate
 *     belongs to someone else.
 *   - `avgKmPerDay` is nullable; the dashboard's day estimate depends on it.
 *   - Deleting a Motorcycle cascades to its Services and ServiceIntervals.
 *
 * Endpoints:
 *   GET    /      — list the caller's motorcycles
 *   POST   /      — create one for the caller
 *   GET    /:id   — fetch one (404 if not owned by the caller)
 *   PATCH  /:id   — update; used by "Update mileage" on the dashboard
 *   DELETE /:id   — delete (cascades to services + intervals)
 */
const router = Router();

router.use(requireAuth);

router.get('/', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: GET /api/motorcycles' });
});

router.post('/', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: POST /api/motorcycles' });
});

router.get('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: GET /api/motorcycles/:id' });
});

router.patch('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: PATCH /api/motorcycles/:id' });
});

router.delete('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: DELETE /api/motorcycles/:id' });
});

export default router;
