import cron from 'node-cron';
import runReminderSweep from './jobs/reminders.js';

/*
 * In-process daily scheduler.
 *
 * Defaults to 08:00 every day. Both the expression and the timezone are
 * configurable, because "8am" only means anything with a zone attached and the
 * server is not necessarily in the rider's:
 *
 *   REMINDER_CRON=0 8 * * *          five-field cron
 *   REMINDER_TZ=Asia/Kuala_Lumpur    IANA zone; defaults to the server's
 *   REMINDER_ENABLED=false           turn the schedule off entirely
 *
 * CAVEAT worth knowing before deploying: this runs *inside* the API process.
 * That is right for one long-lived server, and wrong in two situations —
 *   1. more than one instance behind a load balancer: every instance fires,
 *      and everyone gets duplicate mail;
 *   2. a host that sleeps idle processes (Render/Railway free tiers, most
 *      serverless): the timer never fires at all.
 * For either, set REMINDER_ENABLED=false and drive the job from outside with
 * POST /api/notifications/run and REMINDER_TRIGGER_SECRET.
 */

const DEFAULT_CRON = '0 8 * * *';

export function startScheduler() {
  if (process.env.REMINDER_ENABLED === 'false') {
    console.log('[reminders] scheduler disabled (REMINDER_ENABLED=false).');
    return null;
  }

  const expression = process.env.REMINDER_CRON?.trim() || DEFAULT_CRON;
  const timezone = process.env.REMINDER_TZ?.trim() || undefined;

  if (!cron.validate(expression)) {
    console.error(
      `[reminders] REMINDER_CRON is not a valid cron expression: "${expression}" — scheduler not started.`,
    );
    return null;
  }

  const task = cron.schedule(
    expression,
    async () => {
      try {
        await runReminderSweep();
      } catch (error) {
        // Never let a failed sweep take the API process down with it.
        console.error('[reminders] sweep failed:', error);
      }
    },
    { timezone },
  );

  console.log(
    `[reminders] scheduled "${expression}"${timezone ? ` (${timezone})` : ' (server time)'}.`,
  );
  return task;
}

export default startScheduler;
