import 'dotenv/config';
import runReminderSweep from '../src/jobs/reminders.js';
import prisma from '../src/lib/prisma.js';

/*
 * Run the daily sweep by hand, from server/:
 *
 *   npm run reminders:dry     what would go out, sends nothing, records nothing
 *   npm run reminders:run     send it now
 *   npm run reminders:reset   forget what was already sent, so it sends again
 *
 * `--at 2026-09-01` pretends it is another date, which is the only practical
 * way to watch a projection actually cross an interval without waiting weeks.
 * It affects the projection and the repeat window; it does not touch the clock
 * used for the timestamps written back.
 */

const args = process.argv.slice(2);
const dryRun = args.includes('--dry');

/*
 * Testing the sweep twice in a row otherwise does nothing the second time —
 * which is correct behaviour and indistinguishable from a broken script. This
 * clears the bookkeeping so the next run behaves like a first run.
 */
if (args.includes('--reset')) {
  const items = await prisma.serviceInterval.updateMany({
    data: { lastNotifiedAt: null, lastNotifiedStatus: null },
  });
  const bikes = await prisma.motorcycle.updateMany({ data: { lastNudgedAt: null } });
  console.log(
    `[reminders] tracking cleared on ${items.count} interval(s) and ${bikes.count} motorcycle(s).`,
  );
  process.exit(0);
}

const atIndex = args.indexOf('--at');
const now = atIndex !== -1 && args[atIndex + 1] ? new Date(args[atIndex + 1]) : new Date();

if (Number.isNaN(now.getTime())) {
  console.error('--at needs a parseable date, e.g. --at 2026-09-01');
  process.exit(1);
}

if (atIndex !== -1) console.log(`[reminders] pretending it is ${now.toISOString()}`);

const summary = await runReminderSweep({ now, dryRun });

for (const d of summary.details) {
  const what = d.error
    ? `ERROR ${d.error}`
    : d.sent || (dryRun && d.count)
      ? `${d.count} item(s) — "${d.subject}"`
      : `skipped (${d.reason})`;
  console.log(`  ${d.email}: ${what}`);
}

process.exit(summary.failed > 0 ? 1 : 0);
