import { Bike } from 'lucide-react';
import Card from '../../ui/Card/Card';
import { formatCurrency, formatKm } from '../../../lib/format';
import styles from './ServiceHistoryCard.module.css';

/**
 * @param {object} service  Prisma Service with `workshop` AND `motorcycle`
 *                          included — serviceDate, serviceMileage,
 *                          totalCost (STRING)
 * @param {string} to       detail route
 */
export default function ServiceHistoryCard({ service, to, selected = false }) {
  const bike = service.motorcycle;

  return (
    <Card as="li" to={to} selected={selected}>
      <div className={styles.header}>
        <span className={styles.workshop}>{service.workshop?.workshopName}</span>
        <span className={styles.cost}>{formatCurrency(service.totalCost)}</span>
      </div>

      {/* Which bike this visit was for, ahead of the mileage it was done at. */}
      {bike && (
        <div className={styles.bike}>
          <Bike size={14} className={styles.bikeIcon} aria-hidden="true" />
          <span className={styles.bikeType}>{bike.motorcycleType}</span>
          <span className={styles.bikePlate}>{bike.plateNumber}</span>
        </div>
      )}

      <div className={styles.meta}>
        {/* serviceDate is @db.Date -> ISO string; show just the date part. */}
        <span className={styles.date}>{String(service.serviceDate).slice(0, 10)}</span>
        <span aria-hidden="true">·</span>
        <span className={styles.mileage}>
          at {formatKm(service.serviceMileage)} km
        </span>
      </div>
    </Card>
  );
}
