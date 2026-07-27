/*
 * The reminder engine — server-side copy.
 *
 * Kept byte-compatible with client/src/lib/maintenance.js so the two sides can
 * never disagree about whether a bike is overdue. If you change one, change
 * both. (A shared workspace package would be the proper fix once the repo has
 * a root package.json; it deliberately does not yet.)
 */

/*
 * INFERRED BUSINESS RULE — still unconfirmed. The original design brackets the
 * threshold between 820 km ("Due soon") and 3,200 km ("OK"); 1000 reproduces
 * every card in the export. It may be intended as a percentage of intervalKm.
 */
export const DUE_SOON_THRESHOLD_KM = 1000;

export const STATUS = {
  OVERDUE: 'overdue',
  DUE_SOON: 'dueSoon',
  OK: 'ok',
};

export const STATUS_LABEL = {
  [STATUS.OVERDUE]: 'Overdue',
  [STATUS.DUE_SOON]: 'Due soon',
  [STATUS.OK]: 'OK',
};

export function deriveIntervalStatus(interval, currentMileage, avgKmPerDay) {
  const dueAtKm = interval.lastServiceMileage + interval.intervalKm;
  const remainingKm = dueAtKm - currentMileage;

  let status;
  if (remainingKm < 0) status = STATUS.OVERDUE;
  else if (remainingKm <= DUE_SOON_THRESHOLD_KM) status = STATUS.DUE_SOON;
  else status = STATUS.OK;

  const daysRemaining =
    avgKmPerDay && avgKmPerDay > 0 && remainingKm > 0
      ? Math.round(remainingKm / avgKmPerDay)
      : null;

  return {
    dueAtKm,
    remainingKm,
    overdueByKm: remainingKm < 0 ? Math.abs(remainingKm) : 0,
    daysRemaining,
    status,
    label: STATUS_LABEL[status],
  };
}

/** Overdue first, then by urgency — matches "Overdue items shown first". */
export function buildReminders(intervals, motorcycle) {
  if (!motorcycle) return [];
  return intervals
    .map((interval) => ({
      interval,
      ...deriveIntervalStatus(
        interval,
        motorcycle.currentMileage,
        motorcycle.avgKmPerDay,
      ),
    }))
    .sort((a, b) => a.remainingKm - b.remainingKm);
}

export function summariseReminders(reminders) {
  return reminders.reduce(
    (acc, reminder) => {
      if (reminder.status === STATUS.OVERDUE) acc.overdue += 1;
      else if (reminder.status === STATUS.DUE_SOON) acc.dueSoon += 1;
      else acc.ok += 1;
      return acc;
    },
    { overdue: 0, dueSoon: 0, ok: 0 },
  );
}
