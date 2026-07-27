/*
 * Client-side image downscaling for the profile picture.
 *
 * `User.profilePicture` is a plain `String?` column, and registration happens
 * before the user has a token — so there is no authenticated upload endpoint to
 * post to at that point. Storing a small data URI keeps it to one round trip.
 *
 * A raw phone photo would be several MB of base64 in every row and in every
 * /auth/me response, so the file is drawn to a square canvas at 256px and
 * re-encoded as JPEG (~15-25 KB) before it ever leaves the browser.
 *
 * If profile pictures ever need to be full-resolution, move them to the same
 * multer/uploads path the invoice photos use and store a URL instead.
 */
const MAX_EDGE = 256;
const QUALITY = 0.82;

export function fileToResizedDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('That file is not an image'));
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        // Centre-crop to a square first so the circular avatar never distorts.
        const edge = Math.min(img.width, img.height);
        const sx = (img.width - edge) / 2;
        const sy = (img.height - edge) / 2;

        const canvas = document.createElement('canvas');
        canvas.width = MAX_EDGE;
        canvas.height = MAX_EDGE;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, edge, edge, 0, 0, MAX_EDGE, MAX_EDGE);

        resolve(canvas.toDataURL('image/jpeg', QUALITY));
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image'));
    };

    img.src = url;
  });
}

export default fileToResizedDataUrl;
