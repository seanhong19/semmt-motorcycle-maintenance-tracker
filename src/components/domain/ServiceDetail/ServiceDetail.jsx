import DefinitionList from '../../ui/DefinitionList/DefinitionList';
import Divider from '../../ui/Divider/Divider';
import { formatCurrency, formatKm } from '../../../lib/format';
import styles from './ServiceDetail.module.css';

/**
 * @param {object} service       Prisma Service with motorcycle + workshop included
 * @param {number|null} odometerDelta  derived — km since the previous visit
 */
export default function ServiceDetail({ service, odometerDelta }) {
  return (
    <div className={styles.detail}>
      <div className={styles.header}>
        <h2 className={styles.workshopName}>
          {service.workshop?.workshopName}
        </h2>
        <span className={styles.workshopAddress}>
          {service.workshop?.workshopAddress}
        </span>
      </div>

      <DefinitionList
        items={[
          { term: 'Service date', value: service.serviceDate, mono: true },
          {
            term: 'Mileage at service',
            value: `${formatKm(service.serviceMileage)} km`,
            mono: true,
          },
          {
            term: 'Odometer delta',
            // null on the first-ever service for a bike — no previous visit.
            value:
              odometerDelta === null
                ? '—'
                : `+${formatKm(odometerDelta)} km`,
            mono: true,
          },
        ]}
      />

      <Divider />

      <div className={styles.section}>
        <span className={styles.sectionLabel}>Notes</span>
        {/* notes is nullable in the schema. */}
        {service.notes ? (
          <p className={styles.notes}>{service.notes}</p>
        ) : (
          <p className={styles.muted}>No notes recorded for this visit.</p>
        )}
      </div>

      <div className={styles.section}>
        <span className={styles.sectionLabel}>Total cost</span>
        <span className={styles.total}>{formatCurrency(service.totalCost)}</span>
      </div>

      <div className={styles.section}>
        <span className={styles.sectionLabel}>Invoice photo</span>
        {/* invoicePhoto is nullable in the schema. */}
        {service.invoicePhoto ? (
          <>
            <img
              className={styles.invoice}
              src={service.invoicePhoto}
              alt={`Invoice from ${service.workshop?.workshopName}`}
            />
            <span className={styles.invoiceHint}>Tap to enlarge</span>
          </>
        ) : (
          <p className={styles.muted}>No invoice photo attached.</p>
        )}
      </div>
    </div>
  );
}
