import StatTile from '../../ui/StatTile/StatTile';
import { formatKm } from '../../../lib/format';
import styles from './MileageHero.module.css';

/**
 * @param {object} motorcycle  Prisma Motorcycle — currentMileage, avgKmPerDay
 * @param {{overdue, dueSoon, ok}} summary  from summariseReminders()
 * @param {node} action        the "Update mileage" button
 */
export default function MileageHero({ motorcycle, summary, action }) {
  return (
    <section className={styles.hero}>
      <span className={styles.label}>Current mileage</span>

      <div className={styles.readingRow}>
        <span className={styles.reading}>
          <span className={styles.odometer}>
            {formatKm(motorcycle.currentMileage)}
          </span>
          <span className={styles.unit}>km</span>
        </span>
        {action}
      </div>

      {/*
        avgKmPerDay is nullable in the schema, so the projection line only
        renders when the bike actually has one.
      */}
      {motorcycle.avgKmPerDay ? (
        <span className={styles.note}>
          Projecting ~{motorcycle.avgKmPerDay} km/day
        </span>
      ) : (
        <span className={styles.note}>No daily average recorded yet</span>
      )}

      <div className={styles.stats}>
        <StatTile status="overdue" count={summary.overdue} label="Overdue" />
        <StatTile status="dueSoon" count={summary.dueSoon} label="Due soon" />
        <StatTile status="ok" count={summary.ok} label="OK" />
      </div>
    </section>
  );
}
