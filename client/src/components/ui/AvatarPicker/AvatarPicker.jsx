import { useRef, useState } from 'react';
import { Camera, Upload } from 'lucide-react';
import Button from '../Button/Button';
import fileToResizedDataUrl from '../../../lib/image';
import styles from './AvatarPicker.module.css';

/**
 * Circular avatar well + file picker, for `User.profilePicture`.
 *
 * Lifted out of RegisterPage so Edit profile can offer the same control rather
 * than a second copy of it. The file never reaches the network at full size —
 * lib/image.js centre-crops and re-encodes it to a 256px JPEG data URI first.
 *
 * The picked-file error is owned here because it can only ever come from this
 * control (an unreadable file, or one that isn't an image); no caller has a
 * reason to raise or clear it.
 *
 * @param {string|null} value      current data URI, or null
 * @param {function}    onChange   receives the next data URI, or null on remove
 * @param {string}      [label]
 * @param {string}      [hint]
 * @param {string}      [chooseLabel]  button text when nothing is set yet
 */
export default function AvatarPicker({
  value,
  onChange,
  label = 'Profile picture',
  hint,
  chooseLabel = 'Choose photo',
}) {
  const inputRef = useRef(null);
  const [error, setError] = useState(null);

  async function onPicked(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      onChange(await fileToResizedDataUrl(file));
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }

  function remove() {
    onChange(null);
    setError(null);
    // Clearing the input matters: without it, re-picking the same file fires
    // no change event and the photo cannot be restored.
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className={styles.block}>
      <span className={styles.well}>
        {value ? (
          <img className={styles.preview} src={value} alt="" />
        ) : (
          <Camera size={24} aria-hidden="true" />
        )}
      </span>

      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {hint && <span className={styles.hint}>{hint}</span>}

        <span className={styles.actions}>
          <Button
            variant="secondary"
            brandLabel
            type="button"
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={15} aria-hidden="true" />
            {value ? 'Change photo' : chooseLabel}
          </Button>
          {value && (
            <button type="button" className={styles.remove} onClick={remove}>
              Remove
            </button>
          )}
        </span>

        {error && (
          <span className={styles.hint} role="alert">
            {error}
          </span>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className={styles.input}
          onChange={onPicked}
          aria-label={label}
        />
      </span>
    </div>
  );
}
