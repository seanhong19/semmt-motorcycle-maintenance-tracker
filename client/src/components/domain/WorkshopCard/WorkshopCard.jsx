import { Clock, MapPin, Pencil, Phone } from 'lucide-react';
import Card from '../../ui/Card/Card';
import IconButton from '../../ui/IconButton/IconButton';
import styles from './WorkshopCard.module.css';

/**
 * @param {object} workshop  Prisma Workshop — id, workshopName, workshopAddress,
 *                           workshopContact, workshopWorkingHour
 */
export default function WorkshopCard({ workshop, editTo }) {
  return (
    <Card as="li">
      <div className={styles.header}>
        <span className={styles.name}>{workshop.workshopName}</span>
        {editTo && (
          <IconButton
            variant="tint"
            label={`Edit ${workshop.workshopName}`}
            to={editTo}
          >
            <Pencil size={16} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      <div className={styles.details}>
        <span className={styles.row}>
          <MapPin size={15} aria-hidden="true" />
          <span className={styles.rowText}>{workshop.workshopAddress}</span>
        </span>
        <span className={styles.row}>
          <Phone size={15} aria-hidden="true" />
          <span className={`${styles.rowText} ${styles.mono}`}>
            {workshop.workshopContact}
          </span>
        </span>
        <span className={styles.row}>
          <Clock size={15} aria-hidden="true" />
          <span className={styles.rowText}>{workshop.workshopWorkingHour}</span>
        </span>
      </div>
    </Card>
  );
}
