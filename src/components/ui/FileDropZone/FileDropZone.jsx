import { Upload } from 'lucide-react';
import styles from './FileDropZone.module.css';

/**
 * Invoice uploader. Presentational only in this pass — no upload handling,
 * matching the "mock data, no API" constraint.
 *
 * @param {string} fileName   e.g. "resit_ahseng_0514.jpg"
 * @param {string} fileSize   e.g. "1.2 MB"
 * @param {string} preview    image src, maps to Service.invoicePhoto
 */
export default function FileDropZone({
  label = 'Invoice photo',
  fileName,
  fileSize,
  preview,
}) {
  const hasFile = Boolean(fileName);

  return (
    <div className={styles.wrapper}>
      <span className={styles.label}>{label}</span>
      <div className={styles.zone}>
        {preview ? (
          <img className={styles.thumb} src={preview} alt="Invoice preview" />
        ) : (
          <Upload size={22} className={styles.icon} aria-hidden="true" />
        )}

        {hasFile ? (
          <>
            <span className={styles.fileName}>{fileName}</span>
            <span className={styles.meta}>
              {fileSize} · attached
            </span>
            <span className={styles.hint}>
              Drag &amp; drop to replace, or browse files
            </span>
          </>
        ) : (
          <>
            <span className={styles.fileName}>Add an invoice photo</span>
            <span className={styles.hint}>
              Drag &amp; drop here, or browse files
            </span>
          </>
        )}
      </div>
    </div>
  );
}
