import { Router } from 'express';
import requireAuth from '../middleware/auth.js';

/*
 * Mounted at /api/services
 *
 * Backed by the Prisma `Service` model:
 *   motorcycleId, workshopId, serviceDate (@db.Date), serviceMileage,
 *   invoicePhoto?, totalCost (Decimal(10,2)), notes?
 *
 * `Service` has no `userId` — ownership is reached via `motorcycle.userId`, so
 * EVERY query must scope through the motorcycle:
 *
 *   where: { motorcycle: { userId: req.userId } }
 *
 * Serialisation contract the client already depends on:
 *   - `totalCost` is a Prisma Decimal and serialises to a STRING ("182.50").
 *     The client's formatCurrency() accepts a string. Do not coerce it to a
 *     float — that reintroduces the precision loss Decimal exists to avoid.
 *   - `serviceDate` is @db.Date and serialises to an ISO date string.
 *   - List responses should `include: { workshop: true, motorcycle: true }`;
 *     the History screens read `service.workshop.workshopName`.
 *
 * Endpoints:
 *   GET    /?motorcycleId=  — list, newest first
 *   POST   /                — create (consider bumping the matching
 *                             ServiceInterval.lastServiceMileage here)
 *   GET    /:id             — fetch one with workshop + motorcycle included
 *   PATCH  /:id             — update
 *   DELETE /:id             — delete
 *
 * Not stored, derived: the History detail pane shows "ODOMETER DELTA" — the
 * difference from the previous visit on the same bike. See getOdometerDelta()
 * in client/src/mocks/data.js for the shape the UI expects.
 */
const router = Router();

router.use(requireAuth);

router.get('/', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: GET /api/services' });
});

router.post('/', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: POST /api/services' });
});

router.get('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: GET /api/services/:id' });
});

router.patch('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: PATCH /api/services/:id' });
});

router.delete('/:id', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: DELETE /api/services/:id' });
});

export default router;
