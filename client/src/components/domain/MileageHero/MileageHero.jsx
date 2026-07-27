import { useState } from 'react';
import Button from '../../ui/Button/Button';
import StatTile from '../../ui/StatTile/StatTile';
import { formatKm } from '../../../lib/format';
import styles from './MileageHero.module.css';

/**
 * @param {object} motorcycle  Prisma Motorcycle — currentMileage, avgKmPerDay
 * @param {{overdue, dueSoon, ok}} summary  from summariseReminders()
 * @param {function} onUpdateMileage  async (newMileage) => void
 *
 * "Update mileage" edits the odometer in place rather than opening a dialog —
 * the design defines no modal anywhere, so an inline edit avoids inventing one.
 */
export default function MileageHero({ motorcycle, summary, onUpdateMileage, compact }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(motorcycle.currentMileage));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  /*
   * Local state is seeded from props, so when the selected bike or its mileage
   * changes the component is remounted by its caller via a `key` rather than
   * re-synced in an effect. See DashboardPage.
   */

  async function save() {
    const next = Number(value);
    if (!Number.isInteger(next) || next < 0) {
      setError('Enter a whole number of kilometres');
      return;
    }
    if (next < motorcycle.currentMileage) {
      setError('Mileage cannot go backwards');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onUpdateMileage(next);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={styles.hero}>
      <span className={styles.label}>Current mileage</span>

      <div className={styles.readingRow}>
        {editing ? (
          <div className={styles.editRow}>
            <input
              className={styles.editInput}
              value={value}
              inputMode="numeric"
              autoFocus
              aria-label="Current mileage in kilometres"
              onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') save();
                if (e.key === 'Escape') setEditing(false);
              }}
            />
            <span className={styles.unit}>km</span>
            <Button variant="primary" compact onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
            <Button
              variant="secondary"
              compact
              onClick={() => {
                setEditing(false);
                setValue(String(motorcycle.currentMileage));
                setError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <>
            <span className={styles.reading}>
              <span className={styles.odometer}>
                {formatKm(motorcycle.currentMileage)}
              </span>
              <span className={styles.unit}>km</span>
            </span>
            <Button
              variant="secondary"
              brandLabel
              compact={compact}
              onClick={() => setEditing(true)}
            >
              Update mileage
            </Button>
          </>
        )}
      </div>

      {error && <span className={styles.error}>{error}</span>}

      {/* avgKmPerDay is nullable in the schema. */}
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
