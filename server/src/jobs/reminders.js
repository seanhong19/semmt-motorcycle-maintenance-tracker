import prisma from '../lib/prisma.js';
import { sendRemindersTo } from '../lib/notifications.js';
import { isMailConfigured } from '../lib/mailer.js';

/*
 * The daily sweep: one digest per user, only when something is actually due.
 *
 * Users are processed one at a time on purpose. Gmail's free tier allows about
 * 500 recipients a day and throttles bursts; a Promise.all over every account
 * would be the fastest way to get the sending address rate-limited. Sequential
 * is more than fast enough for a project of this size, and one user's failure
 * must not abort everybody else's mail.
 */

/*
 * Only one sweep at a time.
 *
 * The trigger endpoint, the in-process cron and a manual Postman call can all
 * fire independently, and a slow sweep is exactly when someone retries. Without
 * this, each retry starts another full pass: concurrent passes open SMTP
 * connections in parallel, race each other to write the same lastNotifiedAt
 * rows, and can send the same rider two copies of the same digest. Overlapping
 * calls now return the run already in progress rather than starting a new one.
 */
let inFlight = null;

export async function runReminderSweep(options = {}) {
  if (inFlight) {
    console.warn('[reminders] a sweep is already running — joining it rather than starting another.');
    return inFlight;
  }
  inFlight = doSweep(options).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function doSweep({ now = new Date(), dryRun = false } = {}) {
  const startedAt = Date.now();

  if (!isMailConfigured() && !dryRun) {
    console.warn('[reminders] mail is not configured — running anyway, nothing will send.');
  }

  // Only users who could receive anything. The per-item preferences are
  // applied inside collectRemindersFor.
  const users = await prisma.user.findMany({
    where: { notifyEmail: true },
    select: { id: true, userEmail: true },
    orderBy: { createdAt: 'asc' },
  });

  const summary = { considered: users.length, sent: 0, skipped: 0, failed: 0, details: [] };

  for (const user of users) {
    try {
      const result = await sendRemindersTo(user.id, { now, dryRun });
      if (result.sent || (dryRun && result.count > 0)) summary.sent += 1;
      else summary.skipped += 1;
      summary.details.push({ email: user.userEmail, ...result });
    } catch (error) {
      summary.failed += 1;
      summary.details.push({ email: user.userEmail, error: error.message });
      // Keep going: one bad address must not stop the run.
      console.error(`[reminders] ${user.userEmail} failed:`, error.message);
    }
  }

  summary.ms = Date.now() - startedAt;
  console.log(
    `[reminders] ${dryRun ? 'dry run' : 'sweep'}: ${summary.sent} sent, ` +
      `${summary.skipped} skipped, ${summary.failed} failed (${summary.ms}ms)`,
  );
  return summary;
}

export default runReminderSweep;
