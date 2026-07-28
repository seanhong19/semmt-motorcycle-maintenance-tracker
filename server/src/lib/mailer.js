import dns from 'node:dns';
import nodemailer from 'nodemailer';
import { sendViaGmailApi, verifyGmailApi } from './gmail-api.js';

/*
 * Also prefer IPv4 for everything else in the process (pg, fetch). Harmless
 * where IPv6 works, and it costs nothing. It does NOT fix nodemailer — see
 * resolveIpv4Host below for why.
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

/* Set SMTP_FORCE_IPV4=false only on a network with no IPv4 route at all. */
const FORCE_IPV4 = process.env.SMTP_FORCE_IPV4 !== 'false';

/*
 * Fail fast instead of hanging.
 *
 * Nodemailer's defaults are far too patient for a scheduled job: two minutes to
 * establish a connection, ten minutes of socket inactivity. When a host blocks
 * the SMTP port — packets silently dropped rather than refused — every attempt
 * waits out the full two minutes, and nodemailer then retries the remaining
 * addresses. A two-user sweep took four minutes of pure waiting, and repeated
 * triggers stacked on top of each other because nothing had finished.
 *
 * Gmail normally answers in one to four seconds, so these are still generous.
 */
const CONNECTION_TIMEOUT = Number(process.env.SMTP_CONNECTION_TIMEOUT ?? 15000);
const GREETING_TIMEOUT = Number(process.env.SMTP_GREETING_TIMEOUT ?? 15000);
const SOCKET_TIMEOUT = Number(process.env.SMTP_SOCKET_TIMEOUT ?? 30000);

const TIMEOUTS = {
  connectionTimeout: CONNECTION_TIMEOUT,
  greetingTimeout: GREETING_TIMEOUT,
  socketTimeout: SOCKET_TIMEOUT,
};

let ipv4HostPromise = null;

/**
 * Resolve the SMTP host to a literal IPv4 address.
 *
 * WHY THIS IS NECESSARY, and why the obvious fixes do not work:
 *
 * Nodemailer does not use dns.lookup(). It resolves hostnames itself in
 * lib/shared/index.js with dns.Resolver().resolve4() AND resolve6(), and then
 * picks one of the combined results AT RANDOM:
 *
 *   const host = addresses[Math.floor(Math.random() * addresses.length)];
 *
 * So on a host with no outbound IPv6 route — Render, among others — roughly
 * half of all connections pick an unroutable AAAA record and die with
 * ENETUNREACH. It does retry the remaining addresses, but every failed attempt
 * first burns a full connection timeout, which is why a two-user sweep took
 * four minutes.
 *
 * dns.setDefaultResultOrder('ipv4first') cannot help: it only affects
 * dns.lookup(), which nodemailer never calls. There is no `family` option on
 * the transport either — nodemailer builds its own connect options.
 *
 * Passing a literal IP short-circuits all of it. resolveHostname() returns
 * early when net.isIP(host) is true, so the random pick never happens. The
 * hostname is then supplied separately as `tls.servername` so certificate
 * validation still verifies against smtp.gmail.com rather than the IP.
 */
function resolveIpv4Host() {
  if (ipv4HostPromise) return ipv4HostPromise;

  ipv4HostPromise = (async () => {
    /*
     * lookup() first, not resolve4(). lookup() goes through the operating
     * system resolver (getaddrinfo), which honours /etc/hosts and whatever the
     * platform is configured to use. resolve4() talks to a DNS server directly
     * via c-ares and fails outright on machines whose resolver it cannot reach
     * — it returns ECONNREFUSED on plenty of Windows setups, including the one
     * this was developed on.
     */
    try {
      const { address } = await dns.promises.lookup(HOST, { family: 4 });
      if (address) return address;
    } catch {
      // fall through to the DNS-server path
    }

    try {
      const [address] = await dns.promises.resolve4(HOST);
      if (address) return address;
    } catch {
      // fall through to the warning
    }

    // Never fail silently here: falling back to the hostname reinstates exactly
    // the random IPv4/IPv6 pick this function exists to avoid.
    console.warn(
      `[mail] could not resolve an IPv4 address for ${HOST}; using the hostname. ` +
        'On a host with no IPv6 route this may fail with ENETUNREACH.',
    );
    return HOST;
  })();

  return ipv4HostPromise;
}

function readConfig() {
  const user = process.env.GMAIL_USER?.trim();
  const from = process.env.MAIL_FROM?.trim() || (user && `SEMMT <${user}>`);

  const clientId = process.env.GMAIL_CLIENT_ID?.trim();
  const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();
  const appPassword = process.env.GMAIL_APP_PASSWORD?.trim();

  if (user && clientId && clientSecret && refreshToken) {
    /*
     * With OAuth2 credentials, HTTPS is the default channel rather than SMTP.
     *
     * Hosts that block outbound SMTP — Render among them — make the SMTP path
     * fail with an unexplained timeout on every port, while port 443 always
     * works. Since the Gmail API accepts exactly the same credentials and
     * produces an identical message, defaulting to it removes a whole class of
     * deployment failure. Set MAIL_TRANSPORT=smtp to force the old path.
     */
    if (process.env.MAIL_TRANSPORT?.trim() !== 'smtp') {
      return {
        mode: 'gmail-api',
        user,
        from,
        credentials: { clientId, clientSecret, refreshToken },
      };
    }

    return {
      mode: 'oauth2',
      user,
      from,
      options: {
        host: HOST,
        port: PORT,
        secure: SECURE,
        ...TIMEOUTS,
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
        ...TIMEOUTS,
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

let cachedConfig = null;
let cachedTransport = null;

/**
 * Mode, sending identity and user — everything except the transport itself.
 * Stays synchronous because callers that only need the mode (the /status route,
 * the sweep's configuration check) should not have to await a DNS lookup.
 */
export function getMailer() {
  if (!cachedConfig) cachedConfig = readConfig();
  return cachedConfig;
}

/**
 * The nodemailer transport. Async because building it resolves the SMTP host
 * to an IPv4 address first — see resolveIpv4Host. Built once, then reused.
 */
export async function getTransport() {
  if (cachedTransport) return cachedTransport;

  const { mode, options } = getMailer();

  if (mode === 'console' || !FORCE_IPV4) {
    cachedTransport = nodemailer.createTransport(options);
    return cachedTransport;
  }

  const address = await resolveIpv4Host();
  cachedTransport = nodemailer.createTransport({
    ...options,
    host: address,
    // The certificate is issued for the hostname, not the IP, so TLS must be
    // told which name to verify against. Without this every connection fails
    // certificate validation.
    tls: { ...(options.tls ?? {}), servername: HOST },
  });
  return cachedTransport;
}

/** Test-only: drop the memoised config and transport so new env vars apply. */
export function resetMailer() {
  cachedConfig = null;
  cachedTransport = null;
  ipv4HostPromise = null;
}

export const isMailConfigured = () => getMailer().mode !== 'console';

/**
 * Prove the credentials work without sending anything.
 * Returns `{ ok, mode, error }` rather than throwing — callers decide whether a
 * broken mailer should stop the process (it should not; the rest of the API is
 * still perfectly usable).
 */
export async function verifyMailer() {
  const { mode, credentials } = getMailer();
  if (mode === 'console') return { ok: true, mode };
  try {
    if (mode === 'gmail-api') {
      // Obtaining an access token exercises the whole credential chain.
      await verifyGmailApi(credentials);
      return { ok: true, mode };
    }
    const transport = await getTransport();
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
  const { from, mode } = getMailer();

  if (mode === 'console') {
    console.log(
      `[mail:console] would send to ${to}\n  subject: ${subject}\n` +
        `  (set GMAIL_USER + credentials in server/.env to send for real)`,
    );
    return { sent: false, mode };
  }

  if (mode === 'gmail-api') {
    const { credentials } = getMailer();
    const sent = await sendViaGmailApi(credentials, { from, to, subject, text, html });
    return { sent: true, mode, messageId: sent.messageId };
  }

  const transport = await getTransport();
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
