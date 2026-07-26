import Card from '../../ui/Card/Card';
import StatusChip from '../../ui/StatusChip/StatusChip';
import { formatKm } from '../../../lib/format';
import { STATUS } from '../../../lib/maintenance';
import styles from './ReminderCard.module.css';

/**
 * Takes the raw ServiceInterval plus the owning motorcycle's mileage figures
 * and lets lib/maintenance derive everything — rather than accepting
 * pre-computed display strings, so the API pass changes nothing here.
 *
 * @param {object} interval        Prisma ServiceInterval — itemName, intervalKm,
 *                                 lastServiceMileage
 * @param {object} derived         result of deriveIntervalStatus()
 */
export default function ReminderCard({ interval, derived }) {
  const { status, dueAtKm, remainingKm, overdueByKm, daysRemaining } = derived;
  const isOverdue = status === STATUS.OVERDUE;

  return (
    <Card as="li">
      <div className={styles.header}>
        <span className={styles.itemName}>{interval.itemName}</span>
        <StatusChip status={status} />
      </div>

      <div className={styles.figure}>
        <span className={styles.number}>
          {formatKm(isOverdue ? overdueByKm : remainingKm)}
        </span>
        <span className={styles.caption}>
          {isOverdue ? 'km overdue' : 'km left'}
        </span>
      </div>

      <span className={styles.meta}>
        {isOverdue
          ? `Was due at ${formatKm(dueAtKm)} km`
          : `Due at ${formatKm(dueAtKm)} km`}
        {/*
          The export shows the day estimate only on "Due soon" cards, and only
          when the bike has an avgKmPerDay (nullable in the schema).
        */}
        {!isOverdue && status === STATUS.DUE_SOON && daysRemaining !== null
          ? ` · ~${daysRemaining} days`
          : ''}
      </span>
    </Card>
  );
}
