import { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import styles from './FileDropZone.module.css';

/** 1258291 -> "1.2 MB" */
function humanSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Invoice uploader — now a real file picker with drag & drop.
 *
 * @param {File|null} file       currently selected file
 * @param {function}  onChange   receives a File or null
 * @param {string}    existingUrl  already-saved photo, when editing
 */
export default function FileDropZone({
  label = 'Invoice photo',
  file,
  onChange,
  existingUrl,
  error,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  // Object URL for previewing the not-yet-uploaded file.
  const preview = file ? URL.createObjectURL(file) : existingUrl;

  function pick(selected) {
    if (!selected) return;
    onChange(selected);
  }

  return (
    <div className={styles.wrapper}>
      <span className={styles.label}>{label}</span>

      <div
        className={`${styles.zone} ${dragging ? styles.dragging : ''} ${
          error ? styles.zoneError : ''
        }`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files?.[0]);
        }}
        role="button"
        tabIndex={0}
        aria-label="Choose an invoice photo"
      >
        {preview ? (
          <img className={styles.thumb} src={preview} alt="Invoice preview" />
        ) : (
          <Upload size={22} className={styles.icon} aria-hidden="true" />
        )}

        {file ? (
          <>
            <span className={styles.fileName}>{file.name}</span>
            <span className={styles.meta}>{humanSize(file.size)} · attached</span>
            <span className={styles.hint}>
              Drag &amp; drop to replace, or click to browse
            </span>
          </>
        ) : existingUrl ? (
          <>
            <span className={styles.fileName}>Current invoice</span>
            <span className={styles.hint}>
              Drag &amp; drop to replace, or click to browse
            </span>
          </>
        ) : (
          <>
            <span className={styles.fileName}>Add an invoice photo</span>
            <span className={styles.hint}>
              Drag &amp; drop here, or click to browse · JPG/PNG, max 8 MB
            </span>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          className={styles.input}
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>

      {file && (
        <button
          type="button"
          className={styles.remove}
          onClick={() => {
            onChange(null);
            if (inputRef.current) inputRef.current.value = '';
          }}
        >
          <X size={14} aria-hidden="true" />
          Remove attachment
        </button>
      )}

      {error && <span className={styles.errorText}>{error}</span>}
    </div>
  );
}
