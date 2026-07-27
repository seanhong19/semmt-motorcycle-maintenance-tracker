import { STATUS } from './maintenance.js';

/*
 * Email bodies.
 *
 * Written as inline-styled tables on purpose: Gmail strips <style> blocks, and
 * most clients ignore flexbox/grid. Colours are the same tokens the web app
 * uses (client/src/styles/tokens.css) so a reminder looks like it came from
 * SEMMT — cream surface, teal brand, and the traffic-light statuses.
 *
 * Every message ships a plain-text alternative. Some clients show it, and a
 * text part measurably helps deliverability.
 */

const C = {
  bg: '#F4F0E6',
  surface: '#FBF9F3',
  border: '#DAD3C2',
  text: '#2A2823',
  muted: '#7A7466',
  brand: '#2C5F6F',
  overdue: '#A6402F',
  overdueBg: '#F1DED9',
  dueSoon: '#B8862E',
  dueSoonBg: '#F2E8D2',
};

const km = (n) => `${Number(n).toLocaleString('en-MY')} km`;
const escape = (s) =>
  String(s).replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );

function statusColours(status) {
  return status === STATUS.OVERDUE
    ? { fg: C.overdue, bg: C.overdueBg, word: 'Overdue' }
    : { fg: C.dueSoon, bg: C.dueSoonBg, word: 'Due soon' };
}

/** One reminder row: item, which bike, and how far past/short of the interval. */
function itemLine({ interval, status, overdueByKm, remainingKm, dueAtKm }, bike) {
  const detail =
    status === STATUS.OVERDUE
      ? `${km(overdueByKm)} past due`
      : `${km(remainingKm)} remaining`;
  return {
    item: interval.itemName,
    bike: `${bike.motorcycleType} · ${bike.plateNumber}`,
    detail,
    dueAt: `due at ${km(dueAtKm)}`,
    ...statusColours(status),
  };
}

/*
 * The estimate notice.
 *
 * The rider never typed the number these reminders were derived from, so the
 * email says so plainly and shows the reading it was extrapolated from. An
 * estimate presented as a fact is the thing that would make people stop
 * trusting the reminders.
 */
function estimateNotice(projections) {
  const estimated = projections.filter((p) => p.estimated);
  if (estimated.length === 0) return '';

  const worst = estimated.reduce((a, b) =>
    (b.daysSinceReading ?? 0) > (a.daysSinceReading ?? 0) ? b : a,
  );
  const days = worst.daysSinceReading;

  return (
    `Estimated from your last reading ${days} day${days === 1 ? '' : 's'} ago ` +
    `(+${km(worst.projectedKm)} at your usual pace). ` +
    (worst.stale
      ? 'That reading is getting old — update your mileage to be sure.'
      : 'Update your mileage in SEMMT to confirm.')
  );
}

/** A bike we cannot evaluate, because its odometer reading has gone stale. */
function nudgeLine({ motorcycle, projection }) {
  return {
    item: `${motorcycle.motorcycleType} · ${motorcycle.plateNumber}`,
    bike: `last reading ${km(motorcycle.currentMileage)}`,
    dueAt:
      projection.daysSinceReading === null
        ? 'no reading date on record'
        : `${projection.daysSinceReading} days ago`,
    detail: 'needs a reading',
    fg: C.dueSoon,
    bg: C.dueSoonBg,
    word: 'Stale',
  };
}

function shell(title, intro, rows, footer, notice = '') {
  const cells = rows
    .map(
      (r) => `
      <tr>
        <td style="padding:14px 20px;border-top:1px solid ${C.border};">
          <div style="font:600 15px/20px Arial,Helvetica,sans-serif;color:${C.text};">
            ${escape(r.item)}
          </div>
          <div style="font:400 13px/18px Arial,Helvetica,sans-serif;color:${C.muted};">
            ${escape(r.bike)} &middot; ${escape(r.dueAt)}
          </div>
        </td>
        <td align="right" style="padding:14px 20px;border-top:1px solid ${C.border};white-space:nowrap;">
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${r.bg};color:${r.fg};font:600 12px/16px Arial,Helvetica,sans-serif;">
            ${escape(r.word)}
          </span>
          <div style="font:400 12px/18px Arial,Helvetica,sans-serif;color:${C.muted};padding-top:4px;">
            ${escape(r.detail)}
          </div>
        </td>
      </tr>`,
    )
    .join('');

  return `<!doctype html>
<html><body style="margin:0;padding:24px 12px;background:${C.bg};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;">
    <tr><td style="padding-bottom:16px;font:700 18px/24px Arial,Helvetica,sans-serif;color:${C.brand};">
      SEMMT <span style="font-weight:400;color:${C.muted};font-size:12px;letter-spacing:1px;">MAINTENANCE TRACKER</span>
    </td></tr>
    <tr><td style="background:${C.surface};border:1px solid ${C.border};border-radius:6px;">
      <div style="padding:20px 20px 4px;">
        <div style="font:700 20px/26px Arial,Helvetica,sans-serif;color:${C.text};">${escape(title)}</div>
        <div style="font:400 14px/20px Arial,Helvetica,sans-serif;color:${C.muted};padding:6px 0 14px;">${escape(intro)}</div>
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cells}</table>
      ${
        notice
          ? `<div style="margin:0;padding:12px 20px;border-top:1px solid ${C.border};background:${C.bg};font:400 12px/18px Arial,Helvetica,sans-serif;color:${C.muted};border-radius:0 0 5px 5px;">${escape(notice)}</div>`
          : ''
      }
    </td></tr>
    <tr><td style="padding-top:16px;font:400 12px/18px Arial,Helvetica,sans-serif;color:${C.muted};">
      ${escape(footer)}
    </td></tr>
  </table>
</body></html>`;
}

/**
 * Maintenance reminder digest.
 *
 * @param {object} user      the recipient
 * @param {Array<{reminder, motorcycle}>} items  already filtered by preference
 */
export function reminderEmail(user, items, nudges = []) {
  const rows = items.map(({ reminder, motorcycle }) => itemLine(reminder, motorcycle));
  const notice = estimateNotice(items.map((i) => i.projection ?? {}));

  /*
   * Bikes we cannot project for ride along in the same email rather than
   * getting one of their own. They used to be counted and marked as nudged
   * while appearing in no message at all, which silenced them for a fortnight
   * without ever having told the rider anything.
   */
  rows.push(...nudges.map(nudgeLine));
  const overdue = rows.filter((r) => r.word === 'Overdue').length;
  const dueSoon = rows.length - overdue;

  const parts = [];
  if (overdue) parts.push(`${overdue} overdue`);
  if (dueSoon) parts.push(`${dueSoon} due soon`);
  if (nudges.length) {
    parts.push(
      `${nudges.length} motorcycle${nudges.length === 1 ? '' : 's'} needing a mileage reading`,
    );
  }
  const summary = parts.join(', ');

  const subject =
    overdue > 0
      ? `${overdue} overdue service ${overdue === 1 ? 'item' : 'items'} on your motorcycle`
      : `${dueSoon} service ${dueSoon === 1 ? 'item is' : 'items are'} due soon`;

  const intro = `Hi ${user.firstName}, you have ${summary}.`;
  const footer =
    'You are receiving this because email notifications are on for your SEMMT account. ' +
    'Turn them off under Profile → Notification preferences.';

  const text = [
    intro,
    '',
    ...rows.map((r) => `- ${r.item} (${r.bike}) — ${r.word}, ${r.detail}, ${r.dueAt}`),
    ...(notice ? ['', notice] : []),
    '',
    footer,
  ].join('\n');

  return {
    subject,
    text,
    html: shell('Maintenance reminders', intro, rows, footer, notice),
  };
}

/**
 * Sent for a bike we cannot project for — no `avgKmPerDay` — whose odometer
 * reading has gone stale. Asks for a number rather than inventing one.
 *
 * @param {Array<{motorcycle, projection}>} nudges
 */
export function nudgeEmail(user, nudges) {
  const rows = nudges.map(nudgeLine);
  const many = nudges.length !== 1;
  const intro =
    `Hi ${user.firstName}, we cannot tell whether your service items are due — ` +
    `${many ? 'these motorcycles have' : 'this motorcycle has'} no recent mileage reading.`;
  const footer =
    'Open SEMMT and use Update mileage on the dashboard. Setting an average km ' +
    'per day for the bike lets us estimate between readings, so you get ' +
    'reminders without having to check in.';

  return {
    subject: many ? 'Update your mileage in SEMMT' : `How many km is your ${nudges[0].motorcycle.motorcycleType} on?`,
    text: [
      intro,
      '',
      ...rows.map((r) => `- ${r.item} — ${r.bike}, ${r.dueAt}`),
      '',
      footer,
    ].join('\n'),
    html: shell('Mileage needed', intro, rows, footer),
  };
}

/** Sent by POST /api/notifications/test — proves the credentials work. */
export function testEmail(user) {
  const intro = `Hi ${user.firstName}, your SEMMT email notifications are working.`;
  const footer = 'Sent from the /api/notifications/test endpoint.';
  const rows = [
    {
      item: 'Test message',
      bike: 'No motorcycle involved',
      dueAt: 'nothing is due',
      detail: 'delivered',
      ...statusColours(STATUS.DUE_SOON),
      word: 'Test',
    },
  ];
  return {
    subject: 'SEMMT — email notifications are working',
    text: `${intro}\n\n${footer}`,
    html: shell('Email is set up', intro, rows, footer),
  };
}
