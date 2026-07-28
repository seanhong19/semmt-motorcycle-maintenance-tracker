import dns from 'node:dns';
import nodemailer from 'nodemailer';

/*
 * Prefer IPv4 when resolving hostnames.
 *
 * Node 17 changed the default DNS result order to "verbatim", meaning it uses
 * whatever order the resolver returns — which for smtp.gmail.com puts an IPv6
 * address first. Render (like several hosts) has no outbound IPv6 route, so the
 * connection fails before TLS with:
 *
 *   connect ENETUNREACH 2404:6800:4003:c01::6c:465
 *
 * That surfaces as an authentication failure in the log even though no
 * credential was ever sent, because the socket never opened.
 *
 * This is a process-wide setting rather than a transport option: nodemailer
 * builds its own connect options and does not forward `family` to net.connect,
 * so there is no per-connection way to express it.
 */
dns.setDefaultResultOrder(process.env.DNS_RESULT_ORDER?.trim() || 'ipv4first');

/*
 * Gmail SMTP transport.
 *
 * Three modes, chosen by which variables are present in server/.env. The order
 * matters: OAuth2 wins if it is fully configured, because a project that has
 * gone to the trouble of setting it up should not silently fall back.
 *
 *   1. oauth2    GMAIL_CLIENT_ID + GMAIL_CLIENT_SECRET + GMAIL_REFRESH_TOKEN
 *   2. password  GMAIL_APP_PASSWORD  (a 16-character app password, NOT the
 *                account password — Google rejects those over SMTP)
 *   3. console   nothing configured. Messages are logged, never sent, so the
 *                app runs and every code path is exercised without credentials.
 *
 * See docs/gmail-setup.md for how to obtain either set.
 *
 * SCOPE WARNING for OAuth2: SMTP's XOAUTH2 needs the full `https://mail.google.com/`
 * scope. The narrower `gmail.send` works with the Gmail REST API but is refused
 * by the SMTP server, which fails as a confusing "Username and Password not
 * accepted". docs/gmail-setup.md covers this.
 */

/*
 * Gmail's own SMTP endpoint, overridable so a local catcher (Mailhog, or the
 * one in scripts/) can stand in during development without touching code.
 */
const HOST = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
const PORT = Number(process.env.SMTP_PORT ?? 465); // 587 + STARTTLS also works
const SECURE = process.env.SMTP_SECURE
  ? process.env.SMTP_SECURE === 'true'
  : PORT === 465;

function readConfig() {
  const user = process.env.GMAIL_USER?.trim();
  const from = process.env.MAIL_FROM?.trim() || (user && `SEMMT <${user}>`);

  const clientId = process.env.GMAIL_CLIENT_ID?.trim();
  const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();
  const appPassword = process.env.GMAIL_APP_PASSWORD?.trim();

  if (user && clientId && clientSecret && refreshToken) {
    return {
      mode: 'oauth2',
      user,
      from,
      options: {
        host: HOST,
        port: PORT,
        secure: SECURE,
        auth: { type: 'OAuth2', user, clientId, clientSecret, refreshToken },
      },
    };
  }

  if (user && appPassword) {
    return {
      mode: 'password',
      user,
      from,
      options: {
        host: HOST,
        port: PORT,
        secure: SECURE,
        // Google shows app passwords as "abcd efgh ijkl mnop"; the spaces are
        // presentational and are rejected if sent, so strip them.
        auth: { user, pass: appPassword.replace(/\s+/g, '') },
      },
    };
  }

  return {
    mode: 'console',
    user: null,
    from: from || 'SEMMT <no-reply@localhost>',
    options: { jsonTransport: true },
  };
}

let cached = null;

/** The transport plus the mode it resolved to. Built once, then reused. */
export function getMailer() {
  if (!cached) {
    const config = readConfig();
    cached = { ...config, transport: nodemailer.createTransport(config.options) };
  }
  return cached;
}

/** Test-only: drop the memoised transport so new env vars take effect. */
export function resetMailer() {
  cached = null;
}

export const isMailConfigured = () => getMailer().mode !== 'console';

/**
 * Prove the credentials work without sending anything.
 * Returns `{ ok, mode, error }` rather than throwing — callers decide whether a
 * broken mailer should stop the process (it should not; the rest of the API is
 * still perfectly usable).
 */
export async function verifyMailer() {
  const { transport, mode } = getMailer();
  if (mode === 'console') return { ok: true, mode };
  try {
    await transport.verify();
    return { ok: true, mode };
  } catch (error) {
    return { ok: false, mode, error: describeSmtpError(error) };
  }
}

/**
 * @param {{to: string, subject: string, text: string, html: string}} message
 * @returns {Promise<{sent: boolean, mode: string, messageId?: string}>}
 */
export async function sendMail({ to, subject, text, html }) {
  const { transport, from, mode } = getMailer();

  if (mode === 'console') {
    console.log(
      `[mail:console] would send to ${to}\n  subject: ${subject}\n` +
        `  (set GMAIL_USER + credentials in server/.env to send for real)`,
    );
    return { sent: false, mode };
  }

  const info = await transport.sendMail({ from, to, subject, text, html });
  return { sent: true, mode, messageId: info.messageId };
}

/*
 * Gmail's SMTP errors are terse and the cause is rarely what they say. These
 * are the three that actually come up, translated into the fix.
 */
export function describeSmtpError(error) {
  const raw = error?.response ?? error?.message ?? String(error);
  const code = error?.code ?? '';

  /*
   * Network failures first. These are NOT credential problems — the socket
   * never opened, so nothing was ever authenticated. Reporting them as
   * "credentials rejected" sends you off regenerating a refresh token that was
   * fine all along.
   */
  if (code === 'ENETUNREACH' || /ENETUNREACH/.test(raw)) {
    return `${raw} — network unreachable. This is an IPv6 address the host cannot route to; the fix is to resolve IPv4 first (DNS_RESULT_ORDER=ipv4first, the default here). Not a credential problem.`;
  }
  if (code === 'ETIMEDOUT' || /Connection timeout|ETIMEDOUT/i.test(raw)) {
    return `${raw} — the SMTP connection timed out. Either the host blocks outbound port ${PORT}, or it is routing to an unreachable address. Try SMTP_PORT=587 with SMTP_SECURE=false. Not a credential problem.`;
  }
  if (code === 'ECONNREFUSED' || /ECONNREFUSED/.test(raw)) {
    return `${raw} — connection refused. Check SMTP_HOST and SMTP_PORT. Not a credential problem.`;
  }
  if (/EAI_AGAIN|ENOTFOUND/.test(raw)) {
    return `${raw} — DNS lookup failed for the SMTP host. Not a credential problem.`;
  }

  if (/invalid_grant/i.test(raw)) {
    return `${raw} — the refresh token is expired or revoked. Apps left in "Testing" publishing status get tokens that die after 7 days; publish the OAuth consent screen or re-run "npm run gmail:token".`;
  }
  if (/Username and Password not accepted|BadCredentials|535/i.test(raw)) {
    return `${raw} — for app-password mode check GMAIL_APP_PASSWORD is an app password (not the account password). For OAuth2 this usually means the token was minted without the "https://mail.google.com/" scope, which SMTP requires.`;
  }
  if (/Invalid login|534|Application-specific password required/i.test(raw)) {
    return `${raw} — the account has 2-Step Verification on and requires an app password or OAuth2.`;
  }
  return raw;
}
