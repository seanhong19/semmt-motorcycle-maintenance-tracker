import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';
import requireAuth from '../middleware/auth.js';
import {
  badRequest,
  conflict,
  notFound,
  publicUser,
  requireFields,
  unauthorized,
} from '../lib/http.js';

/*
 * Mounted at /api/auth — backed by the Prisma `User` model.
 */
const router = Router();

const BCRYPT_ROUNDS = 12;
const TOKEN_TTL = '7d';
/* The client sends a 256px JPEG data URI (~25 KB); express.json's 100 KB
 * default is the outer bound, this is the column's. */
const MAX_PICTURE_CHARS = 80_000;

function signToken(userId) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === 'CHANGE_ME') {
    // Refuse to issue a token signed with the placeholder — a predictable
    // secret is worse than a clear failure.
    throw new Error('JWT_SECRET is not configured (still set to CHANGE_ME)');
  }
  // middleware/auth.js reads `userId` from the payload — keep the key in sync.
  return jwt.sign({ userId }, secret, { expiresIn: TOKEN_TTL });
}

router.post('/register', async (req, res) => {
  const {
    userName, password, firstName, lastName,
    userEmail, userContact, userBirthdate, location, profilePicture,
  } = req.body ?? {};

  requireFields(req.body, [
    'userName', 'password', 'firstName', 'lastName',
    'userEmail', 'userContact', 'userBirthdate',
  ]);

  if (String(password).length < 8) {
    throw badRequest('Password must be at least 8 characters');
  }

  const birthdate = new Date(userBirthdate);
  if (Number.isNaN(birthdate.getTime())) {
    throw badRequest('userBirthdate must be a valid date (YYYY-MM-DD)');
  }

  /*
   * The client downscales the avatar to a 256px JPEG data URI (~20 KB) before
   * sending, since registration happens before there is a token to authenticate
   * a file upload with. Cap it anyway so a crafted request can't push megabytes
   * into the column — express.json's own 100 KB default is the outer bound.
   */
  if (profilePicture && String(profilePicture).length > MAX_PICTURE_CHARS) {
    throw badRequest('Profile picture is too large');
  }

  const email = String(userEmail).trim().toLowerCase();
  // userEmail is @unique — check first so we return 409 rather than a 500.
  if (await prisma.user.findUnique({ where: { userEmail: email } })) {
    throw conflict('An account with that email already exists');
  }

  const user = await prisma.user.create({
    data: {
      userName: String(userName).trim(),
      passwordHash: await bcrypt.hash(String(password), BCRYPT_ROUNDS),
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      userEmail: email,
      userContact: String(userContact).trim(),
      userBirthdate: birthdate,
      location: location?.trim() || null,
      profilePicture: profilePicture || null,
    },
  });

  res.status(201).json({ token: signToken(user.id), user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  requireFields(req.body, ['userEmail', 'password']);
  const email = String(req.body.userEmail).trim().toLowerCase();

  const user = await prisma.user.findUnique({ where: { userEmail: email } });
  // Same message whether the email is unknown or the password is wrong — do
  // not let the response reveal which accounts exist.
  const ok = user && (await bcrypt.compare(String(req.body.password), user.passwordHash));
  if (!ok) throw unauthorized('Incorrect email or password');

  res.json({ token: signToken(user.id), user: publicUser(user) });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw notFound('User no longer exists');
  res.json(publicUser(user));
});

/** Edit profile. Email and password are handled separately. */
router.patch('/me', requireAuth, async (req, res) => {
  const { firstName, lastName, userName, userContact, location, profilePicture } =
    req.body ?? {};

  const data = {};
  if (firstName !== undefined) data.firstName = String(firstName).trim();
  if (lastName !== undefined) data.lastName = String(lastName).trim();
  if (userName !== undefined) data.userName = String(userName).trim();
  if (userContact !== undefined) data.userContact = String(userContact).trim();
  if (location !== undefined) data.location = location?.trim() || null;
  if (profilePicture !== undefined) {
    // Same cap /register applies. Edit profile can now send a picture too, so
    // this path needed the guard as well.
    if (profilePicture && String(profilePicture).length > MAX_PICTURE_CHARS) {
      throw badRequest('Profile picture is too large');
    }
    data.profilePicture = profilePicture || null;
  }

  if (Object.keys(data).length === 0) throw badRequest('No fields to update');

  const user = await prisma.user.update({ where: { id: req.userId }, data });
  res.json(publicUser(user));
});

router.patch('/me/password', requireAuth, async (req, res) => {
  requireFields(req.body, ['currentPassword', 'newPassword']);
  const { currentPassword, newPassword } = req.body;

  if (String(newPassword).length < 8) {
    throw badRequest('New password must be at least 8 characters');
  }

  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw notFound('User no longer exists');

  if (!(await bcrypt.compare(String(currentPassword), user.passwordHash))) {
    throw badRequest('Current password is incorrect');
  }

  await prisma.user.update({
    where: { id: req.userId },
    data: { passwordHash: await bcrypt.hash(String(newPassword), BCRYPT_ROUNDS) },
  });

  res.json({ ok: true });
});

router.patch('/me/notifications', requireAuth, async (req, res) => {
  const { notifyEmail, notifyServiceDue, notifyServiceOverdue } = req.body ?? {};

  const data = {};
  if (notifyEmail !== undefined) data.notifyEmail = Boolean(notifyEmail);
  if (notifyServiceDue !== undefined) data.notifyServiceDue = Boolean(notifyServiceDue);
  if (notifyServiceOverdue !== undefined) {
    data.notifyServiceOverdue = Boolean(notifyServiceOverdue);
  }
  if (Object.keys(data).length === 0) throw badRequest('No preferences to update');

  const user = await prisma.user.update({ where: { id: req.userId }, data });
  res.json(publicUser(user));
});

export default router;
