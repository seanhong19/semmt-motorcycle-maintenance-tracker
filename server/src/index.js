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

import authRoutes from './routes/auth.routes.js';
import motorcycleRoutes from './routes/motorcycle.routes.js';
import intervalRoutes from './routes/interval.routes.js';
import workshopRoutes from './routes/workshop.routes.js';
import serviceRoutes from './routes/service.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';

const app = express();

app.use(cors());
app.use(express.json());

/*
 * Liveness probe. Not part of the original spec — added so the client/server
 * split can be verified end-to-end before any real handler exists.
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

// Unmatched routes.
app.use((req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
});

// Error handler. Express 5 forwards rejected async handlers here automatically.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status ?? 500).json({ error: err.message ?? 'Internal server error' });
});

const PORT = process.env.PORT ?? 3000;

app.listen(PORT, () => {
  console.log(`SEMMT API listening on http://localhost:${PORT}`);
});

export default app;
