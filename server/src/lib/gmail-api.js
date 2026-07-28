import MailComposer from 'nodemailer/lib/mail-composer/index.js';

/*
 * Sending over the Gmail REST API instead of SMTP.
 *
 * WHY THIS EXISTS: many hosts block outbound SMTP entirely — ports 25, 465 and
 * 587 — as an anti-spam measure. Render is one of them. The symptom is a
 * connection that times out rather than being refused, because the packets are
 * dropped silently, and it is identical on every SMTP port. Credentials that
 * work perfectly from a laptop fail from the deployed server, which makes it
 * look like an authentication problem for a long time.
 *
 * The Gmail API is ordinary HTTPS on port 443, which no host blocks. It uses
 * the SAME OAuth2 client id, secret and refresh token as the SMTP path, so
 * switching costs no new credentials and no new provider account.
 *
 * The message itself is still built by nodemailer's MailComposer, so the
 * multipart/alternative structure, headers and encoding are identical to what
 * the SMTP path would have produced. Only the delivery channel changes.
 *
 * REQUIREMENT: the OAuth token must carry a scope that permits sending.
 * `https://mail.google.com/` (what docs/gmail-setup.md tells you to grant, for
 * SMTP's sake) includes that, so an existing token works unchanged.
 */

const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const SEND_ENDPOINT =
  'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

/* Access tokens last an hour; refresh a minute early to avoid an edge race. */
const EXPIRY_MARGIN_MS = 60 * 1000;

let cachedToken = null; // { value, expiresAt }

/** Exchange the long-lived refresh token for a short-lived access token. */
export async function getAccessToken({ clientId, clientSecret, refreshToken }) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + EXPIRY_MARGIN_MS) {
    return cachedToken.value;
  }

  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || !data.access_token) {
    const detail = data.error_description || data.error || `HTTP ${res.status}`;
    throw new Error(`Could not obtain a Gmail access token: ${detail}`);
  }

  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return cachedToken.value;
}

/** Test-only: force the next call to fetch a fresh token. */
export function resetAccessToken() {
  cachedToken = null;
}

/** Build the RFC 822 message, then base64url it as the API expects. */
function buildRaw(message) {
  return new Promise((resolve, reject) => {
    new MailComposer(message).compile().build((err, buffer) => {
      if (err) return reject(err);
      // base64url: the API rejects standard base64's + / = characters.
      return resolve(
        buffer
          .toString('base64')
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, ''),
      );
    });
  });
}

/**
 * @param {{clientId, clientSecret, refreshToken}} credentials
 * @param {{from, to, subject, text, html}} message
 * @returns {Promise<{messageId: string, threadId: string}>}
 */
export async function sendViaGmailApi(credentials, message) {
  const [token, raw] = await Promise.all([
    getAccessToken(credentials),
    buildRaw(message),
  ]);

  const res = await fetch(SEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const detail = data.error?.message || `HTTP ${res.status}`;
    /*
     * A 403 here is almost always the scope, not the account: a token minted
     * for a read-only scope authenticates fine and is then refused at send.
     */
    const hint =
      res.status === 403
        ? ' — the token may lack a send scope. Re-run "npm run gmail:token", which requests https://mail.google.com/.'
        : '';
    throw new Error(`Gmail API send failed: ${detail}${hint}`);
  }

  return { messageId: data.id, threadId: data.threadId };
}

/** Cheap credential check: obtaining a token proves the whole chain. */
export async function verifyGmailApi(credentials) {
  await getAccessToken(credentials);
  return true;
}
