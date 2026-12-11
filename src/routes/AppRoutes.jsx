import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import Dashboard from '../pages/Dashboard';
import Courses from '../pages/Courses';
import Exams from '../pages/Exams';
import Assignments from '../pages/Assignments';
import Attendance from '../pages/Attendance';
import Results from '../pages/Results';
import Analytics from '../pages/Analytics';
import Messages from '../pages/Messages';
import Settings from '../pages/Settings';
import Profile from '../pages/Profile';
import Certificates from '../pages/Certificates';
import PlacementReadiness from '../pages/PlacementReadiness';
import CrtTraining from '../pages/CrtTraining';
import CertificateVerification from '../pages/CertificateVerification';
import SuperAdminControl from '../pages/SuperAdminControl';
import Login from '../pages/Login';

export default function AppRoutes({ mode, onToggleMode, accent, onAccentChange, onLogout }) {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<DashboardLayout onLogout={onLogout}><Dashboard /></DashboardLayout>} />
      <Route path="/dashboard" element={<DashboardLayout onLogout={onLogout}><Dashboard /></DashboardLayout>} />
      <Route path="/courses" element={<DashboardLayout onLogout={onLogout}><Courses /></DashboardLayout>} />
      <Route path="/courses/:id" element={<DashboardLayout onLogout={onLogout}><Courses /></DashboardLayout>} />
      <Route path="/exams" element={<DashboardLayout onLogout={onLogout}><Exams /></DashboardLayout>} />
      <Route path="/exams/:id" element={<DashboardLayout onLogout={onLogout}><Exams /></DashboardLayout>} />
      <Route path="/assignments" element={<DashboardLayout onLogout={onLogout}><Assignments /></DashboardLayout>} />
      <Route path="/attendance" element={<DashboardLayout onLogout={onLogout}><Attendance /></DashboardLayout>} />
      <Route path="/results" element={<DashboardLayout onLogout={onLogout}><Results /></DashboardLayout>} />
      <Route path="/analytics" element={<DashboardLayout onLogout={onLogout}><Analytics /></DashboardLayout>} />
      <Route path="/messages" element={<DashboardLayout onLogout={onLogout}><Messages /></DashboardLayout>} />
      <Route path="/notifications" element={<DashboardLayout onLogout={onLogout}><Messages /></DashboardLayout>} />
      <Route path="/certificates" element={<DashboardLayout onLogout={onLogout}><Certificates /></DashboardLayout>} />
      <Route path="/readiness" element={<DashboardLayout onLogout={onLogout}><PlacementReadiness /></DashboardLayout>} />
      <Route path="/crt" element={<DashboardLayout onLogout={onLogout}><CrtTraining /></DashboardLayout>} />
      <Route path="/verify" element={<DashboardLayout onLogout={onLogout}><CertificateVerification /></DashboardLayout>} />
      <Route path="/admin-control" element={<DashboardLayout onLogout={onLogout}><SuperAdminControl /></DashboardLayout>} />
      <Route path="/settings" element={<DashboardLayout onLogout={onLogout}><Settings mode={mode} onToggleMode={onToggleMode} accent={accent} onAccentChange={onAccentChange} /></DashboardLayout>} />
      <Route path="/profile" element={<DashboardLayout onLogout={onLogout}><Profile /></DashboardLayout>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
