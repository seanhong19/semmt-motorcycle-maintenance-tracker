import { ChevronsUpDown } from 'lucide-react';
import styles from './MotorcycleSelector.module.css';

/**
 * @param {Array} motorcycles   Prisma Motorcycle[]
 * @param {string} selectedId
 * @param {function} onChange   receives the new motorcycle id
 */
export default function MotorcycleSelector({
  motorcycles,
  selectedId,
  onChange,
}) {
  const selected =
    motorcycles.find((m) => m.id === selectedId) ?? motorcycles[0];

  if (!selected) return null;

  return (
    <div className={styles.selector}>
      <span className={styles.text}>
        <span className={styles.type}>{selected.motorcycleType}</span>
        <span className={styles.plate}>{selected.plateNumber}</span>
      </span>
      <ChevronsUpDown size={16} className={styles.chevron} aria-hidden="true" />

      <select
        className={styles.nativeSelect}
        value={selected.id}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Select motorcycle"
      >
        {motorcycles.map((motorcycle) => (
          <option key={motorcycle.id} value={motorcycle.id}>
            {motorcycle.motorcycleType} · {motorcycle.plateNumber}
          </option>
        ))}
      </select>
    </div>
  );
}
