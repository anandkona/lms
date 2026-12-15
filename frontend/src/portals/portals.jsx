/* Menus and routes for the five portals. Each item maps to a module page.
   `cap` hides an item when the role has no access to that capability in the RBAC matrix. */
import React from 'react';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ApartmentIcon from '@mui/icons-material/Apartment';
import AddBusinessIcon from '@mui/icons-material/AddBusiness';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import TuneIcon from '@mui/icons-material/Tune';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SettingsIcon from '@mui/icons-material/Settings';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import InsightsIcon from '@mui/icons-material/Insights';
import GroupsIcon from '@mui/icons-material/Groups';
import SchoolIcon from '@mui/icons-material/School';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import QuizIcon from '@mui/icons-material/Quiz';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import AssignmentIcon from '@mui/icons-material/Assignment';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import VerifiedIcon from '@mui/icons-material/Verified';
import AssessmentIcon from '@mui/icons-material/Assessment';
import CampaignIcon from '@mui/icons-material/Campaign';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import InterviewPrep from '../modules/outcomes/InterviewPrep';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';

import SuperDashboard from '../modules/superadmin/SuperDashboard';
import Colleges from '../modules/superadmin/Colleges';
import Onboarding from '../modules/superadmin/Onboarding';
import { Plans, Quotas, Subscriptions } from '../modules/superadmin/Subscriptions';
import { AuditLogs, PlatformSettings, RbacMatrix } from '../modules/superadmin/Platform';
import AdminDashboard from '../modules/college/AdminDashboard';
import FacultyDashboard from '../modules/college/FacultyDashboard';
import People from '../modules/college/People';
import Academics from '../modules/college/Academics';
import Institution from '../modules/college/Institution';
import { Announcements, Notifications } from '../modules/college/Communication';
import Courses from '../modules/learning/Courses';
import CourseDetail from '../modules/learning/CourseDetail';
import { CrtTracks, CrtTraining } from '../modules/learning/Crt';
import Schedule from '../modules/schedule/Schedule';
import { AttendanceStaff, AttendanceStudent } from '../modules/schedule/Attendance';
import QuestionBank from '../modules/assess/QuestionBank';
import Assessments, { AssessmentBuilder } from '../modules/assess/Assessments';
import { ExamCenter, ExamRunner } from '../modules/assess/Exams';
import { Evaluation, StudentResults } from '../modules/assess/Evaluation';
import { AssignmentsStaff, AssignmentsStudent } from '../modules/assess/Assignments';
import { ReadinessStaff, ReadinessStudent } from '../modules/outcomes/Readiness';
import { CertificatesStaff, MyCertificates, VerifyCertificate } from '../modules/outcomes/Certificates';
import { AiAssistant, Reports } from '../modules/outcomes/Reports';
import Support from '../modules/superadmin/Support';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';

import StudentDashboard from '../modules/college/StudentDashboard';
import Analytics from '../pages/Analytics';
import MyProfile from '../modules/college/MyProfile';

const i = (C) => <C fontSize="small" />;

/* pages shared by several portals */
const common = (base) => [
  { label: 'Notifications', path: 'notifications', icon: i(NotificationsNoneIcon), page: () => <Notifications />, hidden: true },
  ...(base === '' ? [] : [{ label: 'My Profile', path: 'profile', icon: i(PersonOutlineIcon), page: () => <MyProfile />, hidden: true }]),
  { label: 'Verify certificate', path: 'verify', icon: i(VerifiedIcon), page: () => <VerifyCertificate />, children: ['verify/:number'], hidden: true },
];

export const PORTALS = {
  super_admin: {
    base: '/super', title: 'Agnes CRT Training & LMS Platform', subtitle: 'Super Admin',
    items: [
      { label: 'Dashboard', path: '', icon: i(DashboardIcon), page: () => <SuperDashboard /> },
      { label: 'College Management', path: 'colleges', icon: i(ApartmentIcon), page: () => <Colleges /> },
      { label: 'Onboarding', path: 'onboarding', icon: i(AddBusinessIcon), page: () => <Onboarding /> },
      { label: 'Subscriptions', path: 'subscriptions', icon: i(CardMembershipIcon), page: () => <Subscriptions /> },
      { label: 'Licence Quotas', path: 'quotas', icon: i(TuneIcon), page: () => <Quotas /> },
      { label: 'Plans & Pricing', path: 'plans', icon: i(CardMembershipIcon), page: () => <Plans /> },
      { label: 'Global Analytics', path: 'analytics', icon: i(InsightsIcon), page: () => <Reports /> },
      { label: 'Roles & Permissions', path: 'rbac', icon: i(AdminPanelSettingsIcon), page: () => <RbacMatrix /> },
      { label: 'Audit Logs', path: 'audit', icon: i(ReceiptLongIcon), page: () => <AuditLogs /> },
      { label: 'Support & Announcements', path: 'support', icon: i(SupportAgentIcon), page: () => <Support /> },
      { label: 'Platform Settings', path: 'settings', icon: i(SettingsIcon), page: () => <PlatformSettings /> },
      ...common('/super'),
    ],
  },
  college_admin: {
    base: '/admin', title: 'Agnes CRT & LMS', subtitle: 'College Admin',
    items: [
      { label: 'Dashboard', path: '', icon: i(DashboardIcon), page: () => <AdminDashboard /> },
      { label: 'Students', group: 'People', path: 'students', icon: i(GroupsIcon), page: () => <People type="student" /> },
      { label: 'Faculty', group: 'People', path: 'faculty', icon: i(SchoolIcon), page: () => <People type="faculty" /> },
      { label: 'Academic Structure', group: 'People', path: 'academics', icon: i(AccountTreeIcon), page: () => <Academics /> },
      { label: 'Courses', group: 'Learning', path: 'courses', icon: i(MenuBookIcon), page: () => <Courses />, children: ['courses/:id'] },
      { label: 'CRT Tracks', group: 'Learning', path: 'crt', icon: i(RocketLaunchIcon), page: () => <CrtTracks /> },
      { label: 'Schedule', group: 'Learning', path: 'schedule', icon: i(CalendarMonthIcon), page: () => <Schedule /> },
      { label: 'Attendance', group: 'Learning', path: 'attendance', icon: i(EventAvailableIcon), page: () => <AttendanceStaff /> },
      { label: 'Question Bank', group: 'Assessments', path: 'questions', icon: i(LibraryBooksIcon), page: () => <QuestionBank /> },
      { label: 'Assessments', group: 'Assessments', path: 'assessments', icon: i(QuizIcon), page: () => <Assessments />, children: ['assessments/new', 'assessments/:id/edit'], childPage: () => <AssessmentBuilder /> },
      { label: 'Evaluation & Results', group: 'Assessments', path: 'evaluation', icon: i(FactCheckIcon), page: () => <Evaluation /> },
      { label: 'Assignments', group: 'Assessments', path: 'assignments', icon: i(AssignmentIcon), page: () => <AssignmentsStaff /> },
      { label: 'Placement Readiness', group: 'Outcomes', path: 'readiness', icon: i(TrackChangesIcon), page: () => <ReadinessStaff /> },
      { label: 'Certificates', group: 'Outcomes', path: 'certificates', icon: i(WorkspacePremiumIcon), page: () => <CertificatesStaff /> },
      { label: 'Reports', group: 'Outcomes', path: 'reports', icon: i(AssessmentIcon), page: () => <Reports /> },
      { label: 'AI Tools', group: 'Outcomes', path: 'ai', icon: i(AutoAwesomeIcon), page: () => <AiAssistant /> },
      { label: 'Announcements', group: 'Administration', path: 'announcements', icon: i(CampaignIcon), page: () => <Announcements /> },
      { label: 'Institution & Settings', group: 'Administration', path: 'settings', icon: i(SettingsIcon), page: () => <Institution /> },
      { label: 'Audit Logs', group: 'Administration', path: 'audit', icon: i(ReceiptLongIcon), page: () => <AuditLogs /> },
      { label: 'Help & Support', group: 'Administration', path: 'support', icon: i(SupportAgentIcon), page: () => <Support /> },
      ...common('/admin'),
    ],
  },
  hod: {
    base: '/hod', title: 'Agnes CRT & LMS', subtitle: 'HOD / Training Coordinator',
    items: [
      { label: 'Dashboard', path: '', icon: i(DashboardIcon), page: (ctx) => <AdminDashboard department={ctx.user.department} /> },
      { label: 'Students', path: 'students', icon: i(GroupsIcon), page: () => <People type="student" /> },
      { label: 'Faculty', path: 'faculty', icon: i(SchoolIcon), page: () => <People type="faculty" /> },
      { label: 'Academic Structure', path: 'academics', icon: i(AccountTreeIcon), page: () => <Academics /> },
      { label: 'Courses & Training', path: 'courses', icon: i(MenuBookIcon), page: () => <Courses />, children: ['courses/:id'] },
      { label: 'Schedule', path: 'schedule', icon: i(CalendarMonthIcon), page: () => <Schedule /> },
      { label: 'Attendance', path: 'attendance', icon: i(EventAvailableIcon), page: () => <AttendanceStaff /> },
      { label: 'Question Bank', path: 'questions', icon: i(LibraryBooksIcon), page: () => <QuestionBank /> },
      { label: 'Results', path: 'evaluation', icon: i(FactCheckIcon), page: () => <Evaluation /> },
      { label: 'Placement Readiness', path: 'readiness', icon: i(TrackChangesIcon), page: () => <ReadinessStaff /> },
      { label: 'Certificates', path: 'certificates', icon: i(WorkspacePremiumIcon), page: () => <CertificatesStaff /> },
      { label: 'Department Reports', path: 'reports', icon: i(AssessmentIcon), page: () => <Reports /> },
      ...common('/hod'),
    ],
  },
  faculty: {
    base: '/faculty', title: 'Agnes CRT & LMS', subtitle: 'Faculty Portal',
    items: [
      { label: 'Dashboard', path: '', icon: i(DashboardIcon), page: () => <FacultyDashboard /> },
      { label: 'My Courses', path: 'courses', icon: i(MenuBookIcon), page: () => <Courses />, children: ['courses/:id'] },
      { label: 'Sessions', path: 'schedule', icon: i(CalendarMonthIcon), page: () => <Schedule /> },
      { label: 'Attendance', path: 'attendance', icon: i(EventAvailableIcon), page: () => <AttendanceStaff /> },
      { label: 'Question Bank', path: 'questions', icon: i(LibraryBooksIcon), page: () => <QuestionBank /> },
      { label: 'Assessments', path: 'assessments', icon: i(QuizIcon), page: () => <Assessments />, children: ['assessments/new', 'assessments/:id/edit'], childPage: () => <AssessmentBuilder /> },
      { label: 'Evaluation', path: 'evaluation', icon: i(FactCheckIcon), page: () => <Evaluation /> },
      { label: 'Assignments', path: 'assignments', icon: i(AssignmentIcon), page: () => <AssignmentsStaff /> },
      { label: 'Certificates', path: 'certificates', icon: i(WorkspacePremiumIcon), page: () => <CertificatesStaff /> },
      { label: 'Batch Messages', path: 'messages', icon: i(CampaignIcon), page: () => <Announcements batchOnly /> },
      { label: 'Reports', path: 'reports', icon: i(AssessmentIcon), page: () => <Reports /> },
      { label: 'AI Assistant', path: 'ai', icon: i(AutoAwesomeIcon), page: () => <AiAssistant /> },
      ...common('/faculty'),
    ],
  },
  student: {
    base: '', title: 'Agnes CRT & LMS', subtitle: 'Learn • Practice • Excel',
    items: [
      { label: 'Dashboard', path: 'dashboard', icon: i(DashboardIcon), page: () => <StudentDashboard /> },
      { label: 'Courses', path: 'courses', icon: i(MenuBookIcon), page: () => <Courses />, children: ['courses/:id'] },
      { label: 'CRT Training', path: 'crt', icon: i(RocketLaunchIcon), page: () => <CrtTraining /> },
      { label: 'Timetable', path: 'timetable', icon: i(CalendarMonthIcon), page: () => <Schedule /> },
      { label: 'Exams', path: 'exams', icon: i(QuizIcon), page: () => <ExamCenter />, children: ['exams/:id/take'], childPage: () => <ExamRunner /> },
      { label: 'Assignments', path: 'assignments', icon: i(AssignmentIcon), page: () => <AssignmentsStudent /> },
      { label: 'Attendance', path: 'attendance', icon: i(EventAvailableIcon), page: () => <AttendanceStudent /> },
      { label: 'Results', path: 'results', icon: i(EmojiEventsIcon), page: () => <StudentResults /> },
      { label: 'Performance Analytics', path: 'analytics', icon: i(InsightsIcon), page: () => <Analytics /> },
      { label: 'Placement Readiness', path: 'readiness', icon: i(TrackChangesIcon), page: () => <ReadinessStudent /> },
      { label: 'Certificates', path: 'certificates', icon: i(WorkspacePremiumIcon), page: () => <MyCertificates /> },
      { label: 'AI Interview Prep', path: 'interview', icon: i(RecordVoiceOverIcon), page: () => <InterviewPrep /> },
      { label: 'AI Assistant', path: 'ai', icon: i(AutoAwesomeIcon), page: () => <AiAssistant /> },
      /* Profile and settings open from the account menu in the top bar, not the side menu */
      { label: 'My Profile', path: 'profile', icon: i(PersonOutlineIcon), page: () => <MyProfile />, hidden: true },
      { label: 'Settings', path: 'settings', icon: i(SettingsIcon), page: () => <MyProfile initialTab="settings" />, hidden: true },
      ...common(''),
    ],
  },
};

export const fullPath = (portal, item) => `${portal.base}/${item.path}`.replace(/\/+$/, '') || '/';

/* menu entries that depend on a college feature switched on by the Super Admin */
export const FEATURE_OF_PATH = { courses: 'lms', crt: 'crt', assessments: 'assessments', exams: 'assessments', evaluation: 'assessments', questions: 'assessments', results: 'assessments', certificates: 'certificates', readiness: 'readiness', reports: 'reports', analytics: 'reports', ai: 'ai', interview: 'ai' };
