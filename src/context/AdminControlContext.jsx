import React, { createContext, useContext, useState } from 'react';
import { coursesData as initialCourses, examsData as initialExams } from '../data/dashboardData';

const AdminControlContext = createContext(null);

export const ROLES = ['Super Admin', 'Admin', 'Faculty', 'Student'];

const defaultModules = {
  dashboard: true,
  courses: true,
  exams: true,
  assignments: true,
  attendance: true,
  results: true,
  analytics: true,
  messages: true,
  certificates: true,
  readiness: true,
  crt: true,
  verify: true,
  settings: true,
};

export function AdminControlProvider({ children }) {
  const [role, setRole] = useState('Student');
  const [enabledModules, setEnabledModules] = useState(defaultModules);
  const [exams, setExams] = useState(initialExams);
  const [courses, setCourses] = useState(initialCourses);

  const isSuperAdmin = role === 'Super Admin';
  const canManage = role === 'Super Admin' || role === 'Admin' || role === 'Faculty';

  const toggleModule = (key) => {
    setEnabledModules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const addExam = (exam) => {
    setExams((prev) => [{ ...exam, id: Date.now() }, ...prev]);
  };

  const updateExam = (id, updated) => {
    setExams((prev) => prev.map((e) => (String(e.id) === String(id) ? { ...e, ...updated } : e)));
  };

  const deleteExam = (id) => {
    setExams((prev) => prev.filter((e) => String(e.id) !== String(id)));
  };

  const addCourse = (course) => {
    setCourses((prev) => [{ ...course, id: Date.now(), progress: 0, status: 'Ongoing', image: '/images/banner-edu.jpg' }, ...prev]);
  };

  const updateCourse = (id, updated) => {
    setCourses((prev) => prev.map((c) => (String(c.id) === String(id) ? { ...c, ...updated } : c)));
  };

  const deleteCourse = (id) => {
    setCourses((prev) => prev.filter((c) => String(c.id) !== String(id)));
  };

  return (
    <AdminControlContext.Provider
      value={{
        role,
        setRole,
        isSuperAdmin,
        canManage,
        enabledModules,
        toggleModule,
        exams,
        addExam,
        updateExam,
        deleteExam,
        courses,
        addCourse,
        updateCourse,
        deleteCourse,
      }}
    >
      {children}
    </AdminControlContext.Provider>
  );
}

export function useAdminControl() {
  const ctx = useContext(AdminControlContext);
  if (!ctx) throw new Error('useAdminControl must be used inside AdminControlProvider');
  return ctx;
}
