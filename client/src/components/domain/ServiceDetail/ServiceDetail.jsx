import { useState } from 'react';
import { Bike, Clock, MapPin, Phone, X } from 'lucide-react';
import DefinitionList from '../../ui/DefinitionList/DefinitionList';
import Divider from '../../ui/Divider/Divider';
import ErrorState from '../../ui/ErrorState/ErrorState';
import IconButton from '../../ui/IconButton/IconButton';
import Lightbox from '../../ui/Lightbox/Lightbox';
import { formatCurrency, formatKm } from '../../../lib/format';
import api, { uploadUrl } from '../../../lib/api';
import styles from './ServiceDetail.module.css';

/**
 * @param {object} service       Prisma Service with motorcycle + workshop included
 * @param {number|null} odometerDelta  derived — km since the previous visit
 * @param {function} onChanged   called after a successful delete
 * @param {function} [onClose]   shows a close button; desktop side panel only.
 *                               Mobile omits it — MobileAppBar already has back.
 */
export default function ServiceDetail({
  service,
  odometerDelta,
  onChanged,
  onClose,
}) {
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const bike = service.motorcycle;
  const shop = service.workshop;

  async function onDelete() {
    setError(null);
    setDeleting(true);
    try {
      await api.delete(`/services/${service.id}`);
      await onChanged?.();
    } catch (err) {
      setError(err);
      setDeleting(false);
    }
  }

  return (
    <div className={styles.detail}>
      <div className={styles.headerRow}>
        <div className={styles.header}>
          <h2 className={styles.workshopName}>{shop?.workshopName}</h2>
          {shop?.workshopAddress && (
            <span className={styles.addressRow}>
              <MapPin size={14} className={styles.rowIcon} aria-hidden="true" />
              {shop.workshopAddress}
            </span>
          )}
          {shop?.workshopContact && (
            <span className={styles.addressRow}>
              <Phone size={14} className={styles.rowIcon} aria-hidden="true" />
              <span className={styles.mono}>{shop.workshopContact}</span>
            </span>
          )}
          {shop?.workshopWorkingHour && (
            <span className={styles.addressRow}>
              <Clock size={14} className={styles.rowIcon} aria-hidden="true" />
              {shop.workshopWorkingHour}
            </span>
          )}
        </div>

        {onClose && (
          <IconButton
            variant="bare"
            label="Close service record"
            className={styles.close}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      {error && <ErrorState error={error} title="Could not delete" />}

      <Divider />

      {/* Which motorcycle this visit was for. */}
      {bike && (
        <div className={styles.section}>
          <span className={styles.sectionLabel}>Motorcycle</span>
          <div className={styles.bikeRow}>
            <span className={styles.bikeIconWell}>
              <Bike size={18} aria-hidden="true" />
            </span>
            <span className={styles.bikeText}>
              <span className={styles.bikeType}>{bike.motorcycleType}</span>
              <span className={styles.bikePlate}>{bike.plateNumber}</span>
            </span>
          </div>
          <DefinitionList
            items={[
              {
                term: 'Current mileage',
                value: `${formatKm(bike.currentMileage)} km`,
                mono: true,
              },
              {
                term: 'Average per day',
                // avgKmPerDay is nullable in the schema.
                value: bike.avgKmPerDay ? `${bike.avgKmPerDay} km` : '—',
                mono: true,
              },
            ]}
          />
        </div>
      )}

      <Divider />

      <div className={styles.section}>
        <span className={styles.sectionLabel}>This visit</span>
        <DefinitionList
          items={[
            {
              term: 'Service date',
              // @db.Date serialises as an ISO string; show just the date part.
              value: String(service.serviceDate).slice(0, 10),
              mono: true,
            },
            {
              term: 'Mileage at service',
              value: `${formatKm(service.serviceMileage)} km`,
              mono: true,
            },
            {
              term: 'Odometer delta',
              value: odometerDelta === null ? '—' : `+${formatKm(odometerDelta)} km`,
              mono: true,
            },
            {
              term: 'Total cost',
              // totalCost is a Decimal string — formatted, never parsed to float.
              value: formatCurrency(service.totalCost),
              mono: true,
            },
          ]}
        />
      </div>

      <Divider />

      <div className={styles.section}>
        <span className={styles.sectionLabel}>Notes</span>
        {service.notes ? (
          <p className={styles.notes}>{service.notes}</p>
        ) : (
          <p className={styles.muted}>No notes recorded for this visit.</p>
        )}
      </div>

      <div className={styles.section}>
        <span className={styles.sectionLabel}>Invoice photo</span>
        {service.invoicePhoto ? (
          <Lightbox
            src={uploadUrl(service.invoicePhoto)}
            alt={`Invoice from ${shop?.workshopName ?? 'this workshop'}`}
            caption={`${shop?.workshopName ?? 'Invoice'} · ${String(service.serviceDate).slice(0, 10)}`}
          />
        ) : (
          <p className={styles.muted}>No invoice photo attached.</p>
        )}
      </div>

      {onChanged && (
        <>
          <Divider />
          <button
            type="button"
            className={styles.danger}
            onClick={onDelete}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete this record'}
          </button>
        </>
      )}
    </div>
  );
}
