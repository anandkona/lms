import React, { useMemo } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { Box, Button } from '@mui/material';
import DashboardLayout from '../components/layout/DashboardLayout';
import Login from '../pages/Login';
import { ROLE_HOME, useAuth } from '../auth/AuthContext';
import { FEATURE_OF_PATH, PORTALS, fullPath } from '../portals/portals';
import { db } from '../demo/db';
import { collegeFeatures } from '../demo/lms';
import { VerifyCertificate } from '../modules/outcomes/Certificates';
import { snack } from '../ui/snackbar';
import CourseDetail from '../modules/learning/CourseDetail';
import ErrorBoundary from '../ui/ErrorBoundary';

/* One router for all five portals. A signed-in user only gets the routes of their own role;
   anything else redirects to their home page. Certificate verification is public. */
export default function AppRoutes({ mode, onToggleMode }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const onLogout = async () => {
    const r = await Swal.fire({
      title: 'Log out?', text: 'You will need to sign in again to continue.', icon: 'info',
      iconHtml: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
      showCancelButton: true, confirmButtonText: 'Log out', confirmButtonColor: '#6C47FF', reverseButtons: true,
    });
    if (!r.isConfirmed) return;
    await auth.logout();
    navigate('/login', { replace: true });
    snack({ type: 'success', title: 'Logged out', message: 'See you again soon.' });
  };

  /* Portal menu for this user, rebuilt only when the role or the college's features change */
  const featKey = auth.user?.college_id ? JSON.stringify(collegeFeatures(db().colleges.find((c) => c.id === auth.user.college_id))) : '';
  const portal = useMemo(() => {
    if (!auth.role) return null;
    const base = PORTALS[auth.role];
    const feats = featKey ? JSON.parse(featKey) : null;
    return feats ? { ...base, items: base.items.filter((it) => !FEATURE_OF_PATH[it.path] || feats[FEATURE_OF_PATH[it.path]] !== false) } : base;
  }, [auth.role, featKey]);

  const publicVerify = (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1300, mx: 'auto' }}>
      <Button onClick={() => navigate('/login')} sx={{ mb: 1 }}>← Sign in</Button>
      <VerifyCertificate />
    </Box>
  );

  /* Chrome-less verification page, loaded inside the iframe viewer (signed in or not). */
  if (location.pathname.startsWith('/embed/verify')) {
    return (
      <Routes>
        <Route path="/embed/verify/:number" element={<Box sx={{ p: { xs: 2, md: 3 } }}><VerifyCertificate /></Box>} />
        <Route path="*" element={<Box sx={{ p: 3 }}><VerifyCertificate /></Box>} />
      </Routes>
    );
  }

  if (!auth.user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/c/:code" element={<Login />} />
        <Route path="/verify" element={publicVerify} />
        <Route path="/verify/:number" element={publicVerify} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const ctx = { ...auth, mode, onToggleMode };
  const home = ROLE_HOME[auth.role];

  return (
    <Routes>
      {/* One layout for every page: the side menu and top bar stay mounted, only the page changes */}
      <Route element={<DashboardLayout portal={portal} onLogout={onLogout}><ErrorBoundary resetKey={location.pathname} onHome={() => navigate(ROLE_HOME[auth.role] || '/')}><Outlet /></ErrorBoundary></DashboardLayout>}>
        {portal.items.flatMap((item) => [
          <Route key={fullPath(portal, item)} path={fullPath(portal, item)} element={item.page(ctx)} />,
          ...(item.children || []).map((c) => {
            const p = `${portal.base}/${c}`;
            const page = c.startsWith('courses/') ? () => <CourseDetail /> : item.childPage || item.page;
            return <Route key={p} path={p} element={page(ctx)} />;
          }),
        ])}
      </Route>
      <Route path="/login" element={<Navigate to={home} replace />} />
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}
