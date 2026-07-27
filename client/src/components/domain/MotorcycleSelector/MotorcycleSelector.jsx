import { Bike, ChevronsUpDown } from 'lucide-react';
import Dropdown from '../../ui/Dropdown/Dropdown';
import styles from './MotorcycleSelector.module.css';

/**
 * @param {Array} motorcycles   Prisma Motorcycle[]
 * @param {string} selectedId
 * @param {function} onChange   receives the new motorcycle id
 */
export default function MotorcycleSelector({
  motorcycles = [],
  selectedId,
  onChange,
}) {
  const selected =
    motorcycles.find((m) => m.id === selectedId) ?? motorcycles[0];

  if (!selected) return null;

  return (
    /*
     * `bare` because this trigger is not the standard field box — it is the
     * dashboard's drawn control, with the bike icon and the type stacked over
     * the plate. Only the panel comes from Dropdown, which is the point: the
     * open list now matches the TimePicker like every other dropdown.
     */
    <Dropdown
      bare
      triggerClassName={styles.selector}
      label="Select motorcycle"
      value={selected.id}
      onChange={onChange}
      options={motorcycles.map((m) => ({
        value: m.id,
        label: m.motorcycleType,
        hint: m.plateNumber,
      }))}
    >
      {() => (
        <>
          <span className={styles.lead}>
            <Bike size={18} className={styles.icon} aria-hidden="true" />
            <span className={styles.text}>
              <span className={styles.type}>{selected.motorcycleType}</span>
              <span className={styles.plate}>{selected.plateNumber}</span>
            </span>
          </span>
          <ChevronsUpDown
            size={16}
            className={styles.chevron}
            aria-hidden="true"
          />
        </>
      )}
    </Dropdown>
  );
}
