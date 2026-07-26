import { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from './Field.module.css';

/**
 * Shared label + box shell. TextField / SelectField / TextareaField all render
 * through this so the exported `Field Label` / `Field Input Box` recipe lives
 * in exactly one place.
 */
function FieldShell({ label, htmlFor, boxClassName = '', children }) {
  return (
    <div className={styles.wrapper}>
      {label && (
        <label className={styles.label} htmlFor={htmlFor}>
          {label}
        </label>
      )}
      <div className={`${styles.box} ${boxClassName}`}>{children}</div>
    </div>
  );
}

/**
 * @param {boolean} mono     numeric fields — mileage, cost, dates
 * @param {string}  prefix   static leading text inside the box ("+60", "RM")
 * @param {node}    trailing element pinned to the right (e.g. the password eye)
 */
export function TextField({
  label,
  mono = false,
  prefix,
  trailing,
  id,
  ...rest
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldShell label={label} htmlFor={fieldId}>
      {prefix && <span className={styles.prefix}>{prefix}</span>}
      <input
        id={fieldId}
        className={`${styles.control} ${mono ? styles.mono : ''}`}
        {...rest}
      />
      {trailing && <span className={styles.trailingButton}>{trailing}</span>}
    </FieldShell>
  );
}

/**
 * `Sel Box` — a native <select> so keyboard and screen-reader behaviour work.
 * The chevron is decorative; the native arrow is suppressed via appearance:none.
 */
export function SelectField({ label, options = [], id, mono = false, ...rest }) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldShell label={label} htmlFor={fieldId}>
      <select
        id={fieldId}
        className={`${styles.control} ${styles.select} ${mono ? styles.mono : ''}`}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown size={16} className={styles.chevron} aria-hidden="true" />
    </FieldShell>
  );
}

/** `Notes Box` — 112px tall multi-line field. */
export function TextareaField({ label, id, ...rest }) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldShell
      label={label}
      htmlFor={fieldId}
      boxClassName={styles.textareaBox}
    >
      <textarea
        id={fieldId}
        className={`${styles.control} ${styles.textarea}`}
        {...rest}
      />
    </FieldShell>
  );
}
