import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { badRequest } from './http.js';

/*
 * Invoice photo uploads.
 *
 * Files land on local disk under server/uploads/ and `Service.invoicePhoto`
 * stores the relative URL ("/uploads/<name>.jpg"), which express.static serves.
 * Swapping to S3/Cloudinary later means changing only this file — the column
 * still just holds a URL.
 *
 * uploads/ is gitignored: it is user data, not source.
 */
/*
 * Where the files live.
 *
 * Overridable because most hosts give a web service an EPHEMERAL filesystem:
 * on Render, anything written beside the code is wiped on every deploy and
 * every restart, so invoice photos would silently vanish while the database
 * still held "/uploads/<name>.jpg" rows pointing at nothing.
 *
 * In production point UPLOAD_DIR at a mounted persistent disk (Render Disks:
 * mount path /var/data, then UPLOAD_DIR=/var/data/uploads). See
 * docs/deployment.md — object storage is the better long-term answer.
 */
const here = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR =
  process.env.UPLOAD_DIR?.trim() || path.resolve(here, '../../uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic']);
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    // Never trust the client filename for the path — derive our own and keep
    // only a sanitised extension.
    const ext = (path.extname(file.originalname) || '.jpg')
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, '');
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

export const uploadInvoice = multer({
  storage,
  limits: { fileSize: MAX_BYTES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      return cb(badRequest(`Unsupported image type: ${file.mimetype}`));
    }
    return cb(null, true);
  },
}).single('invoicePhoto');

/** Best-effort cleanup when a record is deleted or replaced. */
export function removeUpload(urlPath) {
  if (!urlPath || !urlPath.startsWith('/uploads/')) return;
  const name = path.basename(urlPath);
  fs.promises.unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
}

export const toPublicUrl = (filename) => `/uploads/${filename}`;
