import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { LIVE, audit, clearRemote, db, flushSync, loadRemote, onSyncError, persist, setActor } from '../demo/db';
import { recordLogin, subscriptionState } from '../demo/lms';
import api, { SESSION_EXPIRED, initCsrf, setCsrf } from '../services/api';
import { snack } from '../ui/snackbar';

/* Sign-in state for every portal.
   Live mode: the PHP API checks the password (bcrypt) and keeps the session in an HttpOnly cookie;
   the page then loads the user's data from /api/data/bootstrap. Demo mode: the browser database.
   Rules from the documentation: inactive users cannot sign in, and a suspended or expired
   college locks access for its users without deleting any data. */

const SESSION_KEY = 'agnes-crt-session';
const AuthContext = createContext(null);

export const ROLE_LABELS = { super_admin: 'Super Admin', college_admin: 'College Admin', hod: 'HOD / Training Coordinator', faculty: 'Faculty / Trainer', student: 'Student' };
export const ROLE_HOME = { super_admin: '/super', college_admin: '/admin', hod: '/hod', faculty: '/faculty', student: '/dashboard' };

function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY));
    const u = s && db().users.find((x) => x.id === s.user_id && !x.deleted_at && x.status === 'active');
    if (u) { setActor(u); return u; }
  } catch { /* fall through */ }
  return null;
}

const apiError = (e, fallback) => e?.response?.data?.error || (e?.response ? fallback : 'Cannot reach the server. Check that the API is running.');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(LIVE ? null : restore);
  const [ready, setReady] = useState(!LIVE);

  /* live: the server ended the session (idle too long, or signed out elsewhere) → sign out here too, once */
  useEffect(() => {
    if (!LIVE) return undefined;
    const onExpired = () => {
      setUser((u) => {
        if (!u) return u;
        setActor(null); clearRemote();
        snack({ type: 'warning', title: 'Session expired', message: 'You were signed out. Please sign in again.' });
        return null;
      });
    };
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, []);

  /* live: reopen the session from the cookie when the page loads */
  useEffect(() => {
    if (!LIVE) return undefined;
    onSyncError((msg) => snack({ type: 'error', title: 'Not saved', message: msg }));
    let alive = true;
    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        await initCsrf();
        await loadRemote();
        const u = db().users.find((x) => x.id === data.user.id);
        if (alive && u) { setActor(u); setUser(u); }
      } catch { /* not signed in, or the college is locked: show the sign-in page */ }
      if (alive) setReady(true);
    })();
    return () => { alive = false; };
  }, []);

  const login = useCallback(async (email, password) => {
    if (!password || password.length < 6) throw new Error('Enter your password (at least 6 characters)');
    if (LIVE) {
      let me;
      try {
        await initCsrf();
        const { data } = await api.post('/auth/login', { email: String(email).trim(), password });
        setCsrf(data.csrf_token);
        me = data.user;
      } catch (e) { throw new Error(apiError(e, 'Email or password is incorrect')); }
      try { await loadRemote(); } catch (e) {
        await api.post('/auth/logout').catch(() => {});
        throw new Error(apiError(e, 'Could not load your data'));
      }
      const u = db().users.find((x) => x.id === me.id);
      if (!u) throw new Error('Your account was not found');
      setActor(u);
      recordLogin(u);
      setUser(u);
      return u;
    }
    const u = db().users.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase() && !x.deleted_at);
    if (!u) throw new Error('Email or password is incorrect');
    if (u.status !== 'active') throw new Error('This account is not active. Contact your college admin.');
    if (u.college_id != null) {
      const c = db().colleges.find((x) => x.id === u.college_id);
      const st = c && subscriptionState(c);
      if (!c || ['suspended', 'expired', 'archived'].includes(st)) throw new Error('Access to this college is locked (subscription suspended or expired). Your data is safe.');
    }
    setActor(u);
    audit('auth.login', `users#${u.id}`);
    const sess = recordLogin(u);
    localStorage.setItem('agnes-crt-login-session', String(sess.id));
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user_id: u.id }));
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    if (LIVE) {
      await flushSync();
      await api.post('/auth/logout').catch(() => {});
      setActor(null); clearRemote(); setUser(null);
      return;
    }
    if (user) { audit('auth.logout', `users#${user.id}`); persist(); }
    setActor(null);
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, [user]);

  const updateUser = useCallback((patch) => {
    const u = db().users.find((x) => x.id === user?.id);
    if (!u) return;
    Object.assign(u, patch); audit('profile.update', `users#${u.id}`); persist();
    setUser({ ...u });
  }, [user]);

  const value = useMemo(() => ({ user, role: user?.user_type || null, demo: !LIVE, login, logout, updateUser }), [user, login, logout, updateUser]);
  if (!ready) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <Box textAlign="center"><CircularProgress size={32} /><Typography variant="body2" color="text.secondary" mt={1.5}>Loading your data…</Typography></Box>
      </Box>
    );
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
