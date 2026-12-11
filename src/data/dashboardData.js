export const statsData = [
  { id: 'courses', title: 'Enrolled Courses', value: '6', trend: '↑ +1', color: '#2563EB', bg: '#EFF6FF' },
  { id: 'exams', title: 'Upcoming Exams', value: '3', trend: '↑ +0', color: '#7357E8', bg: '#F3F0FF' },
  { id: 'score', title: 'Average Score', value: '82%', trend: '↑ +2%', color: '#22B573', bg: '#ECFDF5' },
  { id: 'attendance', title: 'Attendance', value: '91%', trend: '↑ +1%', color: '#F5A623', bg: '#FEF3C7' },
];

export const coursesData = [
  { id: 1, title: 'Java Programming', progress: 70, code: '</>', bg: '#1E40AF', image: '/images/java-programming.jpg', instructor: 'Dr. R. Sharma', modules: 12 },
  { id: 2, title: 'Database Systems', progress: 45, code: 'DB', bg: '#1D4ED8', image: '/images/database-systems.jpg', instructor: 'Prof. S. Nair', modules: 10 },
  { id: 3, title: 'Python for Data Science', progress: 80, code: 'Py', bg: '#0F274D', image: '/images/python-data-science.jpg', instructor: 'Dr. A. Verma', modules: 14 },
];

export const examsData = [
  { id: 1, month: 'DEC', day: '12', title: 'Java Programming', time: '10:00 AM – 12:00 PM', duration: '2 Hours', primary: true },
  { id: 2, month: 'DEC', day: '15', title: 'Database Systems', time: '02:00 PM – 04:00 PM', duration: '2 Hours', primary: false },
  { id: 3, month: 'DEC', day: '18', title: 'Python for Data Science', time: '10:00 AM – 12:00 PM', duration: '2 Hours', primary: false },
];

export const performanceData = [
  { month: 'Jul', yourScore: 50, classAvg: 48 },
  { month: 'Aug', yourScore: 60, classAvg: 55 },
  { month: 'Sep', yourScore: 65, classAvg: 60 },
  { month: 'Oct', yourScore: 78, classAvg: 68 },
  { month: 'Nov', yourScore: 74, classAvg: 70 },
  { month: 'Dec', yourScore: 82, classAvg: 73 },
];

export const subjectPerformanceData = [
  { subject: 'Java', percentage: 88, color: '#2563EB' },
  { subject: 'DBMS', percentage: 79, color: '#7357E8' },
  { subject: 'Python', percentage: 92, color: '#22B573' },
  { subject: 'Networks', percentage: 72, color: '#F5A623' },
];

export const scheduleData = [
  { time: '09:00 AM – 10:00 AM', title: 'Web Technologies (Lecture)', color: '#2563EB' },
  { time: '11:00 AM – 12:00 PM', title: 'DBMS (Lab)', color: '#7357E8' },
  { time: '02:00 PM – 03:00 PM', title: 'Library Study', color: '#22B573' },
];

export const notificationsData = [
  { id: 1, text: 'New assignment posted: Web Technologies', time: '2 hours ago', color: '#2563EB' },
  { id: 2, text: 'Exam schedule updated for Database Systems', time: '1 day ago', color: '#7357E8' },
  { id: 3, text: 'Results declared for Python for Data Science', time: '2 days ago', color: '#22B573' },
];

export const recentResultsData = [
  { subject: 'Java Programming', exam: 'Mid Term Exam', score: '88 / 100', grade: 'A+' },
  { subject: 'Database Systems', exam: 'Unit Test - II', score: '76 / 100', grade: 'A' },
  { subject: 'Python for Data Science', exam: 'Unit Test - I', score: '92 / 100', grade: 'A+' },
];

export const assignmentsData = [
  { id: 1, title: 'REST API Design', course: 'Web Technologies', due: 'Dec 14, 2026', status: 'Pending' },
  { id: 2, title: 'Normalization & BCNF', course: 'Database Systems', due: 'Dec 16, 2026', status: 'Submitted' },
  { id: 3, title: 'Pandas Data Cleaning', course: 'Python for Data Science', due: 'Dec 20, 2026', status: 'Pending' },
];

export const attendanceData = [
  { course: 'Java Programming', attended: 28, total: 30, pct: 93 },
  { course: 'Database Systems', attended: 26, total: 30, pct: 87 },
  { course: 'Python for Data Science', attended: 29, total: 30, pct: 97 },
  { course: 'Computer Networks', attended: 26, total: 30, pct: 87 },
];
