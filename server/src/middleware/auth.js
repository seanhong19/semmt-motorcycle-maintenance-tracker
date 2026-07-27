import jwt from 'jsonwebtoken';

/*
 * requireAuth — verifies a bearer token and attaches the caller's id.
 *
 * On success: sets `req.userId` (Prisma User.id, a UUIDv7 string) and calls next().
 * On failure: responds 401 and does not call next().
 *
 * There was no pre-existing auth implementation anywhere in the repo, so this is
 * a genuine stub rather than a relocation. It is functional as written, but the
 * token it verifies is only ever issued once auth.routes.js is implemented.
 */
export default function requireAuth(req, res, next) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    // A missing secret is a server misconfiguration, not a client error — and
    // must never be reported as "invalid token", which would be misleading.
    return res.status(500).json({ error: 'JWT_SECRET is not configured' });
  }

  try {
    const payload = jwt.verify(token, secret);
    // auth.routes.js must sign tokens with `{ userId }` for this to line up.
    req.userId = payload.userId;
    if (!req.userId) {
      return res.status(401).json({ error: 'Token payload is missing userId' });
    }
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export { requireAuth };
