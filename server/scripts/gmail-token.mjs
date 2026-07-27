import 'dotenv/config';
import { createServer } from 'node:http';

/*
 * Mints a Gmail refresh token from your OAuth client ID + secret.
 *
 * Run from server/:   npm run gmail:token
 *
 * A client ID and secret alone cannot send mail — they only identify the app.
 * The refresh token is what proves your Gmail account agreed to let it send,
 * and it is issued once, by you, through the consent screen this script opens.
 *
 * Deliberately dependency-free: Google's OAuth endpoints are plain HTTP, so
 * this uses fetch and a throwaway loopback server instead of pulling in
 * `googleapis` (which is large and needed for nothing else here).
 */

const PORT = 53682;
const REDIRECT_URI = `http://localhost:${PORT}`;

/*
 * SMTP requires the FULL mail scope. `gmail.send` is enough for the Gmail REST
 * API but the SMTP server refuses it, and the failure looks like a wrong
 * password rather than a wrong scope — hours of debugging in one line.
 */
const SCOPE = 'https://mail.google.com/';

const clientId = process.env.GMAIL_CLIENT_ID?.trim();
const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();

if (!clientId || !clientSecret) {
  console.error(
    'Set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in server/.env first.\n' +
      'See server/docs/gmail-setup.md, part 1.',
  );
  process.exit(1);
}

const authUrl =
  'https://accounts.google.com/o/oauth2/v2/auth?' +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPE,
    // `offline` is what asks for a refresh token at all; `consent` forces a
    // fresh one even if you have approved this app before (Google otherwise
    // returns an access token only, and the script would hang waiting).
    access_type: 'offline',
    prompt: 'consent',
  }).toString();

console.log('\n1. Open this URL and approve access:\n');
console.log(authUrl);
console.log(`\n2. Waiting for the redirect back to ${REDIRECT_URI} ...\n`);

const server = createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');

  const reply = (body) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><meta charset="utf-8"><body style="font:16px system-ui;padding:40px">${body}</body>`);
  };

  if (error) {
    reply(`<h1>Denied</h1><p>${error}</p><p>You can close this tab.</p>`);
    console.error(`\nAuthorisation denied: ${error}`);
    server.close();
    process.exit(1);
  }
  if (!code) {
    reply('<p>Waiting for the authorisation code…</p>');
    return;
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });
    const data = await tokenRes.json();

    if (!tokenRes.ok || !data.refresh_token) {
      reply('<h1>No refresh token</h1><p>Check the terminal.</p>');
      console.error('\nToken exchange failed:', data);
      console.error(
        '\nIf you got an access_token but no refresh_token, revoke this app at\n' +
          'https://myaccount.google.com/permissions and run the script again.',
      );
      server.close();
      process.exit(1);
    }

    reply('<h1>Done</h1><p>Refresh token printed in your terminal. You can close this tab.</p>');

    console.log('Add this to server/.env:\n');
    console.log(`GMAIL_REFRESH_TOKEN=${data.refresh_token}\n`);
    console.log(`(scope granted: ${data.scope})`);
    server.close();
    process.exit(0);
  } catch (err) {
    reply('<h1>Error</h1><p>Check the terminal.</p>');
    console.error(err);
    server.close();
    process.exit(1);
  }
});

server.listen(PORT);
