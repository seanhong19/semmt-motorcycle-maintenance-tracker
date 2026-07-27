/*
 * Odometer projection — SERVER ONLY, and deliberately not part of
 * lib/maintenance.js.
 *
 * maintenance.js is kept byte-compatible with client/src/lib/maintenance.js so
 * the dashboard and the API can never disagree about whether a bike is overdue.
 * Projection must not go in there: the dashboard shows the real, user-entered
 * odometer, and quietly inflating it would make the app claim a reading the
 * rider never gave. Only the reminder job estimates, and only because it has no
 * choice — nobody is there to press "Update mileage" for it.
 *
 * The estimate is always presented as an estimate. See lib/emails.js.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/*
 * How old a reading may get before the projection stops being trustworthy.
 * Beyond this the email asks the rider to confirm rather than asserting.
 * Two months of guessing at 40 km/day is 2,400 km of accumulated error — well
 * past a whole oil-change interval.
 */
export const STALE_READING_DAYS = Number(process.env.REMINDER_STALE_DAYS ?? 60);

/** Whole days between two dates, never negative (clocks and edits both skew). */
export function daysBetween(from, to = new Date()) {
  if (!from) return null;
  return Math.max(0, Math.floor((to.getTime() - new Date(from).getTime()) / MS_PER_DAY));
}

/**
 * Estimate today's odometer from the last real reading.
 *
 * @returns {{
 *   mileage: number,       the figure to derive reminders from
 *   estimated: boolean,    false when it is the rider's own number
 *   projectedKm: number,   how much was added on top of the reading
 *   daysSinceReading: number|null,
 *   stale: boolean,        reading old enough that the estimate needs confirming
 *   reason: string|null    why no projection was applied, when that is the case
 * }}
 */
export function projectMileage(motorcycle, now = new Date()) {
  const base = motorcycle.currentMileage;
  const since = daysBetween(motorcycle.mileageUpdatedAt, now);

  // Rows created before the mileage_updated_at column existed have no reading
  // date. Treating that as "0 days ago" would be a lie in the optimistic
  // direction, so take the figure at face value and flag it instead.
  if (since === null) {
    return {
      mileage: base,
      estimated: false,
      projectedKm: 0,
      daysSinceReading: null,
      stale: true,
      reason: 'no recorded reading date',
    };
  }

  if (!motorcycle.avgKmPerDay || motorcycle.avgKmPerDay <= 0) {
    return {
      mileage: base,
      estimated: false,
      projectedKm: 0,
      daysSinceReading: since,
      stale: since >= STALE_READING_DAYS,
      reason: 'no average km per day set',
    };
  }

  const projectedKm = since * motorcycle.avgKmPerDay;

  return {
    mileage: base + projectedKm,
    // Same day as the reading means nothing was added — not an estimate.
    estimated: projectedKm > 0,
    projectedKm,
    daysSinceReading: since,
    stale: since >= STALE_READING_DAYS,
    reason: null,
  };
}

/**
 * A bike qualifies for a "tell us your mileage" nudge when we cannot project
 * for it and its reading has gone stale — the case the rider chose option 2 as
 * a fallback for. Bikes we CAN project are never nudged; their email carries a
 * confirm line instead.
 */
export function needsReadingNudge(motorcycle, now = new Date()) {
  const { estimated, stale } = projectMileage(motorcycle, now);
  return !estimated && stale;
}
