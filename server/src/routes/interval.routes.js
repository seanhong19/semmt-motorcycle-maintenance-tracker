import { Router } from 'express';
import requireAuth from '../middleware/auth.js';

/*
 * Mounted at /api/intervals
 *
 * Backed by the Prisma `ServiceInterval` model:
 *   motorcycleId, itemName, intervalKm, lastServiceMileage
 *
 * `ServiceInterval` has no `userId`. Ownership is reached via
 * `motorcycle.userId`, so EVERY query here must scope through the motorcycle:
 *
 *   where: { motorcycle: { userId: req.userId } }
 *
 * The export never gave intervals a dedicated screen (its numbering skips "3");
 * the client edits them inside the Motorcycles edit drawer, which is why the
 * list endpoint is filtered by `?motorcycleId=`.
 *
 * Endpoints:
 *   GET    /?motorcycleId=  — list intervals for one of the caller's bikes
 *   POST   /                — create (body carries motorcycleId)
 *   PATCH  /:id             — update itemName / intervalKm / lastServiceMileage
 *   DELETE /:id             — delete
 *
 * Note: `lastServiceMileage` is what the reminder engine reads. Logging a
 * service should generally bump it — decide whether that happens here or in
 * service.routes.js, but do it in exactly one place.
 */
const router = Router();

router.use(requireAuth);

router.get('/', (req, res) => {
  // TODO: implement — filter by req.query.motorcycleId, scoped via motorcycle.userId
  res.status(501).json({ error: 'Not implemented: GET /api/intervals' });
});

router.post('/', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: POST /api/intervals' });
});

router.patch('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: PATCH /api/intervals/:id' });
});

router.delete('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: DELETE /api/intervals/:id' });
});

export default router;
