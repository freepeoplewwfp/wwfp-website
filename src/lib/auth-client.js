// Small client-side helper for the WWFP account API.
// Zero dependencies; imported by the auth pages.
export const API = 'https://api.wwfp.global';
const TOKEN_KEY = 'wwfp_token';

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}
export function setToken(t) {
  try { localStorage.setItem(TOKEN_KEY, t); } catch {}
}
export function clearToken() {
  try { localStorage.removeItem(TOKEN_KEY); } catch {}
}

export async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const r = await fetch(API + path, { ...opts, headers, credentials: 'same-origin' });
  let d;
  try { d = await r.json(); } catch { d = {}; }
  if (!r.ok && !d.ok) d.error = d.error || 'server';
  return d;
}

// Map API error codes to translated text (t = t.account).
export function errText(t, d) {
  const code = d && d.error;
  const map = {
    bad_credentials: t.errBadCredentials,
    email_not_verified: t.errNotVerified,
    email_exists: t.errEmailExists,
    invalid_email: t.errInvalidEmail,
    password_short: t.errPasswordShort,
    missing_name: t.errMissingName,
    server: t.errServer,
    invalid_json: t.errServer,
  };
  return map[code] || t.errServer;
}

export function postJson(path, body) {
  return api(path, { method: 'POST', body: JSON.stringify(body) });
}
