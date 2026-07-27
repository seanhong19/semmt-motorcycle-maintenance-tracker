/*
 * Small helpers so routes can fail with a status code instead of hand-rolling
 * `res.status(...).json(...)` everywhere. Express 5 forwards rejected promises
 * from async handlers to the error middleware automatically, so `throw` works
 * inside async routes without a wrapper.
 */

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (msg) => new HttpError(400, msg);
export const unauthorized = (msg = 'Unauthorized') => new HttpError(401, msg);
export const notFound = (msg = 'Not found') => new HttpError(404, msg);
export const conflict = (msg) => new HttpError(409, msg);

/** Throws 400 if any listed field is missing/blank on the body. */
export function requireFields(body, fields) {
  const missing = fields.filter((f) => {
    const v = body?.[f];
    return v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
  });
  if (missing.length) {
    throw badRequest(`Missing required field(s): ${missing.join(', ')}`);
  }
}

/** Parses an integer field, throwing 400 rather than silently storing NaN. */
export function toInt(value, field, { optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return null;
    throw badRequest(`${field} is required`);
  }
  const n = Number(value);
  if (!Number.isInteger(n)) throw badRequest(`${field} must be a whole number`);
  return n;
}

/** Never leak passwordHash to a client. */
export function publicUser(user) {
  if (!user) return null;
  // eslint-disable-next-line no-unused-vars
  const { passwordHash, ...rest } = user;
  return rest;
}
