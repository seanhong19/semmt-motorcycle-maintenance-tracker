import { Router } from 'express';
import requireAuth from '../middleware/auth.js';

/*
 * Mounted at /api/auth
 *
 * Backed by the Prisma `User` model:
 *   userName, passwordHash, firstName, lastName, userEmail (@unique),
 *   userContact, userBirthdate (@db.Date), location?, profilePicture?
 *
 * Endpoints this should eventually contain:
 *
 *   POST /register  — create a User. Hash the password with bcrypt into
 *                     `passwordHash`; never persist the raw password. `userEmail`
 *                     is @unique, so a duplicate must return 409, not 500.
 *   POST /login     — verify email + password, sign a JWT as `{ userId }`
 *                     (middleware/auth.js reads that exact key) and return it.
 *   GET  /me        — requireAuth; return the caller's User minus passwordHash.
 */
const router = Router();

router.post('/register', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: POST /api/auth/register' });
});

router.post('/login', (req, res) => {
  // TODO: implement
  res.status(501).json({ error: 'Not implemented: POST /api/auth/login' });
});

router.get('/me', requireAuth, (req, res) => {
  // TODO: implement — req.userId is populated by requireAuth
  res.status(501).json({ error: 'Not implemented: GET /api/auth/me' });
});

export default router;
