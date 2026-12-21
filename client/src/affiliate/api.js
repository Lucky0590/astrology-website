// Affiliate API client. Keeps the sign-in token in localStorage and reports
// expired sessions so pages can send the affiliate back to sign in.
const KEY = 'aff-token';
export const getToken = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
export const setToken = (t) => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch (e) { /* private mode */ } };

export class ApiError extends Error {
  constructor(message, status, fields) { super(message); this.status = status; this.fields = fields || {}; }
}

export async function affApi(path, { method = 'GET', body, admin } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  const t = getToken();
  if (t) headers.authorization = 'Bearer ' + t;
  if (admin) headers['x-admin-key'] = admin;
  let r;
  try {
    r = await fetch('/api/affiliate' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch (e) {
    throw new ApiError('You seem to be offline. Check your connection and try again.', 0);
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && !admin && !path.startsWith('/auth')) setToken(null);
    throw new ApiError(data.error || 'Something went wrong. Please try again.', r.status, data.fields);
  }
  return data;
}

// Seeker side: remember an affiliate link click for the cookie window (J7).
const REF = 'aff-ref';
export function rememberRef(code, days) {
  try { localStorage.setItem(REF, JSON.stringify({ code, at: new Date().toISOString(), until: Date.now() + days * 864e5 })); } catch (e) { /* ignore */ }
}
export function takeRef() {
  try {
    const v = JSON.parse(localStorage.getItem(REF) || 'null');
    if (!v || v.until < Date.now()) { localStorage.removeItem(REF); return null; }
    return v;
  } catch (e) { return null; }
}
export function clearRef() { try { localStorage.removeItem(REF); } catch (e) { /* ignore */ } }
