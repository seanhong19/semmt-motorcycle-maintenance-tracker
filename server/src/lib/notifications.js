import prisma from './prisma.js';
import { STATUS, buildReminders } from './maintenance.js';
import { needsReadingNudge, projectMileage } from './projection.js';
import { nudgeEmail, reminderEmail } from './emails.js';
import { sendMail } from './mailer.js';

/*
 * Decides what a user should be emailed, and remembers what they were already
 * told.
 *
 * Preferences map straight onto this:
 *   notifyEmail            off  -> send nothing at all
 *   notifyServiceDue       on   -> include STATUS.DUE_SOON items
 *   notifyServiceOverdue   on   -> include STATUS.OVERDUE items
 *
 * Status itself is derived by lib/maintenance.js, the same module the dashboard
 * uses — except that the mileage fed into it is projected forward first (see
 * lib/projection.js), because currentMileage only moves when somebody opens the
 * app, and the whole point of a reminder is to reach the rider who has not.
 */

/*
 * An item already emailed about is repeated only after this long. Without a
 * ceiling, "notify once per status change" means a chain that goes overdue in
 * March is never mentioned again; with a daily repeat, it is mentioned 200
 * times. A fortnight is the compromise.
 */
const REPEAT_AFTER_DAYS = Number(process.env.REMINDER_REPEAT_DAYS ?? 14);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Has this interval already been reported in its current state?
 *
 * An escalation is never suppressed: "due soon" yesterday and "overdue" today
 * is new information, not a duplicate.
 */
function alreadyReported(interval, status, now) {
  if (!interval.lastNotifiedAt) return false;
  if (interval.lastNotifiedStatus !== status) return false;
  const age = (now.getTime() - new Date(interval.lastNotifiedAt).getTime()) / MS_PER_DAY;
  return age < REPEAT_AFTER_DAYS;
}

/**
 * Everything worth telling one user right now.
 *
 * @param {string} userId
 * @param {{ now?: Date, ignoreHistory?: boolean }} [options]
 *        `ignoreHistory` powers the preview and the manual /send, which should
 *        show what is wrong today rather than what is newly wrong since the
 *        last sweep.
 * @returns {Promise<{user, items, nudges, skipped}>}
 */
export async function collectRemindersFor(userId, { now = new Date(), ignoreHistory = false } = {}) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { user: null, items: [], nudges: [], skipped: 'user no longer exists' };

  if (!user.notifyEmail) {
    return { user, items: [], nudges: [], skipped: 'email notifications are turned off' };
  }
  if (!user.notifyServiceDue && !user.notifyServiceOverdue) {
    return {
      user,
      items: [],
      nudges: [],
      skipped: 'both due-soon and overdue alerts are turned off',
    };
  }

  const motorcycles = await prisma.motorcycle.findMany({
    where: { userId },
    include: { intervals: true },
    orderBy: { createdAt: 'asc' },
  });

  const items = [];
  const nudges = [];

  for (const motorcycle of motorcycles) {
    const projection = projectMileage(motorcycle, now);

    /*
     * A bike we cannot project for is the case the rider picked option 2 for:
     * ask for a reading instead of guessing. Its intervals are still evaluated
     * on the last known figure below — a bike already overdue at its last
     * reading is only more overdue now, so that reminder is safe to send.
     */
    if (needsReadingNudge(motorcycle, now)) {
      nudges.push({ motorcycle, projection });
    }

    const reminders = buildReminders(motorcycle.intervals, {
      ...motorcycle,
      currentMileage: projection.mileage,
    });

    for (const reminder of reminders) {
      const wanted =
        (reminder.status === STATUS.OVERDUE && user.notifyServiceOverdue) ||
        (reminder.status === STATUS.DUE_SOON && user.notifyServiceDue);
      if (!wanted) continue;
      if (!ignoreHistory && alreadyReported(reminder.interval, reminder.status, now)) {
        continue;
      }
      items.push({ reminder, motorcycle, projection });
    }
  }

  // Most urgent first, matching the dashboard's "Overdue items shown first".
  items.sort((a, b) => a.reminder.remainingKm - b.reminder.remainingKm);

  /*
   * Only nudge about a bike that is not already the subject of a reminder —
   * that email carries its own "confirm your reading" line.
   *
   * "Already the subject" has to mean recently, not just in this same run.
   * Checking only the current batch produced a reminder on day one and then a
   * nudge about the very same bike on day two, once dedup had removed its
   * items: two emails about one motorcycle on consecutive mornings.
   */
  const remindedBikeIds = new Set(items.map((i) => i.motorcycle.id));
  const standaloneNudges = nudges.filter(
    ({ motorcycle }) =>
      !remindedBikeIds.has(motorcycle.id) &&
      (ignoreHistory ||
        (nudgeIsDue(motorcycle, now) && !recentlyReminded(motorcycle, now))),
  );

  return {
    user,
    items,
    nudges: standaloneNudges,
    skipped:
      items.length === 0 && standaloneNudges.length === 0
        ? 'nothing is due or overdue'
        : null,
  };
}

/** Nudges repeat on the same fortnightly ceiling as reminders. */
function nudgeIsDue(motorcycle, now) {
  if (!motorcycle.lastNudgedAt) return true;
  const age = (now.getTime() - new Date(motorcycle.lastNudgedAt).getTime()) / MS_PER_DAY;
  return age >= REPEAT_AFTER_DAYS;
}

/** Did any of this bike's items go out inside the repeat window? */
function recentlyReminded(motorcycle, now) {
  return (motorcycle.intervals ?? []).some((interval) => {
    if (!interval.lastNotifiedAt) return false;
    const age = (now.getTime() - new Date(interval.lastNotifiedAt).getTime()) / MS_PER_DAY;
    return age < REPEAT_AFTER_DAYS;
  });
}

/** Write down what was just sent, so the next sweep does not repeat it. */
async function recordSent({ items, nudges }, now) {
  await Promise.all([
    ...items.map(({ reminder }) =>
      prisma.serviceInterval.update({
        where: { id: reminder.interval.id },
        data: { lastNotifiedAt: now, lastNotifiedStatus: reminder.status },
      }),
    ),
    ...nudges.map(({ motorcycle }) =>
      prisma.motorcycle.update({
        where: { id: motorcycle.id },
        data: { lastNudgedAt: now },
      }),
    ),
  ]);
}

/**
 * Build and send one user's mail.
 *
 * Sends nothing when there is nothing to say. An empty "you have 0 reminders"
 * every morning is how a sender earns a spam filter.
 *
 * @param {{ now?: Date, ignoreHistory?: boolean, dryRun?: boolean }} [options]
 */
export async function sendRemindersTo(userId, options = {}) {
  const { now = new Date(), dryRun = false } = options;
  const collected = await collectRemindersFor(userId, options);
  const { user, items, nudges, skipped } = collected;

  if (!user || (items.length === 0 && nudges.length === 0)) {
    return { sent: false, reason: skipped, count: 0 };
  }

  // One email either way: reminders carry any stale bikes along as extra rows,
  // so nothing is recorded as "told" that the rider was never actually told.
  const message =
    items.length > 0 ? reminderEmail(user, items, nudges) : nudgeEmail(user, nudges);

  if (dryRun) {
    return {
      sent: false,
      reason: 'dry run',
      count: items.length + nudges.length,
      subject: message.subject,
    };
  }

  const result = await sendMail({ to: user.userEmail, ...message });

  // Only record a send that actually left the building. In console mode
  // (no credentials) nothing was delivered, so nothing should be suppressed
  // next time.
  if (result.sent) await recordSent(collected, now);

  return {
    sent: result.sent,
    mode: result.mode,
    messageId: result.messageId,
    count: items.length + nudges.length,
    reminders: items.length,
    nudges: nudges.length,
    subject: message.subject,
    reason: result.sent ? null : 'mailer is in console mode (no credentials set)',
  };
}
