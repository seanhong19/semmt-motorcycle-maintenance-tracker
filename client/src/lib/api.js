/*
 * Thin fetch wrapper around the SEMMT API.
 *
 * Base URL comes from VITE_API_URL (client/.env). Vite only exposes VITE_*
 * prefixed variables to client code.
 */
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

const TOKEN_KEY = 'semmt.token';

/*
 * A 401 can arrive from any request at any time (expired token). Rather than
 * every caller handling it, the wrapper clears the token and emits an event
 * that AuthContext listens for, so the app logs out from one place.
 */
export const UNAUTHORIZED_EVENT = 'semmt:unauthorized';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

/** Error carrying the HTTP status so callers can branch on 409 vs 400 etc. */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, isFormData = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  // Let the browser set Content-Type (incl. the multipart boundary) for FormData.
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    // fetch only rejects on network failure — the server being down looks like
    // this, and deserves a clearer message than "Failed to fetch".
    throw new ApiError(0, 'Cannot reach the server. Is it running on port 3000?');
  }

  if (response.status === 401) {
    clearToken();
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
  }

  if (response.status === 204) return null;

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { error: text };
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, payload?.error ?? `Request failed (${response.status})`);
  }
  return payload;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  postForm: (path, formData) =>
    request(path, { method: 'POST', body: formData, isFormData: true }),
  patchForm: (path, formData) =>
    request(path, { method: 'PATCH', body: formData, isFormData: true }),
};

/**
 * Uploaded invoice photos are served from the server root ("/uploads/..."),
 * not from the /api base, so build their absolute URL separately.
 */
export function uploadUrl(path) {
  if (!path) return null;
  if (/^https?:|^data:/.test(path)) return path;
  return `${BASE_URL.replace(/\/api\/?$/, '')}${path}`;
}

export default api;
