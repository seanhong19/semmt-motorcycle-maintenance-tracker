import { useId } from 'react';
import Dropdown from '../Dropdown/Dropdown';
import styles from './Field.module.css';

/**
 * Shared label + box shell. TextField / SelectField / TextareaField all render
 * through this so the exported `Field Label` / `Field Input Box` recipe lives
 * in exactly one place.
 *
 * `error` support is new — the export had a single visual state for inputs and
 * no validation styling at all.
 */
function FieldShell({ label, htmlFor, error, boxClassName = '', children }) {
  return (
    <div className={styles.wrapper}>
      {label && (
        <label className={styles.label} htmlFor={htmlFor}>
          {label}
        </label>
      )}
      <div
        className={`${styles.box} ${boxClassName} ${error ? styles.boxError : ''}`}
      >
        {children}
      </div>
      {error && (
        <span className={styles.errorText} id={`${htmlFor}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * @param {boolean} mono     numeric fields — mileage, cost, dates
 * @param {string}  prefix   static leading text inside the box ("+60", "RM")
 * @param {node}    trailing element pinned to the right (e.g. the password eye)
 * @param {string}  error    validation message; also flags the box red
 */
export function TextField({
  label,
  mono = false,
  prefix,
  trailing,
  error,
  id,
  ...rest
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldShell label={label} htmlFor={fieldId} error={error}>
      {prefix && <span className={styles.prefix}>{prefix}</span>}
      <input
        id={fieldId}
        className={`${styles.control} ${mono ? styles.mono : ''}`}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        {...rest}
      />
      {trailing && <span className={styles.trailingButton}>{trailing}</span>}
    </FieldShell>
  );
}

/**
 * `Sel Box` — the themed Dropdown rather than a native <select>, so the open
 * list is painted by the app (cream panel, teal selected row) instead of by the
 * OS. See Dropdown.jsx for why the native control could not simply be styled.
 *
 * Callers still pass an event-shaped `onChange`, as they did with the <select>;
 * the plain value Dropdown emits is wrapped back up here so no call site had to
 * change.
 */
export function SelectField({
  label,
  options = [],
  placeholder,
  error,
  id,
  name,
  mono = false,
  value,
  onChange,
  disabled,
  ...rest
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  // A placeholder was an extra empty <option>; it is now the empty-value state.
  const resolved = placeholder
    ? [{ value: '', label: placeholder }, ...options]
    : options;

  return (
    <div className={styles.wrapper}>
      {label && (
        <label className={styles.label} htmlFor={fieldId}>
          {label}
        </label>
      )}
      <Dropdown
        id={fieldId}
        name={name}
        options={resolved}
        value={value ?? ''}
        placeholder={placeholder}
        error={error}
        mono={mono}
        disabled={disabled}
        label={label ? undefined : (rest['aria-label'] ?? placeholder)}
        onChange={(next) => onChange?.({ target: { name, value: next } })}
      />
      {error && (
        <span className={styles.errorText} id={`${fieldId}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * Contact field: a dial-code picker beside the number, under one label.
 *
 * The closed control shows only the code ("+60") to stay compact while the open
 * list spells the country out ("Malaysia" · +60), so the panel is allowed to
 * outgrow its 96px trigger — that is what `panelWidth="auto"` is for.
 *
 * @param {Array<{name,iso,dial}>} countries
 * @param {string} dial      currently selected dial code
 * @param {function} onDialChange  receives the new dial code
 */
export function PhoneField({
  label = 'Contact',
  countries = [],
  dial,
  onDialChange,
  onChange,
  error,
  id,
  ...rest
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  /*
   * Strip anything that isn't a digit, space or hyphen before the value ever
   * reaches state — so letters can't be typed OR pasted in. Spaces and hyphens
   * stay because the national format is written "12-345 6789".
   */
  const handleChange = (event) => {
    const cleaned = event.target.value.replace(/[^\d\s-]/g, '');
    if (cleaned !== event.target.value) event.target.value = cleaned;
    onChange?.(event);
  };

  return (
    <div className={styles.wrapper}>
      <label className={styles.label} htmlFor={fieldId}>
        {label}
      </label>

      <div className={styles.phoneRow}>
        <Dropdown
          options={countries.map((c) => ({
            value: c.dial,
            label: c.name,
            hint: c.dial,
          }))}
          value={dial}
          // The closed control stays at the compact "+60"; the open list spells
          // the country out, which is the only way "+1" is distinguishable.
          displayValue={dial}
          onChange={onDialChange}
          label="Country calling code"
          error={error}
          panelWidth="auto"
          triggerClassName={styles.dialTrigger}
          mono
        />

        <div className={`${styles.box} ${styles.numberBox} ${error ? styles.boxError : ''}`}>
          <input
            id={fieldId}
            className={`${styles.control} ${styles.mono}`}
            type="tel"
            inputMode="numeric"
            onChange={handleChange}
            onKeyDown={(event) => {
              // Belt and braces: reject a printable letter at the keystroke, so
              // the caret never jumps from a mid-string correction.
              if (event.key.length === 1 && !/[\d\s-]/.test(event.key)) {
                event.preventDefault();
              }
            }}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? `${fieldId}-error` : undefined}
            {...rest}
          />
        </div>
      </div>

      {error && (
        <span className={styles.errorText} id={`${fieldId}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}

/** `Notes Box` — 112px tall multi-line field. */
export function TextareaField({ label, error, id, ...rest }) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldShell
      label={label}
      htmlFor={fieldId}
      error={error}
      boxClassName={styles.textareaBox}
    >
      <textarea
        id={fieldId}
        className={`${styles.control} ${styles.textarea}`}
        aria-invalid={error ? 'true' : undefined}
        {...rest}
      />
    </FieldShell>
  );
}
