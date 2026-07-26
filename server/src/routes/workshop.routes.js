import { Router } from 'express';
import requireAuth from '../middleware/auth.js';

/*
 * Mounted at /api/workshops
 *
 * Backed by the Prisma `Workshop` model:
 *   userId, workshopName, workshopAddress, workshopContact, workshopWorkingHour
 *
 * Scope every query by `userId: req.userId`.
 *
 * ⚠ SCHEMA NOTE — the important one on this resource:
 * `Service.workshop` is declared `onDelete: Restrict`, NOT Cascade. Deleting a
 * workshop that still has service records will throw a Prisma foreign-key error
 * (P2003) rather than deleting anything. DELETE /:id must catch that and return
 * 409 with an explanation — the client currently has no delete affordance and no
 * confirm dialog designed for this, so the error path matters.
 *
 * Endpoints:
 *   GET    /      — list the caller's workshops
 *   POST   /      — create
 *   GET    /:id   — fetch one
 *   PATCH  /:id   — update
 *   DELETE /:id   — delete; 409 if services reference it (see above)
 */
const router = Router();

router.use(requireAuth);

router.get('/', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: GET /api/workshops' });
});

router.post('/', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: POST /api/workshops' });
});

router.get('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: GET /api/workshops/:id' });
});

router.patch('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: PATCH /api/workshops/:id' });
});

router.delete('/:id', (req, res) => {
  // TODO: implement — catch Prisma P2003 and return 409, do not 500
  res.status(501).json({ error: 'Not implemented: DELETE /api/workshops/:id' });
});

export default router;
