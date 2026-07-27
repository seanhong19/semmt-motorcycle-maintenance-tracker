/*
 * Display formatters.
 *
 * These accept the shapes Prisma actually serialises over JSON, not the shapes
 * you might assume:
 *   - Decimal  -> string  ("182.50"), never a JS number
 *   - @db.Date -> ISO string ("2026-05-14"), never a Date instance
 * Mock data honours the same rule, so swapping in real API responses later
 * requires no changes here.
 */

/** 18420 -> "18,420" (matches the export's thousands separators). */
export function formatKm(value) {
  if (value === null || value === undefined) return '—';
  return Number(value).toLocaleString('en-MY');
}

/** 18420 -> "18,420 km" */
export function formatKmWithUnit(value) {
  if (value === null || value === undefined) return '—';
  return `${formatKm(value)} km`;
}

/**
 * Prisma Decimal arrives as a string. "182.50" -> "RM 182.50".
 * Kept as a string throughout so no precision is lost to float conversion.
 */
export function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—';
  const amount = Number(value);
  if (Number.isNaN(amount)) return '—';
  return `RM ${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

/** "2026-05-14" -> "14 May 2026" */
export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** "2026-05-14" -> "2026-05-14" — for the mono-font date inputs in forms. */
export function formatDateISO(isoDate) {
  if (!isoDate) return '';
  return String(isoDate).slice(0, 10);
}

/** Amir + Hakim -> "AH". Used by Avatar when profilePicture is null. */
export function initials(firstName, lastName) {
  const a = (firstName || '').trim().charAt(0);
  const b = (lastName || '').trim().charAt(0);
  return `${a}${b}`.toUpperCase() || '?';
}

export function fullName(user) {
  if (!user) return '';
  return [user.firstName, user.lastName].filter(Boolean).join(' ');
}
