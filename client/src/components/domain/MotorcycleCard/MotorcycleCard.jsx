import { Pencil } from 'lucide-react';
import Card from '../../ui/Card/Card';
import IconButton from '../../ui/IconButton/IconButton';
import { formatKm } from '../../../lib/format';
import styles from './MotorcycleCard.module.css';

/**
 * @param {object} motorcycle  Prisma Motorcycle — id, plateNumber,
 *                             motorcycleType, currentMileage, avgKmPerDay
 * @param {string} editTo      route for the edit affordance
 */
export default function MotorcycleCard({ motorcycle, editTo, selected = false }) {
  return (
    <Card as="li" selected={selected}>
      <div className={styles.header}>
        <div className={styles.identity}>
          <span className={styles.type}>{motorcycle.motorcycleType}</span>
          <span className={styles.plate}>{motorcycle.plateNumber}</span>
        </div>
        {editTo && (
          <IconButton
            variant="tint"
            label={`Edit ${motorcycle.motorcycleType}`}
            to={editTo}
          >
            <Pencil size={16} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      <div className={styles.mileageBlock}>
        <span className={styles.mileageLabel}>Current mileage</span>
        <span className={styles.mileageValue}>
          <span className={styles.mileageNumber}>
            {formatKm(motorcycle.currentMileage)}
          </span>
          <span className={styles.mileageUnit}>km</span>
        </span>
      </div>
    </Card>
  );
}
