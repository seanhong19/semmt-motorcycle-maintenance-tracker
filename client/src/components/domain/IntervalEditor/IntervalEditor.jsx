import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import Button from '../../ui/Button/Button';
import ErrorState from '../../ui/ErrorState/ErrorState';
import IconButton from '../../ui/IconButton/IconButton';
import api from '../../../lib/api';
import styles from './IntervalEditor.module.css';

/**
 * Service-interval editor. Works in two modes so the same UI serves both the
 * Add and Edit motorcycle panels:
 *
 *  - PERSISTED (`motorcycleId` given, i.e. editing an existing bike):
 *    each row is written straight to /api/intervals, then `onChanged` refetches.
 *    Rows save independently so renaming a bike can't silently rewrite its
 *    reminder schedule.
 *
 *  - DRAFT (`motorcycleId` absent, i.e. creating a bike):
 *    intervals can't be persisted yet — ServiceInterval.motorcycleId is a
 *    required foreign key and the bike has no id. Rows are held in a local
 *    array via `onChange`, and the parent POSTs them right after it creates
 *    the motorcycle.
 *
 * @param {string}   [motorcycleId]
 * @param {Array}    intervals            ServiceInterval[] or draft rows
 * @param {function} [onChanged]          persisted mode: refetch after mutation
 * @param {function} [onChange]           draft mode: receives the next array
 * @param {number}   [defaultLastMileage] seeds "Last at (km)" for new rows
 */
export default function IntervalEditor({
  motorcycleId,
  intervals = [],
  onChanged,
  onChange,
  defaultLastMileage,
}) {
  const persisted = Boolean(motorcycleId);

  const [draft, setDraft] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  async function run(fn) {
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function saveRow(interval, patch) {
    if (!persisted) {
      onChange(
        intervals.map((i) => (i.id === interval.id ? { ...i, ...patch } : i)),
      );
      return;
    }
    setBusyId(interval.id);
    await run(async () => {
      await api.patch(`/intervals/${interval.id}`, patch);
      await onChanged?.();
    });
  }

  async function remove(interval) {
    if (!persisted) {
      onChange(intervals.filter((i) => i.id !== interval.id));
      return;
    }
    setBusyId(interval.id);
    await run(async () => {
      await api.delete(`/intervals/${interval.id}`);
      await onChanged?.();
    });
  }

  async function addDraft() {
    if (!draft?.itemName?.trim() || !draft?.intervalKm) {
      setError(new Error('Enter both a service item and an interval in km'));
      return;
    }

    const lastServiceMileage =
      draft.lastServiceMileage !== '' && draft.lastServiceMileage !== undefined
        ? Number(draft.lastServiceMileage)
        : (defaultLastMileage ?? 0);

    if (!persisted) {
      onChange([
        ...intervals,
        {
          // Local-only id so React keys and row removal work before saving.
          id: crypto.randomUUID(),
          itemName: draft.itemName.trim(),
          intervalKm: Number(draft.intervalKm),
          lastServiceMileage,
        },
      ]);
      setDraft(null);
      setError(null);
      return;
    }

    setBusyId('new');
    await run(async () => {
      await api.post('/intervals', {
        motorcycleId,
        itemName: draft.itemName.trim(),
        intervalKm: Number(draft.intervalKm),
        lastServiceMileage,
      });
      setDraft(null);
      await onChanged?.();
    });
  }

  return (
    <div className={styles.editor}>
      <div className={styles.headerRow}>
        <span className={`${styles.headerLabel} ${styles.itemCol}`}>Service item</span>
        <span className={`${styles.headerLabel} ${styles.kmCol}`}>Every (km)</span>
        <span className={`${styles.headerLabel} ${styles.kmCol}`}>Last at (km)</span>
        <span className={styles.actionCol} aria-hidden="true" />
      </div>

      {error && <ErrorState error={error} title="Interval not saved" />}

      {intervals.length === 0 && !draft && (
        <p className={styles.empty}>
          No service intervals yet. Add one to start getting reminders.
        </p>
      )}

      {intervals.map((interval) => (
        <IntervalRow
          key={interval.id}
          interval={interval}
          busy={busyId === interval.id}
          onSave={(patch) => saveRow(interval, patch)}
          onRemove={() => remove(interval)}
        />
      ))}

      {draft && (
        <div className={styles.row}>
          <input
            className={`${styles.input} ${styles.itemCol}`}
            placeholder="e.g. Engine oil"
            value={draft.itemName}
            autoFocus
            onChange={(e) => setDraft({ ...draft, itemName: e.target.value })}
            aria-label="New service item"
          />
          {/*
            The draft row's labels are distinct from the saved rows' ("New …"),
            otherwise every row in the list announces identically to a screen
            reader and there is no way to tell the unsaved one apart.
          */}
          <input
            className={`${styles.input} ${styles.kmCol} ${styles.mono}`}
            placeholder="2000"
            inputMode="numeric"
            value={draft.intervalKm}
            onChange={(e) =>
              setDraft({ ...draft, intervalKm: e.target.value.replace(/[^\d]/g, '') })
            }
            aria-label="New interval in kilometres"
          />
          <input
            className={`${styles.input} ${styles.kmCol} ${styles.mono}`}
            placeholder={defaultLastMileage != null ? String(defaultLastMileage) : 'now'}
            inputMode="numeric"
            value={draft.lastServiceMileage}
            onChange={(e) =>
              setDraft({
                ...draft,
                lastServiceMileage: e.target.value.replace(/[^\d]/g, ''),
              })
            }
            aria-label="New mileage at last service"
          />
          <IconButton
            variant="primary"
            label="Save new interval"
            className={styles.actionCol}
            onClick={addDraft}
            disabled={busyId === 'new'}
          >
            <Check size={16} aria-hidden="true" />
          </IconButton>
        </div>
      )}

      {draft ? (
        <Button variant="tertiary" onClick={() => setDraft(null)}>
          Cancel
        </Button>
      ) : (
        <Button
          variant="tertiary"
          onClick={() =>
            setDraft({ itemName: '', intervalKm: '', lastServiceMileage: '' })
          }
        >
          <Plus size={16} aria-hidden="true" />
          Add interval
        </Button>
      )}

      {!persisted && intervals.length > 0 && (
        <p className={styles.note}>
          {intervals.length} interval{intervals.length === 1 ? '' : 's'} will be
          saved with the motorcycle.
        </p>
      )}
    </div>
  );
}

/** One row. Saves on blur, so there's no per-row Save button. */
function IntervalRow({ interval, busy, onSave, onRemove }) {
  const [itemName, setItemName] = useState(interval.itemName);
  const [intervalKm, setIntervalKm] = useState(String(interval.intervalKm));
  const [lastServiceMileage, setLastServiceMileage] = useState(
    String(interval.lastServiceMileage),
  );

  function commit() {
    const patch = {};
    if (itemName.trim() && itemName !== interval.itemName) {
      patch.itemName = itemName.trim();
    }
    if (intervalKm && Number(intervalKm) !== interval.intervalKm) {
      patch.intervalKm = Number(intervalKm);
    }
    if (
      lastServiceMileage !== '' &&
      Number(lastServiceMileage) !== interval.lastServiceMileage
    ) {
      patch.lastServiceMileage = Number(lastServiceMileage);
    }
    if (Object.keys(patch).length) onSave(patch);
  }

  return (
    <div className={styles.row}>
      <input
        className={`${styles.input} ${styles.itemCol}`}
        value={itemName}
        disabled={busy}
        onChange={(e) => setItemName(e.target.value)}
        onBlur={commit}
        aria-label="Service item"
      />
      {/* Scoped by item name so rows are distinguishable to assistive tech. */}
      <input
        className={`${styles.input} ${styles.kmCol} ${styles.mono}`}
        value={intervalKm}
        inputMode="numeric"
        disabled={busy}
        onChange={(e) => setIntervalKm(e.target.value.replace(/[^\d]/g, ''))}
        onBlur={commit}
        aria-label={`${interval.itemName} — interval in kilometres`}
      />
      <input
        className={`${styles.input} ${styles.kmCol} ${styles.mono}`}
        value={lastServiceMileage}
        inputMode="numeric"
        disabled={busy}
        onChange={(e) => setLastServiceMileage(e.target.value.replace(/[^\d]/g, ''))}
        onBlur={commit}
        aria-label={`${interval.itemName} — mileage at last service`}
      />
      <IconButton
        variant="ghost"
        label={`Remove ${interval.itemName}`}
        className={styles.actionCol}
        disabled={busy}
        onClick={onRemove}
      >
        <X size={16} aria-hidden="true" />
      </IconButton>
    </div>
  );
}
