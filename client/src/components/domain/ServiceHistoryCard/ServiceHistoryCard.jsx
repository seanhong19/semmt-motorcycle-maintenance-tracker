import Card from '../../ui/Card/Card';
import { formatCurrency, formatKm } from '../../../lib/format';
import styles from './ServiceHistoryCard.module.css';

/**
 * @param {object} service  Prisma Service with `workshop` included —
 *                          serviceDate, serviceMileage, totalCost (STRING)
 * @param {string} to       detail route
 */
export default function ServiceHistoryCard({ service, to, selected = false }) {
  return (
    <Card as="li" to={to} selected={selected}>
      <div className={styles.header}>
        <span className={styles.workshop}>{service.workshop?.workshopName}</span>
        <span className={styles.cost}>{formatCurrency(service.totalCost)}</span>
      </div>

      <div className={styles.meta}>
        {/* serviceDate is @db.Date -> ISO string; shown raw, as the export does. */}
        <span className={styles.date}>{service.serviceDate}</span>
        <span aria-hidden="true">·</span>
        <span className={styles.mileage}>
          at {formatKm(service.serviceMileage)} km
        </span>
      </div>
    </Card>
  );
}
