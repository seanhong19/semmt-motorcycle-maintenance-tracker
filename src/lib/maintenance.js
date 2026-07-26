/*
 * The reminder engine.
 *
 * The exported Dashboard (semmt_ui.html L7773) renders strings like
 * "120 km overdue · was due at 18,300 km" and "580 km left · due at 19,000 km
 * · ~14 days". None of that is stored — it is all derived from
 * ServiceInterval.lastServiceMileage + intervalKm against
 * Motorcycle.currentMileage, with the day estimate from avgKmPerDay.
 *
 * Components call these functions rather than receiving pre-computed display
 * values, because this is real application logic that the API pass will keep.
 */

/*
 * ⚠ INFERRED BUSINESS RULE — needs confirmation.
 *
 * The export gives no threshold. It shows 580 km and 820 km remaining as
 * "Due soon", but 3,200 km and 8,400 km as "OK", so the real cut-off is
 * somewhere in 820–3,200. 1000 reproduces all six exported cards correctly,
 * but it is a guess at the intended rule — it may well be meant as a
 * percentage of intervalKm rather than a flat distance.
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

/**
 * @param {{ id, motorcycleId, itemName, intervalKm, lastServiceMileage }} interval
 * @param {number} currentMileage        Motorcycle.currentMileage
 * @param {number|null} avgKmPerDay      Motorcycle.avgKmPerDay (nullable in schema)
 */
export function deriveIntervalStatus(interval, currentMileage, avgKmPerDay) {
  const dueAtKm = interval.lastServiceMileage + interval.intervalKm;
  const remainingKm = dueAtKm - currentMileage;

  let status;
  if (remainingKm < 0) status = STATUS.OVERDUE;
  else if (remainingKm <= DUE_SOON_THRESHOLD_KM) status = STATUS.DUE_SOON;
  else status = STATUS.OK;

  // avgKmPerDay is optional in the schema, so the day estimate is optional too.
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

/**
 * Derives every interval for a motorcycle and sorts them the way the exported
 * Dashboard does — "Overdue items shown first", then by urgency.
 */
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

/** The Dashboard stat row: { overdue, dueSoon, ok }. */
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
