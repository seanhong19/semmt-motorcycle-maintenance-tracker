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
const here = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(here, '../../uploads');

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
