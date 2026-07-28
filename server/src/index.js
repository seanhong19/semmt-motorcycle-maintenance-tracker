/*
 * SEMMT API — Express entry point.
 *
 * IMPORTANT: run this with CWD = server/ (i.e. `cd server && npm run dev`).
 * `dotenv` resolves `.env` from process.cwd(), not from this file's location,
 * so starting the process from the repo root would silently load nothing and
 * leave DATABASE_URL / JWT_SECRET undefined.
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';

import authRoutes from './routes/auth.routes.js';
import motorcycleRoutes from './routes/motorcycle.routes.js';
import intervalRoutes from './routes/interval.routes.js';
import workshopRoutes from './routes/workshop.routes.js';
import serviceRoutes from './routes/service.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import { UPLOAD_DIR } from './lib/upload.js';
import { verifyMailer } from './lib/mailer.js';
import startScheduler from './scheduler.js';

const app = express();

/*
 * CORS.
 *
 * In development anything may call the API. In production CORS_ORIGIN pins it
 * to the deployed frontend — a comma-separated list, because Vercel gives a
 * project a stable domain AND a fresh URL for every preview deployment:
 *
 *   CORS_ORIGIN=https://semmt.vercel.app,https://semmt-git-main-you.vercel.app
 *
 * Auth travels in an Authorization header from localStorage, not a cookie, so
 * credentials are not enabled and a stolen origin cannot ride along on a
 * browser session. Restricting it is still worth doing.
 */
const allowedOrigins = process.env.CORS_ORIGIN?.split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins?.length ? allowedOrigins : true }));
app.use(express.json());

// Uploaded invoice photos. Service.invoicePhoto stores "/uploads/<name>".
app.use('/uploads', express.static(UPLOAD_DIR));

/*
 * Liveness probe. Not part of the original spec — added so the client/server
 * split can be verified end-to-end.
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.use('/api/auth', authRoutes);
app.use('/api/motorcycles', motorcycleRoutes);
app.use('/api/intervals', intervalRoutes);
app.use('/api/workshops', workshopRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);

// Unmatched routes.
app.use((req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
});

// Error handler. Express 5 forwards rejected async handlers here automatically.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // Multer surfaces upload problems as MulterError — these are client errors
  // (file too large, wrong field name), not server faults.
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Invoice photo is too large (max 8 MB)'
        : `Upload failed: ${err.message}`;
    return res.status(400).json({ error: message });
  }

  // Prisma constraint violations that slipped past an explicit check.
  if (err?.code === 'P2002') {
    return res.status(409).json({ error: 'That value is already taken' });
  }
  if (err?.code === 'P2003') {
    return res.status(409).json({
      error: 'This record is still referenced by another record and cannot be deleted',
    });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Record not found' });
  }

  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({ error: err.message ?? 'Internal server error' });
});

const PORT = process.env.PORT ?? 3000;

app.listen(PORT, async () => {
  console.log(`SEMMT API listening on http://localhost:${PORT}`);

  /*
   * Report the mail setup at boot rather than at the first send. A bad refresh
   * token otherwise stays invisible until a reminder silently fails to arrive.
   * Never fatal — the rest of the API works fine without a mailer.
   */
  const mail = await verifyMailer();
  if (mail.mode === 'console') {
    console.log('[mail] not configured — messages will be logged, not sent.');
    console.log('[mail] see server/docs/gmail-setup.md to enable Gmail.');
  } else if (mail.ok) {
    console.log(`[mail] Gmail ready (${mail.mode}).`);
  } else {
    // Deliberately not "credentials rejected" — a network failure never gets
    // as far as authenticating, and mislabelling it costs an afternoon of
    // regenerating tokens that were never the problem. describeSmtpError()
    // says which kind it is.
    console.error(`[mail] Gmail check failed (${mail.mode}):`, mail.error);
  }

  startScheduler();
});

export default app;
