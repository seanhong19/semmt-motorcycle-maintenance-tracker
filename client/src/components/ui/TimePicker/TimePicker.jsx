import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Clock } from 'lucide-react';
import {
  HOURS_12,
  MINUTES,
  PERIODS,
  formatTime,
  parseTime,
} from '../../../lib/schedule';
import styles from './TimePicker.module.css';

/**
 * Collapsible scrollable list time picker: a compact row showing the current
 * value, which expands into three columns (hour · minute · AM/PM).
 *
 * Minute granularity is per-minute (00–59) — the reference mock shows 41, 42,
 * 43…, so any minute must be reachable.
 *
 * @param {string}   value            e.g. "8:30am"
 * @param {function} onChange         receives the next "h:mmam" string
 * @param {boolean}  [defaultOpen]    start expanded
 */
export default function TimePicker({
  label,
  value,
  onChange,
  error,
  defaultOpen = false,
}) {
  const panelId = useId();
  const rootRef = useRef(null);
  const [open, setOpen] = useState(defaultOpen);

  const { hour, minute, period } = parseTime(value);

  const emit = (next) =>
    onChange(formatTime({ hour, minute, period, ...next }));

  /*
   * Close on an outside click or Escape. Two pickers sit next to each other in
   * the workshop form, so opening one dismisses the other without either
   * needing to know about the other.
   *
   * This listens for `click`, not `mousedown`, on purpose. Closing on mousedown
   * collapses this panel — ~214px — before the click resolves, which shifts the
   * other trigger out from under the cursor so its click never lands and the
   * user has to press twice. By `click` the press has already been delivered.
   *
   * The click that opens a picker can reach this listener too, but the target is
   * inside `rootRef` in that case, so it never closes itself.
   */
  useEffect(() => {
    if (!open) return undefined;

    const onDocumentClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className={styles.wrapper} ref={rootRef}>
      {label && <span className={styles.label}>{label}</span>}

      <button
        type="button"
        className={[
          styles.trigger,
          open && styles.triggerOpen,
          error && styles.triggerError,
        ]
          .filter(Boolean)
          .join(' ')}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${label ?? 'Time'}: ${value}. ${open ? 'Collapse' : 'Expand'} to change.`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={styles.triggerLead}>
          <Clock size={16} className={styles.triggerIcon} aria-hidden="true" />
          <span className={styles.triggerValue}>{value}</span>
        </span>
        <ChevronDown
          size={16}
          className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className={styles.panel} id={panelId}>
          <div className={styles.columns}>
            <Column
              items={HOURS_12}
              selected={hour}
              onSelect={(v) => emit({ hour: v })}
              ariaLabel={`${label ?? 'Time'} — hour`}
            />
            <Column
              items={MINUTES}
              selected={minute}
              onSelect={(v) => emit({ minute: v })}
              ariaLabel={`${label ?? 'Time'} — minute`}
            />
            <Column
              items={PERIODS}
              selected={period}
              onSelect={(v) => emit({ period: v })}
              ariaLabel={`${label ?? 'Time'} — AM or PM`}
              className={styles.periodColumn}
            />
          </div>
          {/*
            Tapping outside is not obvious on touch, and the trigger scrolls out
            of reach once the panel is open — so give it an explicit dismiss.
          */}
          <button type="button" className={styles.done} onClick={() => setOpen(false)}>
            Done
          </button>
        </div>
      )}

      {error && <span className={styles.errorText}>{error}</span>}
    </div>
  );
}

function Column({ items, selected, onSelect, ariaLabel, className = '' }) {
  const listRef = useRef(null);

  /*
   * Bring the selected row into view, but only when it is actually off-screen.
   * Scrolling on every change would yank the list back to the top each time the
   * user picks a neighbouring value. Runs on mount, so opening the panel starts
   * the columns at their current values.
   */
  useEffect(() => {
    const list = listRef.current;
    const option = list?.querySelector('[data-selected="true"]');
    if (!list || !option) return;

    const top = option.offsetTop - list.offsetTop;
    const bottom = top + option.offsetHeight;
    const visibleTop = list.scrollTop;
    const visibleBottom = visibleTop + list.clientHeight;

    if (top < visibleTop || bottom > visibleBottom) {
      list.scrollTop = top;
    }
  }, [selected]);

  function onKeyDown(event) {
    const index = items.indexOf(selected);
    if (index === -1) return;

    let next = null;
    if (event.key === 'ArrowDown') next = items[Math.min(index + 1, items.length - 1)];
    else if (event.key === 'ArrowUp') next = items[Math.max(index - 1, 0)];
    else if (event.key === 'Home') next = items[0];
    else if (event.key === 'End') next = items[items.length - 1];
    else if (event.key === 'PageDown') next = items[Math.min(index + 5, items.length - 1)];
    else if (event.key === 'PageUp') next = items[Math.max(index - 5, 0)];

    if (next !== null) {
      event.preventDefault();
      onSelect(next);
    }
  }

  return (
    <div
      ref={listRef}
      role="listbox"
      tabIndex={0}
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={`${styles.column} ${className}`}
    >
      {items.map((item) => {
        const isSelected = item === selected;
        return (
          <button
            key={item}
            type="button"
            role="option"
            aria-selected={isSelected}
            data-selected={isSelected ? 'true' : undefined}
            className={`${styles.option} ${isSelected ? styles.selected : ''}`}
            onClick={() => onSelect(item)}
            // The column owns keyboard navigation; options aren't tab stops.
            tabIndex={-1}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}
