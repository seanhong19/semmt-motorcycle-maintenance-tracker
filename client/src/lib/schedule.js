/*
 * Working-hours helpers.
 *
 * `Workshop.workshopWorkingHour` is a single String column, so the day range
 * and the two times are formatted into one value — "Mon–Sat, 8:30am–7:00pm" —
 * and parsed back when editing. No schema change needed.
 *
 * The en-dash matches the original design copy ("Mon–Sat, 9am–7pm").
 */

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/* Columns for the scrollable time picker. */
export const HOURS_12 = Array.from({ length: 12 }, (_, i) =>
  String(i + 1).padStart(2, '0'),
);
export const MINUTES = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, '0'),
);
export const PERIODS = ['AM', 'PM'];

export const DEFAULT_SCHEDULE = {
  fromDay: 'Mon',
  toDay: 'Sat',
  openTime: '9:00am',
  closeTime: '7:00pm',
};

/**
 * { hour: '08', minute: '30', period: 'AM' } -> "8:30am"
 *
 * Stored lowercase and without a leading zero on the hour, which is the format
 * the design copy uses and what parseTime below expects.
 */
export function formatTime({ hour, minute, period }) {
  return `${Number(hour)}:${String(minute).padStart(2, '0')}${period.toLowerCase()}`;
}

/** "8:30am" / "9am" / "8:30 AM" -> { hour: '08', minute: '30', period: 'AM' } */
export function parseTime(value, fallback = { hour: '09', minute: '00', period: 'AM' }) {
  // `fallback` may be null when the caller wants to detect an unreadable value,
  // so return it as-is rather than spreading it into an empty object.
  const miss = () => (fallback ? { ...fallback } : null);

  const m = String(value ?? '')
    .trim()
    .toLowerCase()
    .match(/^(\d{1,2})(?::(\d{1,2}))?\s*(am|pm)$/);
  if (!m) return miss();

  const hour = Number(m[1]);
  const minute = m[2] === undefined ? 0 : Number(m[2]);
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return miss();

  return {
    hour: String(hour).padStart(2, '0'),
    minute: String(minute).padStart(2, '0'),
    period: m[3].toUpperCase(),
  };
}

/** { fromDay, toDay, openTime, closeTime } -> "Mon–Sat, 8:30am–7:00pm" */
export function formatSchedule({ fromDay, toDay, openTime, closeTime }) {
  let days;
  if (fromDay === 'Mon' && toDay === 'Sun') days = 'Daily';
  else if (fromDay === toDay) days = fromDay;
  else days = `${fromDay}–${toDay}`;
  return `${days}, ${openTime}–${closeTime}`;
}

/**
 * Parse a stored value back into the controls.
 *
 * Falls back to the default schedule for anything it does not recognise —
 * values typed before this became a picker, for instance — rather than
 * guessing and silently changing what a workshop's hours say.
 */
export function parseSchedule(value) {
  if (!value || typeof value !== 'string') return { ...DEFAULT_SCHEDULE };

  // Accept both en-dash and hyphen, and tolerate spacing around the separators.
  const [dayPart = '', timePart = ''] = value.split(',').map((s) => s.trim());

  let fromDay = DEFAULT_SCHEDULE.fromDay;
  let toDay = DEFAULT_SCHEDULE.toDay;

  if (/^daily$/i.test(dayPart)) {
    fromDay = 'Mon';
    toDay = 'Sun';
  } else {
    const days = dayPart.split(/\s*[–-]\s*/).map((d) => d.trim());
    const first = DAYS.find((d) => d.toLowerCase() === days[0]?.toLowerCase());
    const second = DAYS.find((d) => d.toLowerCase() === days[1]?.toLowerCase());
    if (first) {
      fromDay = first;
      toDay = second ?? first;
    }
  }

  let openTime = DEFAULT_SCHEDULE.openTime;
  let closeTime = DEFAULT_SCHEDULE.closeTime;

  const raw = timePart.split(/\s*[–-]\s*/);
  const open = normaliseTime(raw[0]);
  const close = normaliseTime(raw[1]);
  if (open) openTime = open;
  if (close) closeTime = close;

  return { fromDay, toDay, openTime, closeTime };
}

/** "9am" / "8:30 AM" -> canonical "9:00am" / "8:30am", or null if unreadable. */
function normaliseTime(raw) {
  if (!raw) return null;
  const parsed = parseTime(raw, null);
  return parsed ? formatTime(parsed) : null;
}
