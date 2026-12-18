import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

let csrfToken = '';
export const getCsrf = () => csrfToken;
/* sign-in starts a new session with a new token (returned by POST /auth/login) */
export function setCsrf(token) { csrfToken = token || ''; }

export async function initCsrf() {
  try {
    const { data } = await api.get('/auth/csrf');
    csrfToken = data?.csrf_token || '';
  } catch {
    csrfToken = '';
  }
}

/* every state-changing request carries the session's CSRF token (fetched first if this screen has none yet) */
api.interceptors.request.use(async (config) => {
  if (config.method && config.method.toLowerCase() !== 'get') {
    if (!csrfToken && !String(config.url).includes('/auth/csrf')) await initCsrf();
    if (csrfToken) config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});

/* Recovery instead of an error on screen:
   419 (token no longer matches, e.g. after signing in on another tab) → fetch a fresh token and retry once.
   401 (the session really ended) → tell the app, which signs out and asks the user to sign in again. */
export const SESSION_EXPIRED = 'agnes:session-expired';
/* the server answers a stale or missing CSRF token with 403 and { csrf: true } (older servers: 419) */
export const isCsrfFailure = (status, body) => status === 419 || (status === 403 && Boolean(body?.csrf || /csrf/i.test(String(body?.error || ''))));
api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error;
  if (isCsrfFailure(response?.status, response?.data) && config && !config._csrfRetried) {
    config._csrfRetried = true;
    await initCsrf();
    config.headers['X-CSRF-Token'] = csrfToken;
    return api(config);
  }
  if (response?.status === 401 && config && !/\/auth\/(me|login|csrf)/.test(String(config.url))) {
    window.dispatchEvent(new Event(SESSION_EXPIRED));
  }
  return Promise.reject(error);
});

/* the same recovery for plain fetch() calls (AI streaming, the last save when a tab closes) */
export async function csrfFetch(url, init = {}) {
  if (!csrfToken) await initCsrf();
  const go = () => fetch(url, { credentials: 'include', ...init, headers: { ...(init.headers || {}), 'X-CSRF-Token': csrfToken } });
  let res = await go();
  if (res.status === 419 || (res.status === 403 && isCsrfFailure(403, await res.clone().json().catch(() => null)))) { await initCsrf(); res = await go(); }
  if (res.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED));
  return res;
}

export default api;
