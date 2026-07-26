import { Plus, X } from 'lucide-react';
import Button from '../../ui/Button/Button';
import IconButton from '../../ui/IconButton/IconButton';
import styles from './IntervalEditor.module.css';

/**
 * @param {Array} intervals  Prisma ServiceInterval[] — itemName, intervalKm,
 *                           lastServiceMileage
 *
 * Presentational in this pass — inputs are uncontrolled with defaultValue,
 * since no persistence exists yet.
 */
export default function IntervalEditor({ intervals = [] }) {
  return (
    <div className={styles.editor}>
      <div className={styles.headerRow}>
        <span className={`${styles.headerLabel} ${styles.itemCol}`}>
          Service item
        </span>
        <span className={`${styles.headerLabel} ${styles.kmCol}`}>
          Every (km)
        </span>
        <span className={styles.actionCol} aria-hidden="true" />
      </div>

      {intervals.length === 0 ? (
        <p className={styles.empty}>
          No service intervals yet. Add one to start getting reminders.
        </p>
      ) : (
        intervals.map((interval) => (
          <div className={styles.row} key={interval.id}>
            <input
              className={`${styles.input} ${styles.itemCol}`}
              defaultValue={interval.itemName}
              aria-label="Service item"
            />
            <input
              className={`${styles.input} ${styles.kmCol} ${styles.mono}`}
              defaultValue={interval.intervalKm}
              inputMode="numeric"
              aria-label="Interval in kilometres"
            />
            <IconButton
              variant="ghost"
              label={`Remove ${interval.itemName}`}
              className={styles.actionCol}
            >
              <X size={16} aria-hidden="true" />
            </IconButton>
          </div>
        ))
      )}

      <Button variant="tertiary">
        <Plus size={16} aria-hidden="true" />
        Add interval
      </Button>
    </div>
  );
}
