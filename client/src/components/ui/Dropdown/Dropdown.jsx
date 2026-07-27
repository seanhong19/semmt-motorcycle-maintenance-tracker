import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import styles from './Dropdown.module.css';

const PANEL_MAX_HEIGHT = 264;
const MIN_PANEL_HEIGHT = 120;
const MARGIN = 4;
const PAGE_STEP = 5;
const TYPEAHEAD_RESET_MS = 600;

/**
 * Themed replacement for a native <select>.
 *
 * A native `<option>` list is painted by the OS, not the page: white sheet,
 * system blue highlight, system font. Next to the TimePicker — cream panel,
 * teal selected row, mono numerals — it read as a different product. Nothing in
 * CSS can restyle that popup, so the list is rebuilt here from the TimePicker's
 * own vocabulary (`.column` / `.option` / `.selected`) and the two controls now
 * match.
 *
 * The panel is portalled to <body> and positioned `fixed` against the trigger.
 * The TimePicker expands inline instead, because it lives inside a 400px drawer
 * with `overflow-y: auto` that would clip an absolutely positioned child — the
 * portal sidesteps that same clipping without pushing the form down, which
 * matters here because the country list is 200 rows deep.
 *
 * Focus stays on the trigger while the list is open and the active row is
 * tracked with `aria-activedescendant`, which is the pattern screen readers
 * expect from a combobox and keeps Escape/typeahead handling in one place.
 *
 * @param {Array<{value: string, label: string, hint?: string}>} options
 * @param {string}   value
 * @param {function} onChange     receives the next value (not an event)
 * @param {string}   [placeholder] shown when nothing is selected
 * @param {string}   [displayValue] override the trigger text when the closed
 *                                  control should be terser than the row (the
 *                                  dial picker shows "+60", the row "Malaysia")
 * @param {'match'|'auto'} [panelWidth]  'auto' lets the list outgrow a narrow
 *                                       trigger (the +60 dial-code picker)
 * @param {boolean}  [bare]       skip the built-in trigger chrome; the caller
 *                                supplies its own (MotorcycleSelector)
 * @param {function} [children]   render fn given the selected option
 */
export default function Dropdown({
  options = [],
  value,
  onChange,
  placeholder,
  displayValue,
  label,
  id,
  name,
  error,
  mono = false,
  disabled = false,
  panelWidth = 'match',
  bare = false,
  triggerClassName = '',
  children,
}) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const panelId = `${triggerId}-listbox`;

  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const naturalHeightRef = useRef(0);
  const typeaheadRef = useRef({ buffer: '', timer: 0 });

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex === -1 ? null : options[selectedIndex];

  /*
   * Anchor the panel under (or over) the trigger. Runs on open and again on
   * scroll/resize, so the list tracks its field instead of detaching from it —
   * the drawer and the page both scroll underneath a fixed-position panel.
   */
  const position = useCallback(() => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;

    const rect = trigger.getBoundingClientRect();

    /*
     * Uses the height measured once on open, never a fresh read. Clearing
     * max-height to re-measure makes the panel briefly unscrollable, and the
     * browser resets scrollTop to 0 when that happens — which pinned a 200-row
     * country list to "Afghanistan" every time it repositioned.
     */
    const wanted = Math.min(naturalHeightRef.current, PANEL_MAX_HEIGHT);

    const below = window.innerHeight - rect.bottom - MARGIN * 2;
    const above = rect.top - MARGIN * 2;
    const flip = below < wanted && above > below;

    panel.style.maxHeight = `${Math.max(MIN_PANEL_HEIGHT, Math.min(wanted, flip ? above : below))}px`;
    panel.style.minWidth = `${rect.width}px`;
    panel.style.width = panelWidth === 'match' ? `${rect.width}px` : '';

    if (flip) {
      panel.style.top = '';
      panel.style.bottom = `${window.innerHeight - rect.top + MARGIN}px`;
    } else {
      panel.style.bottom = '';
      panel.style.top = `${rect.bottom + MARGIN}px`;
    }

    // Keep it on screen when the trigger sits near the right edge.
    const width = panel.offsetWidth;
    const left = Math.min(rect.left, window.innerWidth - width - MARGIN * 2);
    panel.style.left = `${Math.max(MARGIN * 2, left)}px`;
  }, [panelWidth]);

  useLayoutEffect(() => {
    if (!open) return undefined;

    // Measure the list unconstrained, before any max-height exists. Runs in a
    // layout effect so the full-height panel is never painted.
    naturalHeightRef.current = panelRef.current?.scrollHeight ?? 0;
    position();

    // `capture` so a scroll inside the drawer counts, not just the window's.
    const onScroll = (event) => {
      // Not the panel's own scrolling — repositioning on that would fight the
      // user for control of the list.
      if (event.target === panelRef.current) return;
      position();
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open, position]);

  /*
   * Close on an outside click or Escape.
   *
   * Listens for `click`, not `mousedown` — the same reason the TimePicker does:
   * closing on mousedown reflows the page before the click resolves, so a press
   * aimed at another control lands on whatever moved into its place. By `click`
   * the press has already been delivered. The click that opens this dropdown
   * can reach the listener too, but its target is the trigger, which is excluded.
   */
  useEffect(() => {
    if (!open) return undefined;

    const onDocumentClick = (event) => {
      if (
        !triggerRef.current?.contains(event.target) &&
        !panelRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('click', onDocumentClick);
    return () => document.removeEventListener('click', onDocumentClick);
  }, [open]);

  // Keep the active row visible, but only when it has actually scrolled out.
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    panelRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  function openList(index = selectedIndex) {
    if (disabled) return;
    setActiveIndex(index === -1 ? 0 : index);
    setOpen(true);
  }

  function close({ refocus = true } = {}) {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }

  function commit(index) {
    const option = options[index];
    if (!option) return;
    onChange?.(option.value);
    close();
  }

  /* Jump to the first option starting with what was typed, as a select does. */
  function typeahead(key) {
    const state = typeaheadRef.current;
    window.clearTimeout(state.timer);
    state.buffer += key.toLowerCase();
    state.timer = window.setTimeout(() => {
      state.buffer = '';
    }, TYPEAHEAD_RESET_MS);

    const from = open ? activeIndex + 1 : selectedIndex + 1;
    const ordered = [
      ...options.slice(from),
      ...options.slice(0, Math.max(0, from)),
    ];
    const match = ordered.find((option) =>
      option.label.toLowerCase().startsWith(state.buffer),
    );
    if (!match) return;

    const index = options.indexOf(match);
    if (open) setActiveIndex(index);
    else onChange?.(match.value);
  }

  function onKeyDown(event) {
    if (disabled) return;
    const { key } = event;

    if (key === 'Escape') {
      if (open) {
        event.preventDefault();
        close();
      }
      return;
    }

    // Tab must move on, not be swallowed — just dismiss the list first.
    if (key === 'Tab') {
      if (open) close({ refocus: false });
      return;
    }

    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        event.preventDefault();
        openList();
        return;
      }
    } else {
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        commit(activeIndex);
        return;
      }
      const last = options.length - 1;
      let next = null;
      if (key === 'ArrowDown') next = Math.min(activeIndex + 1, last);
      else if (key === 'ArrowUp') next = Math.max(activeIndex - 1, 0);
      else if (key === 'Home') next = 0;
      else if (key === 'End') next = last;
      else if (key === 'PageDown') next = Math.min(activeIndex + PAGE_STEP, last);
      else if (key === 'PageUp') next = Math.max(activeIndex - PAGE_STEP, 0);

      if (next !== null) {
        event.preventDefault();
        setActiveIndex(next);
        return;
      }
    }

    if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      typeahead(key);
    }
  }

  const triggerClasses = [
    !bare && styles.trigger,
    !bare && open && styles.triggerOpen,
    !bare && error && styles.triggerError,
    triggerClassName,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <button
        ref={triggerRef}
        id={triggerId}
        name={name}
        type="button"
        role="combobox"
        className={triggerClasses}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-activedescendant={
          open && activeIndex >= 0 ? `${panelId}-${activeIndex}` : undefined
        }
        aria-label={label}
        aria-invalid={error ? 'true' : undefined}
        onClick={() => (open ? close({ refocus: false }) : openList())}
        onKeyDown={onKeyDown}
      >
        {children ? (
          children(selected)
        ) : (
          <>
            <span
              className={[
                styles.value,
                mono && styles.mono,
                // The empty-value row *is* the placeholder — mute it on the
                // trigger the way a text field's placeholder is muted.
                (!selected || selected.value === '') && styles.placeholder,
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {displayValue ?? selected?.label ?? placeholder ?? ''}
            </span>
            <ChevronDown
              size={16}
              className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
              aria-hidden="true"
            />
          </>
        )}
      </button>

      {open &&
        createPortal(
          <ul
            ref={panelRef}
            id={panelId}
            role="listbox"
            className={styles.panel}
            aria-label={label}
          >
            {options.map((option, index) => {
              const isSelected = index === selectedIndex;
              return (
                <li
                  // Values are not guaranteed unique — several countries share
                  // a dial code — so the index has to be part of the key.
                  key={`${option.value}-${index}`}
                  id={`${panelId}-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  data-index={index}
                  className={[
                    styles.option,
                    mono && styles.mono,
                    index === activeIndex && styles.active,
                    isSelected && styles.selected,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  /*
                   * Selecting on mousedown would fire before the document click
                   * listener above, closing the panel mid-press. Click keeps the
                   * two in a predictable order.
                   */
                  onClick={() => commit(index)}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <span className={styles.optionLabel}>{option.label}</span>
                  {option.hint && (
                    <span className={styles.optionHint}>{option.hint}</span>
                  )}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </>
  );
}
