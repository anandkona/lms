/* Demo database for the Agnes CRT & LMS frontend.
   Shapes follow the tables in the project documentation (section 7) so pages can move to the
   real API later without changing their logic. Dates are relative to today. */

const day = (offset, time = '10:00') => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${time}`; // local date, not UTC
};
const date = (offset) => day(offset).slice(0, 10);

const DEPTS = ['CSE', 'ECE', 'IT', 'EEE', 'MECH'];
const SKILLS = ['Java', 'Python', 'SQL', 'C', 'React', 'Communication', 'Aptitude', 'DSA'];

const studentNames = ['Kona Anand', 'P. Srujana', 'V. Sai Kumar', 'M. Ramesh', 'K. Harika', 'R. Vamsi', 'S. Keerthana', 'A. Rahul', 'B. Sravani',
  'T. Mohan', 'G. Divya', 'N. Charan', 'L. Bhavya', 'Y. Teja', 'D. Pooja', 'J. Arjun'];

function makeStudents() {
  return studentNames.map((name, i) => {
    const dept = DEPTS[i % 4];
    return {
      id: 100 + i, college_id: 1, user_type: 'student', full_name: name,
      email: i === 0 ? 'student@agnes.edu' : `${name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@agnes.edu`,
      roll_number: `22AG1A${String(501 + i).padStart(4, '0')}`, department: dept, batch_id: dept === 'CSE' ? (i % 2 ? 2 : 1) : dept === 'ECE' ? 3 : dept === 'IT' ? 4 : 5,
      cgpa: +(6.4 + ((i * 37) % 30) / 10).toFixed(2), backlogs: i % 7 === 3 ? 2 : i % 5 === 4 ? 1 : 0,
      skills: [SKILLS[i % 8], SKILLS[(i + 3) % 8], SKILLS[(i + 5) % 8]], phone: `+91 98${String(76543210 + i * 1379).slice(0, 8)}`,
      status: i === 15 ? 'inactive' : 'active', created_at: day(-90 + i),
      admission_number: `AG22${String(1001 + i)}`, programme: 'B.Tech', branch: `${dept} (Core)`, admission_year: 2022, year: '4', semester: '7', section: i % 3 === 2 ? 'B' : 'A',
      gender: ['Male', 'Female'][i % 2 === 0 ? 0 : 1], dob: `2004-${String((i % 12) + 1).padStart(2, '0')}-${String((i * 3) % 27 + 1).padStart(2, '0')}`,
      blood_group: ['O+', 'B+', 'A+', 'AB+'][i % 4], nationality: 'Indian', city: ['Visakhapatnam', 'Vizianagaram', 'Srikakulam', 'Kakinada'][i % 4], state: 'Andhra Pradesh',
      tenth_percent: +(78 + (i * 7) % 20).toFixed(1), twelfth_percent: +(72 + (i * 11) % 25).toFixed(1), eligible: i % 7 === 3 ? 'no' : 'yes',
      father_name: `${name.split(' ').pop()} Senior`.replace('Senior', 'Rao'), guardian_phone: `+91 94${String(40012345 + i * 2311).slice(0, 8)}`,
      languages: ['English', 'Telugu'], preferred_role: ['Software Engineer', 'Data Analyst', 'QA Engineer', 'Network Engineer'][i % 4],
    };
  });
}

const faculty = [
  { id: 20, full_name: 'Dr. Suresh Kumar', email: 'faculty@agnes.edu', employee_id: 'AGF014', department: 'CSE', qualification: 'Ph.D. Computer Science', subjects: ['Java Programming', 'Data Structures'], workload: 18 },
  { id: 21, full_name: 'Dr. Priya Sharma', email: 'priya.sharma@agnes.edu', employee_id: 'AGF021', department: 'CSE', qualification: 'M.Tech CSE', subjects: ['Database Systems'], workload: 16 },
  { id: 22, full_name: 'Mr. Ravi Teja', email: 'ravi.teja@agnes.edu', employee_id: 'AGF027', department: 'CRT', qualification: 'M.Sc Mathematics', subjects: ['Aptitude & Reasoning'], workload: 20 },
  { id: 23, full_name: 'Ms. Anjali Rao', email: 'anjali.rao@agnes.edu', employee_id: 'AGF033', department: 'CRT', qualification: 'M.A. English', subjects: ['Verbal Ability', 'Soft Skills'], workload: 14 },
  { id: 24, full_name: 'Dr. M. Joseph', email: 'joseph.m@agnes.edu', employee_id: 'AGF038', department: 'IT', qualification: 'Ph.D. Data Science', subjects: ['Python for Data Science'], workload: 12 },
  { id: 25, full_name: 'Mr. K. Verma', email: 'k.verma@agnes.edu', employee_id: 'AGF041', department: 'ECE', qualification: 'M.Tech Networks', subjects: ['Computer Networks', 'Web Technologies'], workload: 10 },
].map((f, i) => ({
  ...f, college_id: 1, user_type: 'faculty', status: 'active', created_at: day(-200),
  designation: f.qualification.startsWith('Ph.D') ? 'Associate Professor' : f.department === 'CRT' ? 'Senior Trainer' : 'Assistant Professor',
  employment_type: 'Full-time', date_of_joining: `${2014 + i}-06-${String(10 + i).padStart(2, '0')}`, experience_years: 12 - i, industry_experience_years: i % 3,
  phone: `+91 99${String(48812345 + i * 4211).slice(0, 8)}`, gender: f.full_name.startsWith('Ms.') || f.full_name.includes('Priya') ? 'Female' : 'Male',
  specialization: f.qualification.replace(/^(Ph\.D\.|M\.Tech|M\.Sc|M\.A\.)\s*/, ''), university: ['Andhra University', 'JNTU Kakinada', 'IIT Madras', 'NIT Warangal', 'GITAM University', 'IIIT Hyderabad'][i],
  year_of_passing: 2008 + i, phd_status: f.qualification.startsWith('Ph.D') ? 'Completed' : i % 2 ? 'Pursuing' : 'No', publications: f.qualification.startsWith('Ph.D') ? 9 + i : i,
  certifications: [['Oracle Java SE', 'AWS Cloud Practitioner'], ['Oracle SQL'], ['TCS iON Aptitude Trainer'], ['Cambridge CELTA'], ['Google Data Analytics'], ['CCNA']][i],
  city: 'Visakhapatnam', state: 'Andhra Pradesh', cabin: `Staff room ${f.department}-${i + 1}`,
}));

const lesson = (id, title, type, minutes) => ({ id, title, type, minutes, url: type === 'live' ? 'https://meet.google.com/agn-crt-live' : '' });
let lid = 1;
const L = (title, type = 'video', minutes = 15) => lesson(lid++, title, type, minutes);

const courses = [
  { id: 1, code: 'CS-JAVA', title: 'Java Programming', track: 'Programming', image: '/images/java-programming.jpg', color: '#1E40AF', faculty_id: 20, department: 'CSE', status: 'published', version: 3, prerequisites: [],
    subjects: [{ name: 'Core Java', modules: [
      { name: 'Basics', chapters: [{ name: 'Getting started', lessons: [L('Installing the JDK', 'pdf', 10), L('Your first program', 'video', 18)] }, { name: 'Data types', lessons: [L('Primitive types', 'video', 20), L('Practice sheet', 'sheet', 15)] }] },
      { name: 'OOP', chapters: [{ name: 'Classes & objects', lessons: [L('Classes', 'video', 22), L('Slides: OOP', 'ppt', 12)] }, { name: 'Inheritance', lessons: [L('Inheritance & polymorphism', 'video', 25), L('Live doubt session', 'live', 60)] }] }] }] },
  { id: 2, code: 'CS-DBMS', title: 'Database Systems', track: 'Core CS', image: '/images/database-systems.jpg', color: '#7357E8', faculty_id: 21, department: 'CSE', status: 'published', version: 2, prerequisites: [],
    subjects: [{ name: 'DBMS', modules: [
      { name: 'Relational model', chapters: [{ name: 'ER modelling', lessons: [L('ER diagrams', 'video', 20), L('ER notes', 'pdf', 15)] }, { name: 'Normalization', lessons: [L('1NF to BCNF', 'video', 28), L('Worksheet', 'docx', 20)] }] },
      { name: 'SQL', chapters: [{ name: 'Queries', lessons: [L('SELECT & JOIN', 'video', 30), L('SQL practice', 'sheet', 25)] }] }] }] },
  { id: 3, code: 'CS-PY', title: 'Python for Data Science', track: 'Programming', image: '/images/python-data-science.jpg', color: '#1E1538', faculty_id: 24, department: 'IT', status: 'published', version: 2, prerequisites: [],
    subjects: [{ name: 'Python', modules: [
      { name: 'Foundations', chapters: [{ name: 'Syntax', lessons: [L('Variables & control flow', 'video', 18), L('Functions', 'video', 20)] }] },
      { name: 'Data analysis', chapters: [{ name: 'Pandas', lessons: [L('DataFrames', 'video', 26), L('Notebook', 'pdf', 15), L('Dataset', 'sheet', 5)] }] }] }] },
  { id: 4, code: 'CRT-APT', title: 'Aptitude & Reasoning', track: 'Aptitude', image: '', color: '#6C47FF', faculty_id: 22, department: 'CRT', status: 'published', version: 4, prerequisites: [],
    subjects: [{ name: 'Quantitative aptitude', modules: [
      { name: 'Arithmetic', chapters: [{ name: 'Percentages', lessons: [L('Percentages', 'video', 20), L('Shortcuts', 'pdf', 10)] }, { name: 'Time & work', lessons: [L('Time and work', 'video', 22)] }] },
      { name: 'Reasoning', chapters: [{ name: 'Series', lessons: [L('Number series', 'video', 15)] }, { name: 'Puzzles', lessons: [L('Seating arrangement', 'video', 24)] }] }] }] },
  { id: 5, code: 'CRT-VERB', title: 'Verbal Ability', track: 'Verbal', image: '', color: '#22B573', faculty_id: 23, department: 'CRT', status: 'published', version: 1, prerequisites: [],
    subjects: [{ name: 'English', modules: [{ name: 'Grammar', chapters: [{ name: 'Sentence correction', lessons: [L('Common errors', 'video', 18), L('Practice set', 'pdf', 15)] }] }] }] },
  { id: 6, code: 'CS-DSA', title: 'Data Structures', track: 'Programming', image: '', color: '#F5A623', faculty_id: 20, department: 'CSE', status: 'published', version: 2, prerequisites: [1],
    subjects: [{ name: 'DSA', modules: [{ name: 'Linear', chapters: [{ name: 'Arrays & lists', lessons: [L('Arrays', 'video', 20), L('Linked lists', 'video', 25)] }] }, { name: 'Non-linear', chapters: [{ name: 'Trees', lessons: [L('Binary trees', 'video', 30)] }] }] }] },
  { id: 7, code: 'CS-NET', title: 'Computer Networks', track: 'Core CS', image: '', color: '#0EA5E9', faculty_id: 25, department: 'ECE', status: 'draft', version: 1, prerequisites: [],
    subjects: [{ name: 'Networks', modules: [{ name: 'OSI model', chapters: [{ name: 'Layers', lessons: [L('The 7 layers', 'video', 20)] }] }] }] },
  { id: 8, code: 'CRT-SOFT', title: 'Soft Skills & Interview Prep', track: 'Soft Skills', image: '', color: '#EC4899', faculty_id: 23, department: 'CRT', status: 'published', version: 1, prerequisites: [],
    subjects: [{ name: 'Interview', modules: [{ name: 'Communication', chapters: [{ name: 'Self introduction', lessons: [L('Introduce yourself', 'video', 12), L('Mock HR interview', 'live', 45)] }] }, { name: 'Resume', chapters: [{ name: 'Resume writing', lessons: [L('Resume structure', 'pdf', 10)] }] }] }] },
].map((c) => ({ ...c, college_id: 1, created_at: day(-120) }));

const q = (id, subject, topic, difficulty, type, prompt, options, answer, marks = 1, extra = {}) => ({ id, college_id: 1, subject, topic, difficulty, question_type: type, prompt, options, answer, marks, status: 'approved', source: 'manual', created_by: 20, created_at: day(-60 + id), ...extra });
const questions = [
  q(1, 'Java', 'OOP', 'easy', 'mcq', 'Which keyword creates a new object in Java?', ['new', 'this', 'class', 'create'], [0]),
  q(2, 'Java', 'Basics', 'easy', 'mcq', 'What is the size of an int in Java?', ['2 bytes', '4 bytes', '8 bytes', 'Depends on the OS'], [1]),
  q(3, 'Java', 'OOP', 'medium', 'multi', 'Which of these are Java access modifiers? (select all)', ['public', 'private', 'protected', 'internal'], [0, 1, 2], 2),
  q(4, 'Java', 'Basics', 'easy', 'truefalse', 'Java supports multiple inheritance of classes.', ['True', 'False'], [1]),
  q(5, 'Java', 'Collections', 'medium', 'mcq', 'Which collection does not allow duplicates?', ['ArrayList', 'LinkedList', 'HashSet', 'Vector'], [2]),
  q(6, 'DBMS', 'SQL', 'medium', 'mcq', 'Which clause filters the results of GROUP BY?', ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'], [1]),
  q(7, 'DBMS', 'Keys', 'easy', 'truefalse', 'A primary key column can contain NULL values.', ['True', 'False'], [1]),
  q(8, 'DBMS', 'Joins', 'medium', 'mcq', 'Which join returns only rows that match in both tables?', ['LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL JOIN'], [2]),
  q(9, 'DBMS', 'Normalization', 'hard', 'short', 'In one or two sentences, why do we normalize a database?', [], [], 3, { model_answer: 'To reduce redundancy and avoid update, insert and delete anomalies.' }),
  q(10, 'DBMS', 'SQL', 'easy', 'fill', 'The SQL command that removes all rows but keeps the table is ____.', [], ['TRUNCATE']),
  q(11, 'Python', 'Basics', 'easy', 'mcq', 'What does print(2 ** 3) output?', ['6', '8', '9', '5'], [1]),
  q(12, 'Python', 'Data types', 'easy', 'mcq', 'Which Python type is immutable?', ['list', 'dict', 'set', 'tuple'], [3]),
  q(13, 'Python', 'Functions', 'easy', 'fill', 'The keyword used to define a function in Python is ____.', [], ['def']),
  q(14, 'Python', 'Lists', 'medium', 'multi', 'Which of these create a list? (select all)', ['[]', 'list()', '{}', '()'], [0, 1], 2),
  q(15, 'Aptitude', 'Percentages', 'easy', 'mcq', 'A price rises from ₹400 to ₹460. What is the percentage increase?', ['12%', '15%', '18%', '20%'], [1]),
  q(16, 'Aptitude', 'Time & work', 'medium', 'mcq', 'A can finish a job in 12 days and B in 18 days. Together they take:', ['6.4 days', '7.2 days', '8 days', '9 days'], [1]),
  q(17, 'Aptitude', 'Algebra', 'easy', 'mcq', 'If 5x + 3 = 18, then x = ?', ['2', '3', '4', '5'], [1]),
  q(18, 'Reasoning', 'Series', 'medium', 'mcq', 'Next number: 2, 6, 12, 20, 30, ?', ['40', '42', '44', '36'], [1]),
  q(19, 'Aptitude', 'Speed', 'medium', 'mcq', 'A 120 m train passes a pole in 6 s. Its speed is:', ['15 m/s', '20 m/s', '24 m/s', '30 m/s'], [1]),
  q(20, 'Verbal', 'Grammar', 'easy', 'mcq', 'Choose the correct sentence.', ["He don't like tea.", "He doesn't likes tea.", "He doesn't like tea.", 'He not like tea.'], [2]),
  q(21, 'Verbal', 'Vocabulary', 'easy', 'mcq', 'Synonym of "abundant":', ['scarce', 'plentiful', 'rare', 'tiny'], [1]),
  q(22, 'DSA', 'Complexity', 'hard', 'mcq', 'Worst-case time complexity of quicksort?', ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'], [2]),
  q(23, 'DSA', 'Trees', 'medium', 'mcq', 'Which traversal of a BST gives sorted keys?', ['Pre-order', 'In-order', 'Post-order', 'Level-order'], [1]),
  q(24, 'DSA', 'Strings', 'hard', 'coding', 'Write a function isPalindrome(s) that ignores case and spaces.', [], [], 10,
    { language: 'python', test_cases: [{ input: '"Never odd or even"', output: 'True' }, { input: '"Agnes"', output: 'False' }] }),
  q(25, 'Java', 'OOP', 'hard', 'long', 'Explain polymorphism in Java with an example.', [], [], 5, { model_answer: 'Compile-time (overloading) and run-time (overriding) polymorphism, with an example.' }),
  q(26, 'Python', 'Pandas', 'medium', 'mcq', 'Which pandas method shows the first rows of a DataFrame?', ['first()', 'head()', 'top()', 'start()'], [1], 1, { status: 'pending', source: 'ai' }),
  q(27, 'Aptitude', 'Ratio', 'easy', 'mcq', 'If 5 pens cost ₹60, what do 8 pens cost?', ['₹84', '₹90', '₹96', '₹100'], [2], 1, { status: 'pending', source: 'ai' }),
];

const assessments = [
  { id: 1, title: 'Java Fundamentals Test', type: 'quiz', course_id: 1, batch_ids: [1, 2], duration: 15, attempts_allowed: 2, randomize: true, negative_marking: 0, start_at: day(-1, '09:00'), end_at: day(5, '18:00'), status: 'published', results_released: false, question_ids: [1, 2, 3, 4, 5] },
  { id: 2, title: 'DBMS Online Exam', type: 'exam', course_id: 2, batch_ids: [1, 2, 4], duration: 20, attempts_allowed: 1, randomize: true, negative_marking: 0.25, start_at: day(-1, '09:00'), end_at: day(4, '18:00'), status: 'published', results_released: false, question_ids: [6, 7, 8, 9, 10] },
  { id: 3, title: 'CRT Aptitude Mock Test – 1', type: 'mock', course_id: 4, batch_ids: [1, 2, 3, 4, 5], duration: 20, attempts_allowed: 2, randomize: true, negative_marking: 0, start_at: day(-2, '09:00'), end_at: day(6, '18:00'), status: 'published', results_released: false, question_ids: [15, 16, 17, 18, 19, 20, 21] },
  { id: 4, title: 'Python Basics Assessment', type: 'quiz', course_id: 3, batch_ids: [4], duration: 10, attempts_allowed: 1, randomize: false, negative_marking: 0, start_at: day(3, '10:00'), end_at: day(3, '12:00'), status: 'scheduled', results_released: false, question_ids: [11, 12, 13, 14] },
  { id: 5, title: 'Data Structures Exam', type: 'exam', course_id: 6, batch_ids: [1, 2], duration: 60, attempts_allowed: 1, randomize: true, negative_marking: 0, start_at: day(8, '10:00'), end_at: day(8, '12:00'), status: 'draft', results_released: false, question_ids: [22, 23, 24] },
  { id: 6, title: 'Aptitude Weekly Test – 7', type: 'quiz', course_id: 4, batch_ids: [1, 2, 3, 4, 5], duration: 15, attempts_allowed: 1, randomize: true, negative_marking: 0, start_at: day(-12, '10:00'), end_at: day(-12, '11:00'), status: 'closed', results_released: true, question_ids: [15, 16, 17, 18] },
  { id: 7, title: 'Java OOP Unit Test', type: 'exam', course_id: 1, batch_ids: [1, 2], duration: 30, attempts_allowed: 1, randomize: false, negative_marking: 0, start_at: day(-7, '10:00'), end_at: day(-7, '11:00'), status: 'completed', results_released: false, question_ids: [1, 3, 5, 25] },
].map((a) => ({ ...a, college_id: 1, created_by: 20, created_at: day(-30) }));

/* past attempts so results, evaluation and analytics have data */
const attempts = [];
let aid = 1;
makeStudents().filter((s) => s.status === 'active').forEach((s, i) => {
  const sc6 = (i * 3) % 5;
  attempts.push({ id: aid++, college_id: 1, assessment_id: 6, student_id: s.id, answers: {}, score: 4 - (sc6 > 3 ? 2 : sc6 > 1 ? 1 : 0), max_score: 4, status: 'graded', submitted_at: day(-12, '10:40'), auto_submitted: false, tab_switches: 0 });
  if (['CSE'].includes(s.department)) {
    const auto = 3 - (i % 3 === 0 ? 1 : 0);
    attempts.push({ id: aid++, college_id: 1, assessment_id: 7, student_id: s.id, answers: { 25: i % 2 ? 'Polymorphism lets one interface have many forms: overloading at compile time and overriding at run time.' : 'Method overriding lets a subclass change behaviour.' },
      score: auto, auto_score: auto, manual_pending: [25], max_score: 9, status: 'needs_grading', submitted_at: day(-7, '10:50'), auto_submitted: false, tab_switches: i % 4 === 0 ? 1 : 0 });
  }
});

/* Default plan for each CRT track: duration, topic plan (one per line) and completion rule */
const CRT_PLAN = {
  Aptitude: { duration_weeks: 6, topic_plan: 'Number system\nPercentages\nProfit & loss\nRatio & proportion\nTime & work\nTime, speed & distance\nPermutations & probability', completion_criteria: '80% lessons + aptitude mock ≥ 60%' },
  Reasoning: { duration_weeks: 4, topic_plan: 'Series & analogies\nCoding-decoding\nBlood relations\nSeating arrangement\nSyllogisms\nData sufficiency', completion_criteria: '80% lessons + reasoning mock ≥ 60%' },
  'Verbal Ability': { duration_weeks: 4, topic_plan: 'Grammar essentials\nSentence correction\nReading comprehension\nVocabulary & synonyms\nPara jumbles', completion_criteria: '80% lessons + verbal mock ≥ 60%' },
  Programming: { duration_weeks: 8, topic_plan: 'C / C++ basics\nJava / Python basics\nArrays & strings\nRecursion\nLinked lists, stacks & queues\nTrees & graphs\nSorting & searching\nCoding round practice', completion_criteria: '25 problems solved + coding mock ≥ 50%' },
  'Core CS': { duration_weeks: 4, topic_plan: 'DBMS & SQL\nOperating systems\nComputer networks\nOOP concepts', completion_criteria: '80% lessons + core CS quiz ≥ 60%' },
  'Soft Skills': { duration_weeks: 3, topic_plan: 'Self introduction\nBody language\nGroup discussion\nEmail etiquette', completion_criteria: 'Attend 3 sessions + 1 group discussion' },
  'Resume Preparation': { duration_weeks: 1, topic_plan: 'Resume structure\nProjects & achievements\nATS-friendly format', completion_criteria: 'Resume reviewed and approved by trainer' },
  'Interview Preparation': { duration_weeks: 3, topic_plan: 'HR questions\nTechnical interview\nMock interviews (AI + trainer)', completion_criteria: '2 mock interviews with score ≥ 60' },
};

/* Example classes for the demo trainer Dr. Suresh Kumar (id 20), dated from the CURRENT week's Monday every time
   they are created, so the Sessions page always shows a full example week: lectures, labs, an online class,
   a rescheduled class, a cancelled class, and next week's plan. Past ones are left unmarked for the Attendance page. */
export function exampleSessions(startId) {
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const on = (offset) => { const d = new Date(mon); d.setDate(d.getDate() + offset); return iso(d); };
  const list = [
    // this week
    [0, '11:00', '12:00', 'Java – Introduction to OOP (Lecture)', 1, 1, 'Hall 204'],
    [0, '14:00', '15:00', 'Data Structures – Arrays (Lab)', 6, 2, 'Lab 1'],
    [1, '11:00', '12:00', 'Java – Exception handling (Lecture)', 1, 2, 'Hall 204'],
    [2, '14:00', '15:00', 'Data Structures – Stacks & queues (Lab)', 6, 1, 'Lab 1'],
    [3, '15:00', '16:00', 'Java – Doubt clearing (Online)', 1, 1, 'https://meet.google.com/agn-java-doubts', { mode: 'online' }],
    [4, '11:00', '12:00', 'Data Structures – Linked lists (Lab)', 6, 2, 'Lab 1', { rescheduled_from: `${on(3)} 11:00` }],
    [5, '11:00', '12:00', 'Java – Collections (Lecture)', 1, 1, 'Hall 204', { status: 'cancelled', cancel_reason: 'Trainer at the TCS placement drive' }],
    // next week
    [7, '11:00', '12:00', 'Java – Generics (Lecture)', 1, 1, 'Hall 204'],
    [8, '14:00', '15:00', 'Data Structures – Trees (Lab)', 6, 2, 'Lab 1'],
    [9, '11:00', '12:00', 'Java – Streams & lambdas (Lecture)', 1, 2, 'Hall 204'],
    [10, '15:00', '16:00', 'Data Structures – Graphs (Lab)', 6, 1, 'Lab 1'],
    [11, '14:00', '16:00', 'Java – Mock coding test', 1, 1, 'Lab 2'],
  ];
  return list.map(([d, start, end, title, course_id, batch_id, room, extra = {}], i) => ({
    id: startId + i, college_id: 1, example: true, title, course_id, batch_id, faculty_id: 20, room, mode: 'classroom',
    date: on(d), start, end, status: 'scheduled', ...extra,
  }));
}

export function buildSeed() {
  const students = makeStudents();
  return {
    colleges: [
      { id: 1, code: 'AGNES01', name: 'Agnes Institute of Technology', location: 'Visakhapatnam', email: 'admin@agnes.edu', phone: '+91 891 270 0000', plan_id: 3, starts_at: date(-200), ends_at: date(165), grace_until: null, status: 'active', max_students: 500, max_faculty: 50, max_admins: 5, created_at: day(-200) },
      { id: 2, code: 'VIGN01', name: 'Vignan College of Engineering', location: 'Visakhapatnam', email: 'principal@vignan.ac.in', phone: '+91 891 255 1234', plan_id: 2, starts_at: date(-350), ends_at: date(15), grace_until: null, status: 'active', max_students: 4850, max_faculty: 120, max_admins: 6, created_at: day(-350), used_students: 4612, used_faculty: 112 },
      { id: 3, code: 'DADI01', name: 'Dadi Institute of Engineering & Technology', location: 'Anakapalle', email: 'admin@dadi.edu.in', phone: '+91 892 422 0101', plan_id: 1, starts_at: date(-330), ends_at: date(35), grace_until: null, status: 'active', max_students: 2230, max_faculty: 85, max_admins: 4, created_at: day(-330), used_students: 2104, used_faculty: 80 },
      { id: 4, code: 'SRIC01', name: 'Sri Chaitanya Engineering College', location: 'Vizianagaram', email: 'office@srichaitanya.edu', phone: '+91 892 223 4545', plan_id: 2, starts_at: date(-300), ends_at: date(-5), grace_until: date(10), status: 'grace', max_students: 3120, max_faculty: 102, max_admins: 5, created_at: day(-300), used_students: 2980, used_faculty: 98 },
      { id: 5, code: 'KSRM01', name: 'KSRM College', location: 'Srikakulam', email: 'office@ksrm.ac.in', phone: '+91 894 222 1111', plan_id: 1, starts_at: date(-400), ends_at: date(-40), grace_until: date(-25), status: 'suspended', max_students: 1850, max_faculty: 70, max_admins: 3, created_at: day(-400), used_students: 1720, used_faculty: 66 },
    ],
    plans: [
      { id: 1, name: 'Basic', price_year: 9999, max_students: 1000, max_faculty: 50, max_admins: 3, grace_days: 7, features: 'LMS, attendance, assessments, certificates' },
      { id: 2, name: 'Pro', price_year: 19999, max_students: 5000, max_faculty: 150, max_admins: 6, grace_days: 15, features: 'Basic + CRT tracks, readiness, reports & exports' },
      { id: 3, name: 'Enterprise', price_year: 49999, max_students: 20000, max_faculty: 500, max_admins: 10, grace_days: 30, features: 'Pro + AI features, custom branding, priority support' },
    ],
    users: [
      { id: 1, college_id: null, user_type: 'super_admin', full_name: 'Agnes Super Admin', email: 'superadmin@agnes.com', status: 'active', created_at: day(-400) },
      { id: 2, college_id: 1, user_type: 'college_admin', full_name: 'Dr. Srinivas Rao', email: 'collegeadmin@agnes.edu', status: 'active', created_at: day(-200) },
      { id: 3, college_id: 1, user_type: 'hod', full_name: 'Dr. Lakshmi Prasad', email: 'hod@agnes.edu', department: 'CSE', status: 'active', created_at: day(-200), employee_id: 'AGF003', designation: 'Professor', qualification: 'Ph.D. Computer Science', specialization: 'Machine Learning', university: 'Andhra University', employment_type: 'Full-time', date_of_joining: '2009-07-01', experience_years: 18, phd_status: 'Completed', publications: 24, phone: '+91 9848000003', gender: 'Female', subjects: ['Machine Learning'], workload: 8 },
      ...faculty, ...students,
    ],
    years: [{ id: 1, college_id: 1, name: '2026 – 2027', starts_at: '2026-06-15', ends_at: '2027-05-31', status: 'active' }, { id: 2, college_id: 1, name: '2025 – 2026', starts_at: '2025-06-16', ends_at: '2026-05-30', status: 'closed' }],
    programmes: [{ id: 1, college_id: 1, name: 'B.Tech', duration_years: 4, status: 'active' }, { id: 2, college_id: 1, name: 'MCA', duration_years: 2, status: 'active' }],
    departments: DEPTS.map((d, i) => ({ id: i + 1, college_id: 1, code: d, name: { CSE: 'Computer Science & Engineering', ECE: 'Electronics & Communication', IT: 'Information Technology', EEE: 'Electrical & Electronics', MECH: 'Mechanical Engineering' }[d], programme_id: 1, hod: d === 'CSE' ? 'Dr. Lakshmi Prasad' : '', status: 'active' })).concat([{ id: 6, college_id: 1, code: 'CRT', name: 'CRT Training Cell', programme_id: 1, hod: '', status: 'active' }]),
    branches: [{ id: 1, college_id: 1, department_id: 1, name: 'CSE (Core)', status: 'active' }, { id: 2, college_id: 1, department_id: 1, name: 'CSE (AI & ML)', status: 'active' }, { id: 3, college_id: 1, department_id: 2, name: 'ECE', status: 'active' }],
    semesters: [
      { id: 5, name: 'Semester 5', year_id: 2, starts_at: '2025-06-16', ends_at: '2026-01-10', status: 'closed' },
      { id: 6, name: 'Semester 6', year_id: 2, starts_at: '2026-01-12', ends_at: '2026-05-30', status: 'closed' },
      { id: 7, name: 'Semester 7', year_id: 1, starts_at: '2026-06-15', ends_at: '2027-01-09', status: 'active' },
      { id: 8, name: 'Semester 8', year_id: 1, starts_at: '2027-01-11', ends_at: '2027-05-31', status: 'upcoming' },
    ].map((s) => ({ ...s, college_id: 1 })),
    sections: ['A', 'B', 'C'].map((s, i) => ({ id: i + 1, college_id: 1, name: `Section ${s}`, department_id: 1, status: 'active' })),
    batches: [
      { id: 1, college_id: 1, name: 'CSE 2027 · A', department: 'CSE', year_id: 1, capacity: 64, status: 'active' },
      { id: 2, college_id: 1, name: 'CSE 2027 · B', department: 'CSE', year_id: 1, capacity: 60, status: 'active' },
      { id: 3, college_id: 1, name: 'ECE 2027 · A', department: 'ECE', year_id: 1, capacity: 60, status: 'active' },
      { id: 4, college_id: 1, name: 'IT 2027 · A', department: 'IT', year_id: 1, capacity: 60, status: 'active' },
      { id: 5, college_id: 1, name: 'EEE 2027 · A', department: 'EEE', year_id: 1, capacity: 60, status: 'active' },
    ],
    transfers: [{ id: 1, college_id: 1, student_id: 105, from_batch: 2, to_batch: 1, reason: 'Elective timing clash', by: 'Dr. Srinivas Rao', at: day(-20) }],
    courses,
    versions: courses.map((c) => ({ id: c.id, college_id: 1, course_id: c.id, version: c.version, note: 'Current version', published_at: day(-30) })),
    batch_courses: [[1, 1], [1, 2], [1, 4], [1, 5], [1, 6], [1, 8], [2, 1], [2, 2], [2, 4], [2, 6], [3, 4], [3, 7], [4, 3], [4, 2], [4, 4], [5, 4]].map(([b, c], i) => ({ id: i + 1, college_id: 1, batch_id: b, course_id: c })),
    crt_tracks: [
      ['Aptitude', 'Quantitative & logical ability', 4], ['Reasoning', 'Logical & analytical reasoning', 4], ['Verbal Ability', 'English grammar & comprehension', 5], ['Programming', 'Coding & problem solving', 6],
      ['Core CS', 'Computer science fundamentals', 2], ['Soft Skills', 'Communication & personality', 8], ['Resume Preparation', 'Build a strong resume', 8], ['Interview Preparation', 'Crack your interviews', 8],
    ].map(([name, description, course_id], i) => ({ id: i + 1, college_id: 1, name, description, course_id, batch_ids: [1, 2, 3, 4, 5], status: 'active', ...CRT_PLAN[name] })),
    sessions: [
      { day: 0, t: '09:00', e: '10:00', title: 'Web Technologies (Lecture)', course_id: 7, batch_id: 1, faculty_id: 25, room: 'Hall 204' },
      { day: 0, t: '11:00', e: '12:00', title: 'DBMS (Lab)', course_id: 2, batch_id: 1, faculty_id: 21, room: 'Lab 3' },
      { day: 0, t: '14:00', e: '15:00', title: 'Aptitude – Percentages', course_id: 4, batch_id: 1, faculty_id: 22, room: 'Hall 110' },
      { day: 1, t: '10:00', e: '11:00', title: 'Java – Inheritance', course_id: 1, batch_id: 1, faculty_id: 20, room: 'Hall 204' },
      { day: 1, t: '14:00', e: '15:00', title: 'Verbal – Sentence correction', course_id: 5, batch_id: 1, faculty_id: 23, room: 'Hall 110' },
      { day: 2, t: '09:00', e: '10:00', title: 'Data Structures – Trees', course_id: 6, batch_id: 1, faculty_id: 20, room: 'Lab 1' },
      { day: 2, t: '11:00', e: '12:00', title: 'Python – Pandas', course_id: 3, batch_id: 4, faculty_id: 24, room: 'Lab 2' },
      { day: 3, t: '10:00', e: '11:00', title: 'Mock HR interviews', course_id: 8, batch_id: 1, faculty_id: 23, room: 'Seminar hall' },
      { day: -1, t: '10:00', e: '11:00', title: 'Java – Classes', course_id: 1, batch_id: 1, faculty_id: 20, room: 'Hall 204' },
      { day: -2, t: '09:00', e: '10:00', title: 'Aptitude – Time & work', course_id: 4, batch_id: 1, faculty_id: 22, room: 'Hall 110' },
      { day: -3, t: '11:00', e: '12:00', title: 'DBMS – Normalization', course_id: 2, batch_id: 1, faculty_id: 21, room: 'Lab 3' },
    ].map((s, i) => ({ id: i + 1, college_id: 1, title: s.title, course_id: s.course_id, batch_id: s.batch_id, faculty_id: s.faculty_id, room: s.room, date: date(s.day), start: s.t, end: s.e, status: s.day < 0 ? 'completed' : 'scheduled' })).concat(exampleSessions(100)),
    attendance: (() => {
      const out = []; let id = 1;
      [9, 10, 11].forEach((sid) => students.filter((s) => s.batch_id === 1 && s.status === 'active').forEach((s, i) => {
        out.push({ id: id++, college_id: 1, session_id: sid, student_id: s.id, status: (sid + i) % 9 === 0 ? 'absent' : (sid + i) % 7 === 0 ? 'late' : 'present', marked_by: 20, marked_at: day(sid === 9 ? -1 : sid === 10 ? -2 : -3, '11:05') });
      }));
      return out;
    })(),
    corrections: [{ id: 1, college_id: 1, attendance_id: 1, student_id: 100, session_id: 9, from: 'absent', to: 'present', reason: 'I was in the lab with the trainer.', status: 'pending', requested_at: day(-1, '15:00') }],
    questions, assessments, attempts,
    reevaluations: [{ id: 1, college_id: 1, attempt_id: 1, student_id: 100, assessment_id: 6, reason: 'Question 3 answer key looks wrong.', status: 'resolved', old_score: 3, new_score: 4, history: [{ at: day(-10), by: 'Mr. Ravi Teja', note: 'Key corrected, +1 mark' }], requested_at: day(-11) }],
    assignments: [
      { id: 1, title: 'Web Technologies – Assignment 1', description: 'Build a responsive landing page using HTML, CSS and JavaScript.', course_id: 7, batch_ids: [1], due_at: day(0, '23:59'), mode: 'link', max_marks: 10, allow_resubmit: true, allow_late: true, status: 'published', created_by: 25 },
      { id: 2, title: 'Database Systems – Assignment 1', description: 'Design an ER diagram for a Library Management System.', course_id: 2, batch_ids: [1, 2, 4], due_at: day(5, '23:59'), mode: 'file', max_marks: 10, allow_resubmit: true, allow_late: true, status: 'published', created_by: 21 },
      { id: 3, title: 'Python for Data Science – Assignment 1', description: 'Implement data analysis on the given dataset.', course_id: 3, batch_ids: [1, 4], due_at: day(8, '23:59'), mode: 'file', max_marks: 20, allow_resubmit: false, allow_late: false, status: 'published', created_by: 24 },
      { id: 4, title: 'Computer Networks – Assignment 1', description: 'Explain the OSI model with a neat diagram.', course_id: 7, batch_ids: [1, 3], due_at: day(-3, '23:59'), mode: 'text', max_marks: 10, allow_resubmit: false, allow_late: true, status: 'published', created_by: 25 },
    ].map((a) => ({ ...a, college_id: 1, created_at: day(-10) })),
    submissions: [
      { id: 1, college_id: 1, assignment_id: 4, student_id: 100, content: 'The OSI model has 7 layers: physical, data link, network, transport, session, presentation, application…', file_name: '', submitted_at: day(-4, '20:10'), late: false, marks: 9, feedback: 'Well explained.', status: 'graded', version: 1 },
      { id: 2, college_id: 1, assignment_id: 4, student_id: 102, content: 'OSI = 7 layers…', file_name: '', submitted_at: day(-2, '09:00'), late: true, marks: null, feedback: '', status: 'submitted', version: 1 },
      { id: 3, college_id: 1, assignment_id: 2, student_id: 104, content: '', file_name: 'library_er.pdf', submitted_at: day(-1, '18:00'), late: false, marks: null, feedback: '', status: 'submitted', version: 1 },
    ],
    readiness: students.filter((s) => s.status === 'active').map((s, i) => ({ id: s.id, college_id: 1, student_id: s.id, aptitude: 55 + ((i * 13) % 40), technical: 50 + ((i * 17) % 45), coding: 45 + ((i * 11) % 50), communication: 60 + ((i * 7) % 35), mock_interviews: i % 4, updated_at: day(-2) })),
    resumes: [{ id: 1, college_id: 1, student_id: 100, objective: 'Final-year CSE student seeking a software engineering role.', education: 'B.Tech CSE, Agnes Institute of Technology — CGPA 8.4', projects: 'Library Management System (Java, MySQL)\nPlacement Portal (React, PHP)', certifications: 'Aptitude Training Program — Agnes CRT', updated_at: day(-3) }],
    notifications: [
      { id: 1, college_id: 1, audience: 'all', title: 'New placement drive announced', body: 'TCS off-campus drive on ' + date(5) + '. Register before ' + date(2) + '.', type: 'announcement', created_at: day(0, '08:00'), read_by: [] },
      { id: 2, college_id: 1, audience: 'student', title: 'Exam schedule released', body: 'CRT Mock Test – 1 is open until ' + date(6) + '.', type: 'reminder', created_at: day(-1, '17:30'), read_by: [] },
      { id: 3, college_id: 1, audience: 'student', title: 'Course material updated', body: 'Data Structures – Trees lesson added.', type: 'system', created_at: day(-2, '11:00'), read_by: [] },
      { id: 4, college_id: 1, audience: 'faculty', title: 'Evaluation pending', body: 'Java OOP Unit Test has answers waiting for manual grading.', type: 'reminder', created_at: day(-1, '09:00'), read_by: [] },
      { id: 5, college_id: null, audience: 'super_admin', title: 'Subscription in grace period', body: 'Sri Chaitanya Engineering College subscription expired; grace period running.', type: 'system', created_at: day(-1, '07:00'), read_by: [] },
    ],
    announcements: [
      { id: 1, college_id: 1, title: 'TCS off-campus drive', body: 'Eligible: B.Tech 2027 with CGPA ≥ 6.0 and no backlogs.', audience: 'student', channels: ['in_app', 'email', 'whatsapp'], sent_by: 'Dr. Srinivas Rao', sent_at: day(0, '08:00'), recipients: 15 },
      { id: 2, college_id: 1, title: 'Mid-semester exam timetable', body: 'Exams start next Monday. Check your timetable.', audience: 'all', channels: ['in_app', 'email'], sent_by: 'Dr. Srinivas Rao', sent_at: day(-4, '10:00'), recipients: 24 },
    ],
    webhooks: [
      { id: 1, college_id: 1, channel: 'email', provider: 'SMTP (mail.agnes.edu)', endpoint: 'smtp://mail.agnes.edu:587', status: 'active' },
      { id: 2, college_id: 1, channel: 'sms', provider: 'MSG91', endpoint: 'https://api.msg91.com/api/v5/flow/', status: 'active' },
      { id: 3, college_id: 1, channel: 'whatsapp', provider: 'WhatsApp Cloud API', endpoint: 'https://graph.facebook.com/v19.0/', status: 'inactive' },
    ],
    certificate_templates: [
      { id: 1, college_id: 1, name: 'Course Completion', accent: '#0B2A6B', border: '#E7C873', signatory_1: 'Academic Head', signatory_2: 'Director, Agnes IT Solutions', status: 'active' },
      { id: 2, college_id: 1, name: 'CRT Training Program', accent: '#1E40AF', border: '#C9A227', signatory_1: 'Training & Placement Officer', signatory_2: 'Director, Agnes IT Solutions', status: 'active' },
      { id: 3, college_id: 1, name: 'Participation', accent: '#7357E8', border: '#B9A6F2', signatory_1: 'Event Coordinator', signatory_2: 'Principal', status: 'active' },
    ],
    certificates: [
      { id: 1, college_id: 1, number: 'LMS-2026-000124', student_id: 100, template_id: 2, title: 'Aptitude Training Program', category: 'crt', issued_at: date(-5), issued_by: 'Mr. Ravi Teja', status: 'valid' },
      { id: 2, college_id: 1, number: 'LMS-2026-000123', student_id: 100, template_id: 1, title: 'Python Programming', category: 'course', issued_at: date(-20), issued_by: 'Dr. M. Joseph', status: 'valid' },
      { id: 3, college_id: 1, number: 'LMS-2026-000122', student_id: 101, template_id: 1, title: 'Web Development Basics', category: 'course', issued_at: date(-30), issued_by: 'Mr. K. Verma', status: 'valid' },
      { id: 4, college_id: 1, number: 'LMS-2026-000121', student_id: 100, template_id: 3, title: 'Quiz Competition', category: 'other', issued_at: date(-46), issued_by: 'Dr. Srinivas Rao', status: 'valid' },
    ],
    verifications: [],
    tickets: [
      { id: 1, college_id: 1, subject: 'Need 200 more student seats for lateral entry', category: 'Licence', priority: 'high', status: 'open', raised_by: 'Dr. Srinivas Rao', created_at: day(-1, '11:20'),
        messages: [{ by: 'Dr. Srinivas Rao', text: 'Lateral entry students join next week. Please raise the student quota by 200.', at: day(-1, '11:20') }] },
      { id: 2, college_id: 3, subject: 'Bulk import shows "unknown batch"', category: 'Technical', priority: 'medium', status: 'resolved', raised_by: 'Dadi Admin', created_at: day(-6, '16:05'),
        messages: [{ by: 'Dadi Admin', text: 'Every row in the CSV fails with unknown batch.', at: day(-6, '16:05') }, { by: 'Agnes Support', text: 'Use the batch ID from Academic Structure, not the name. Fixed after re-upload.', at: day(-5, '10:00') }] },
    ],
    platform_announcements: [{ id: 1, title: 'Scheduled maintenance', body: 'The platform will be read-only on Sunday 02:00–03:00 IST.', audience: 'all_colleges', sent_at: day(-3, '09:00'), sent_by: 'Agnes Super Admin' }],
    message_templates: [
      { id: 1, college_id: 1, name: 'Exam reminder', channel: 'email', subject: 'Reminder: {exam} on {date}', body: 'Dear {name}, your exam {exam} opens on {date}. All the best!' },
      { id: 2, college_id: 1, name: 'Assignment due', channel: 'sms', subject: '', body: '{name}, {assignment} is due on {date}. Submit on the LMS.' },
      { id: 3, college_id: 1, name: 'Low attendance', channel: 'whatsapp', subject: '', body: '{name}, your attendance is {percent}%. The minimum is 75%.' },
    ],
    notes: [{ id: 1, college_id: 1, student_id: 100, lesson_id: 4, text: 'Use wrapper classes when collections need primitives.', updated_at: day(-2) }],
    user_prefs: [],
    mock_interviews: [{ id: 1, college_id: 1, student_id: 100, interviewer: 'Ms. Anjali Rao', type: 'HR', score: 78, feedback: 'Confident; work on structuring answers with examples.', at: day(-6) }],
    reattempts: [],
    login_sessions: [],
    license_history: [
      { id: 1, college_id: 1, change: 'Onboarded · Enterprise · 500 students / 50 faculty / 5 admins', by: 'Agnes Super Admin', at: day(-200) },
      { id: 2, college_id: 4, change: 'Subscription expired · grace period started', by: 'system', at: day(-5) },
      { id: 3, college_id: 5, change: 'Status → suspended', by: 'Agnes Super Admin', at: day(-25) },
    ],
    college_settings: [{ id: 1, college_id: 1, readiness_weights: { aptitude: 30, technical: 25, coding: 25, communication: 20 }, pass_percentage: 40, attendance_min: 75, tab_switch_warnings: 3, late_penalty_pct: 10, grade_bands: [{ grade: 'A+', min: 90 }, { grade: 'A', min: 75 }, { grade: 'B+', min: 60 }, { grade: 'B', min: 50 }, { grade: 'C', min: 40 }, { grade: 'F', min: 0 }], ai_daily_limit: 20, institution_motto: 'Learn · Practice · Excel' }],
    platform_settings: [
      { id: 1, key: 'platform.name', value: 'Agnes CRT Training & LMS Platform', group: 'General', updated_at: day(-30) },
      { id: 2, key: 'security.session_timeout_minutes', value: '30', group: 'Security', updated_at: day(-30) },
      { id: 3, key: 'security.password_min_length', value: '8', group: 'Security', updated_at: day(-30) },
      { id: 4, key: 'security.login_attempts_before_lock', value: '5', group: 'Security', updated_at: day(-30) },
      { id: 5, key: 'subscriptions.default_grace_days', value: '15', group: 'Subscriptions', updated_at: day(-30) },
      { id: 6, key: 'ai.provider', value: 'Pollinations (free model)', group: 'AI', updated_at: day(-30) },
      { id: 7, key: 'ai.default_daily_limit', value: '20', group: 'AI', updated_at: day(-30) },
      { id: 10, key: 'ai.enabled', value: 'true', group: 'AI', updated_at: day(-30) },
      { id: 11, key: 'ai.api_url', value: 'https://text.pollinations.ai/openai', group: 'AI', updated_at: day(-30) },
      { id: 12, key: 'ai.model', value: 'openai', group: 'AI', updated_at: day(-30) },
      { id: 13, key: 'ai.api_key', value: '', group: 'AI', updated_at: day(-30) },
      { id: 14, key: 'ai.share_student_data', value: 'true', group: 'AI', updated_at: day(-30) },
      { id: 8, key: 'storage.max_upload_mb', value: '50', group: 'Storage', updated_at: day(-30) },
      { id: 9, key: 'licenses.release_on_deactivate', value: 'true', group: 'Subscriptions', updated_at: day(-30) },
      { id: 15, key: 'branding.logo_text', value: 'Agnes CRT & LMS', group: 'Branding', updated_at: day(-30) },
      { id: 16, key: 'branding.tagline', value: 'Learn • Practice • Excel', group: 'Branding', updated_at: day(-30) },
      { id: 17, key: 'email.from_address', value: 'no-reply@agnesitsolutions.com', group: 'Email', updated_at: day(-30) },
      { id: 18, key: 'email.smtp_host', value: 'smtp.agnesitsolutions.com', group: 'Email', updated_at: day(-30) },
      { id: 19, key: 'integrations.sms_provider', value: 'Not configured', group: 'Integrations', updated_at: day(-30) },
      { id: 20, key: 'integrations.whatsapp_provider', value: 'Not configured', group: 'Integrations', updated_at: day(-30) },
      { id: 21, key: 'integrations.live_class_platform', value: 'Google Meet', group: 'Integrations', updated_at: day(-30) },
    ],
    backups: [{ id: 1, file: 'agnes_crt_' + date(-1) + '.sql.gz', size_mb: 48.2, created_at: day(-1, '02:00'), type: 'scheduled', status: 'completed' }, { id: 2, file: 'agnes_crt_' + date(-2) + '.sql.gz', size_mb: 47.9, created_at: day(-2, '02:00'), type: 'scheduled', status: 'completed' }],
    ai_usage: [
      { id: 1, college_id: 1, user_id: 100, feature: 'concept_explainer', prompt: 'Explain normalization', created_at: day(-1, '20:00') },
      { id: 2, college_id: 1, user_id: 20, feature: 'question_generator', prompt: 'Pandas basics, 1 MCQ', created_at: day(-2, '12:00') },
      { id: 3, college_id: 1, user_id: 22, feature: 'question_generator', prompt: 'Ratio, 1 MCQ', created_at: day(-2, '12:10') },
    ],
    training_groups: [{ id: 1, college_id: 1, name: 'TCS NQT Fast-track', description: 'Students preparing for TCS NQT across departments', student_ids: [100, 101, 102], status: 'active' }],
    trainer_attendance: [],
    lesson_progress: [1, 2, 3, 4, 5, 15, 16, 17, 18, 19, 20, 9, 10, 11].map((lessonId, i) => ({ id: i + 1, college_id: 1, student_id: 100, lesson_id: lessonId, completed_at: day(-10 + (i % 8)) })),
    bookmarks: [{ id: 1, college_id: 1, student_id: 100, lesson_id: 6, created_at: day(-3) }],
    discussions: [
      { id: 1, college_id: 1, course_id: 1, author: 'Kona Anand', author_id: 100, title: 'Difference between overloading and overriding?', body: 'I get confused about which one is compile-time.', created_at: day(-3, '19:00'),
        posts: [{ id: 1, author: 'Dr. Suresh Kumar', role: 'faculty', body: 'Overloading is resolved at compile time; overriding at run time through dynamic dispatch.', created_at: day(-2, '09:10') }] },
      { id: 2, college_id: 1, course_id: 2, author: 'P. Srujana', author_id: 101, title: 'Is BCNF always better than 3NF?', body: 'When should we stop at 3NF?', created_at: day(-1, '21:00'), posts: [] },
    ],
    audit: [
      { id: 4, college_id: 1, actor_id: 2, actor: 'Dr. Srinivas Rao', action: 'users.create', target: 'users#115', at: day(0, '09:42'), ip: '10.0.0.12' },
      { id: 3, college_id: 1, actor_id: 20, actor: 'Dr. Suresh Kumar', action: 'attendance.mark', target: 'sessions#9', at: day(-1, '11:05'), ip: '10.0.0.31' },
      { id: 2, college_id: null, actor_id: 1, actor: 'Agnes Super Admin', action: 'colleges.status.suspended', target: 'colleges#5', at: day(-25, '16:10'), ip: '10.0.0.4' },
      { id: 1, college_id: null, actor_id: 1, actor: 'Agnes Super Admin', action: 'auth.login', target: 'users#1', at: day(-25, '16:02'), ip: '10.0.0.4' },
    ],
  };
}
