import { Router } from 'express';
import requireAuth from '../middleware/auth.js';

/*
 * Mounted at /api/dashboard
 *
 * Aggregate read for the Dashboard screen. Nothing here is stored — it is all
 * derived from `Motorcycle` + `ServiceInterval`:
 *
 *   dueAtKm       = lastServiceMileage + intervalKm
 *   remainingKm   = dueAtKm - currentMileage
 *   daysRemaining = avgKmPerDay ? round(remainingKm / avgKmPerDay) : null
 *   status        = remainingKm < 0            -> 'overdue'
 *                 : remainingKm <= THRESHOLD   -> 'dueSoon'
 *                 : 'ok'
 *
 * ⚠ DO NOT REWRITE THIS FROM SCRATCH. It already exists and is verified against
 * the original design export in:
 *
 *   client/src/lib/maintenance.js
 *     deriveIntervalStatus()  buildReminders()  summariseReminders()
 *     DUE_SOON_THRESHOLD_KM
 *
 * That module is plain ESM with no browser dependencies, so it can be copied or
 * shared verbatim. Two things to carry across with it:
 *
 *   1. DUE_SOON_THRESHOLD_KM = 1000 is an INFERRED business rule, not a
 *      specified one. The design brackets it between 820 and 3,200. It may be
 *      intended as a percentage of intervalKm instead. Confirm before relying
 *      on it in production.
 *   2. Sorting is by remainingKm ascending, which puts overdue items first —
 *      matching the "Overdue items shown first" copy in the design.
 *
 * Keeping one implementation avoids the client and server disagreeing about
 * whether a bike is overdue.
 *
 * Endpoints:
 *   GET / ?motorcycleId=  — the selected bike, its derived reminders, and the
 *                           { overdue, dueSoon, ok } counts for the stat row.
 *                           Defaults to the caller's first motorcycle.
 */
const router = Router();

router.use(requireAuth);

router.get('/', (req, res) => {
  // TODO: implement — reuse the derivation from client/src/lib/maintenance.js
  res.status(501).json({ error: 'Not implemented: GET /api/dashboard' });
});

export default router;
