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

/*
 * Builds the Express application without starting a listener.
 *
 * Separated from index.js so the integration tests can mount the real API on an
 * ephemeral port. Importing index.js instead would bind the configured PORT and
 * start the reminder scheduler as a side effect of the import — tests would
 * fight the development server for port 3000 and could fire real sweeps.
 *
 * Everything the API does lives here; index.js only listens and reports.
 */
export default function createApp() {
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

  return app;
}
