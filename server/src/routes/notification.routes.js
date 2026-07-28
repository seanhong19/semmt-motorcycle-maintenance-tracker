import { Router } from 'express';
import prisma from '../lib/prisma.js';
import requireAuth from '../middleware/auth.js';
import { notFound, unauthorized } from '../lib/http.js';
import { testEmail } from '../lib/emails.js';
import { getMailer, sendMail, verifyMailer } from '../lib/mailer.js';
import { collectRemindersFor, sendRemindersTo } from '../lib/notifications.js';
import runReminderSweep from '../jobs/reminders.js';

/*
 * Mounted at /api/notifications.
 *
 * Everything below `router.use(requireAuth)` acts on the CALLING user only.
 * The one exception is /run, which sweeps every user — it is declared FIRST,
 * above that middleware, because it is for an external scheduler that has no
 * user session. It carries its own shared-secret check instead.
 */
const router = Router();

/**
 * Trigger the daily sweep from outside the process — a platform cron, GitHub
 * Actions, cron-job.org. Needed whenever the in-process scheduler cannot be
 * trusted to fire: multiple instances (each would send duplicates) or a host
 * that sleeps idle processes.
 *
 * Guarded by REMINDER_TRIGGER_SECRET. With no secret set the route stays off
 * rather than open — an unauthenticated "email all users" endpoint is not
 * something to leave lying around by accident.
 *
 * ACKNOWLEDGES IMMEDIATELY (202) and sweeps in the background.
 *
 * Awaiting the sweep before responding made the response time the sum of a
 * cold start, the SMTP handshake and every user's mail — comfortably past the
 * 30-second timeout most free cron services allow. The caller would report a
 * timeout for a job that had in fact started, which is both alarming and
 * useless as a signal. The scheduler only needs to know the request was
 * accepted; the outcome belongs in the server log.
 *
 * `?wait=true` restores the synchronous behaviour for manual testing, where
 * seeing the result matters more than responding quickly.
 */
router.post('/run', async (req, res) => {
  const secret = process.env.REMINDER_TRIGGER_SECRET?.trim();
  if (!secret) {
    throw notFound('Sweep trigger is disabled (REMINDER_TRIGGER_SECRET is not set)');
  }

  const provided =
    req.get('x-reminder-secret') ??
    req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (provided !== secret) throw unauthorized('Invalid trigger secret');

  const dryRun = req.query.dry === 'true';

  if (req.query.wait === 'true') {
    return res.json(await runReminderSweep({ dryRun }));
  }

  res.status(202).json({ accepted: true, dryRun, startedAt: new Date().toISOString() });

  // Nothing is awaiting this, so it must never reject — an unhandled rejection
  // would take the whole API process down with it.
  runReminderSweep({ dryRun }).catch((error) => {
    console.error('[reminders] background sweep failed:', error);
  });
  return undefined;
});

router.use(requireAuth);

/** Is the mailer configured, and do the credentials actually work? */
router.get('/status', async (req, res) => {
  const { mode } = getMailer();
  const check = await verifyMailer();
  res.json({
    mode,
    configured: mode !== 'console',
    ok: check.ok,
    error: check.error ?? null,
    hint:
      mode === 'console'
        ? 'No credentials in server/.env — mail is logged, not sent. See docs/gmail-setup.md.'
        : null,
  });
});

/**
 * What would be emailed right now, without sending it.
 *
 * `ignoreHistory` so this answers "what is wrong with my bikes?" rather than
 * "what is newly wrong since the last sweep" — otherwise checking twice in a
 * row shows an empty list and reads like a bug.
 */
router.get('/preview', async (req, res) => {
  const { items, nudges, skipped } = await collectRemindersFor(req.userId, {
    ignoreHistory: true,
  });
  res.json({
    wouldSend: items.length + nudges.length > 0,
    reason: skipped,
    count: items.length,
    items: items.map(({ reminder, motorcycle, projection }) => ({
      itemName: reminder.interval.itemName,
      motorcycle: `${motorcycle.motorcycleType} · ${motorcycle.plateNumber}`,
      status: reminder.status,
      remainingKm: reminder.remainingKm,
      dueAtKm: reminder.dueAtKm,
      // Make the estimate visible here too, so the preview cannot imply the
      // rider's own odometer said something it did not.
      mileageUsed: projection.mileage,
      estimated: projection.estimated,
      projectedKm: projection.projectedKm,
      daysSinceReading: projection.daysSinceReading,
    })),
    nudges: nudges.map(({ motorcycle, projection }) => ({
      motorcycle: `${motorcycle.motorcycleType} · ${motorcycle.plateNumber}`,
      lastReadingKm: motorcycle.currentMileage,
      daysSinceReading: projection.daysSinceReading,
      reason: projection.reason,
    })),
  });
});

/** Proves the Gmail credentials work. Ignores preferences on purpose. */
router.post('/test', async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw notFound('User no longer exists');

  const result = await sendMail({ to: user.userEmail, ...testEmail(user) });
  res.json({ ...result, to: user.userEmail });
});

/**
 * Send this user's digest now, regardless of what the last sweep already
 * covered — pressing "send" and getting nothing because yesterday's cron
 * already mentioned it would be indistinguishable from a broken button.
 * It still records the send, so the next sweep stays quiet.
 */
router.post('/send', async (req, res) => {
  res.json(await sendRemindersTo(req.userId, { ignoreHistory: true }));
});

export default router;
