/*
 * SEMMT API — process entry point.
 *
 * The application itself is built in app.js; this file only starts it, reports
 * the mail configuration, and arms the scheduler. Keeping the listener separate
 * is what lets the integration tests mount the same app on an ephemeral port.
 *
 * IMPORTANT: run this with CWD = server/ (i.e. `cd server && npm run dev`).
 * `dotenv` resolves `.env` from process.cwd(), not from this file's location,
 * so starting the process from the repo root would silently load nothing and
 * leave DATABASE_URL / JWT_SECRET undefined.
 */
import 'dotenv/config';
import createApp from './app.js';
import { verifyMailer } from './lib/mailer.js';
import startScheduler from './scheduler.js';

const app = createApp();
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
