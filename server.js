const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

// ─── JSON File Database ───────────────────────────────────────────────────────
const dataDir = path.join(process.env.APPDATA || process.env.HOME || __dirname, 'EduSmart');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const dbFile = path.join(dataDir, 'edusmart-data.json');
console.log('📁 Data saved at:', dbFile);

const defaultData = {
  // ── Departments ──
  departments: [
    { id: 'dept1', name: 'Computer Science', shortName: 'CS', icon: '💻', programs: ['prog1','prog2'] },
    { id: 'dept2', name: 'Business Administration', shortName: 'BBA', icon: '📊', programs: ['prog3'] },
    { id: 'dept3', name: 'Electrical Engineering', shortName: 'EE', icon: '⚡', programs: ['prog4'] },
  ],
  // ── Programs ──
  programs: [
    { id: 'prog1', dept_id: 'dept1', name: 'BS Computer Science', shortName: 'BSCS', totalSemesters: 8 },
    { id: 'prog2', dept_id: 'dept1', name: 'MS Computer Science', shortName: 'MSCS', totalSemesters: 4 },
    { id: 'prog3', dept_id: 'dept2', name: 'BBA', shortName: 'BBA', totalSemesters: 8 },
    { id: 'prog4', dept_id: 'dept3', name: 'BS Electrical Engineering', shortName: 'BSEE', totalSemesters: 8 },
  ],
  users: [
    { id: 'u0', name: 'Admin', email: 'admin@school.edu', password: 'admin123', role: 'admin', avatar: 'AD' },
    { id: 'u1', name: 'Dr. Sarah Ahmed', email: 'sarah@school.edu', password: 'teacher123', role: 'teacher', avatar: 'SA', subject: 'Mathematics', dept_id: 'dept1' },
    { id: 'u6', name: 'Mr. Bilal Raza', email: 'bilal@school.edu', password: 'teacher123', role: 'teacher', avatar: 'BR', subject: 'Physics', dept_id: 'dept3' },
    { id: 'u2', name: 'Ali Hassan', email: 'ali@student.edu', password: 'student123', role: 'student', avatar: 'AH', dept_id: 'dept1', program_id: 'prog1', semester: 1 },
    { id: 'u3', name: 'Fatima Khan', email: 'fatima@student.edu', password: 'student123', role: 'student', avatar: 'FK', dept_id: 'dept1', program_id: 'prog1', semester: 1 },
    { id: 'u4', name: 'Omar Sheikh', email: 'omar@student.edu', password: 'student123', role: 'student', avatar: 'OS', dept_id: 'dept1', program_id: 'prog1', semester: 3 },
    { id: 'u5', name: 'Zara Malik', email: 'zara@student.edu', password: 'student123', role: 'student', avatar: 'ZM', dept_id: 'dept2', program_id: 'prog3', semester: 2 },
  ],
  classes: [
    { id: 'c1', name: 'Programming Fundamentals', teacher_id: 'u1', dept_id: 'dept1', program_id: 'prog1', semester: 1, room: 'CS-101', schedule: 'Mon/Wed/Fri 9:00 AM', color: '#6366f1', students: ['u2','u3'], joinCode: 'CS1001' },
    { id: 'c2', name: 'Calculus I', teacher_id: 'u1', dept_id: 'dept1', program_id: 'prog1', semester: 1, room: 'CS-102', schedule: 'Tue/Thu 10:30 AM', color: '#0ea5e9', students: ['u2','u3'], joinCode: 'CA1001' },
    { id: 'c3', name: 'Data Structures', teacher_id: 'u1', dept_id: 'dept1', program_id: 'prog1', semester: 3, room: 'CS-201', schedule: 'Mon/Wed 2:00 PM', color: '#10b981', students: ['u4'], joinCode: 'DS3001' },
  ],
  assignments: [
    { id: 'a1', class_id: 'c1', title: 'Hello World Program', description: 'Write a basic C++ program', due_date: '2026-03-20', points: 100, status: 'active', submissions: [], created_at: new Date().toISOString() },
    { id: 'a2', class_id: 'c2', title: 'Limits & Derivatives', description: 'Solve problems 1-15 from Chapter 3', due_date: '2026-03-22', points: 150, status: 'active', submissions: [], created_at: new Date().toISOString() },
  ],
  grades: [
    { id: 'g1', student_id: 'u2', assignment_id: 'a1', class_id: 'c1', score: 92, max_score: 100, feedback: 'Excellent work!' },
    { id: 'g2', student_id: 'u3', assignment_id: 'a1', class_id: 'c1', score: 87, max_score: 100, feedback: 'Good job!' },
  ],
  attendance: [
    { id: 'att1', class_id: 'c1', student_id: 'u2', date: '2026-03-01', status: 'present' },
    { id: 'att2', class_id: 'c1', student_id: 'u3', date: '2026-03-01', status: 'present' },
  ],
  announcements: [
    { id: 'an1', class_id: 'c1', author_id: 'u1', title: 'Welcome to Semester 1!', body: 'Welcome everyone to Programming Fundamentals. Please check the resources tab for course outline.', pinned: true, created_at: new Date().toISOString() },
  ],
  messages: [],
  resources: [
    { id: 'r1', class_id: 'c1', name: 'C++ Course Outline.pdf', type: 'pdf', uploaded_by: 'u1', uploaded_at: new Date().toISOString() },
  ],
  quizzes: [],
};

// ─── Save helper (defined FIRST so it's available during load) ────────────────
let data;

const saveData = () => {
  try {
    const json = JSON.stringify(data, null, 2);
    fs.writeFileSync(dbFile, json, { encoding: 'utf8', flag: 'w' });
    // Verify write was successful
    const verify = fs.readFileSync(dbFile, 'utf8');
    if (verify.length < 10) console.error('⚠️ Save may have failed - file too small!');
  } catch(e) {
    console.error('❌ Save error:', e.message);
    // Try backup location
    try {
      fs.writeFileSync(path.join(__dirname, 'edusmart-backup.json'), JSON.stringify(data, null, 2));
      console.log('✅ Saved to backup location');
    } catch(e2) { console.error('❌ Backup save also failed:', e2.message); }
  }
};

// Load or create database
try {
  if (fs.existsSync(dbFile)) {
    data = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    // Merge any missing keys from defaultData (never overwrite existing user data)
    for (const key of Object.keys(defaultData)) {
      if (!data[key]) data[key] = defaultData[key];
    }
    // Ensure new collections exist in old databases
    if (!data.departments) data.departments = defaultData.departments;
    if (!data.programs) data.programs = defaultData.programs;
    saveData(); // now safe — saveData is defined above
    console.log('✅ Existing data loaded! Users:', data.users.length);
  } else {
    data = defaultData;
    saveData();
    console.log('✅ Fresh database created!');
  }
} catch(e) {
  console.error('❌ DB load error:', e.message);
  // Try to recover from backup
  const backupFile = path.join(__dirname, 'edusmart-backup.json');
  if (fs.existsSync(backupFile)) {
    try {
      data = JSON.parse(fs.readFileSync(backupFile, 'utf8'));
      console.log('✅ Recovered from backup! Users:', data.users.length);
      saveData(); // restore main file
    } catch(e2) {
      data = JSON.parse(JSON.stringify(defaultData));
      console.log('⚠️ Using default data');
    }
  } else {
    data = JSON.parse(JSON.stringify(defaultData));
    saveData();
    console.log('⚠️ Fresh start with default data');
  }
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const emailLower = (email || '').toLowerCase().trim();
  const user = data.users.find(u => u.email.toLowerCase() === emailLower && u.password === password);
  if (!user) return res.status(401).json({ error: 'Invalid email or password!' });
  const { password: _, ...safeUser } = user;
  res.json({ token: `token_${user.id}_${Date.now()}`, user: safeUser });
});

app.post('/api/auth/register', (req, res) => {
  const { name, password, role, avatar, dept_id, program_id, semester, securityQuestion, securityAnswer } = req.body;
  const email = (req.body.email || '').toLowerCase().trim();
  if (!email || !password || !name) return res.status(400).json({ error: 'All fields are required!' });
  if (data.users.find(u => u.email.toLowerCase() === email)) return res.status(400).json({ error: 'This email is already registered! Please use a different email.' });
  if (!securityQuestion || !securityAnswer) return res.status(400).json({ error: 'Security question and answer are required!' });
  const newUser = { id: uuidv4(), name, email, password, role, avatar: avatar || name.charAt(0).toUpperCase(), securityQuestion, securityAnswer: securityAnswer.toLowerCase().trim(),
    ...(role === 'student' ? { dept_id: dept_id || null, program_id: program_id || null, semester: semester || 1 } : { dept_id: dept_id || null })
  };
  data.users.push(newUser);
  saveData();
  console.log(`✅ New user saved: ${newUser.email} | Total users: ${data.users.length}`);
  // Verify user is in data
  const saved = data.users.find(u => u.email === newUser.email);
  if (!saved) {
    console.error('❌ User was not saved properly!');
    return res.status(500).json({ error: 'Account creation failed - please try again!' });
  }
  const { password: _, ...safeUser } = newUser;
  res.json({ success: true, user: safeUser });
});

// ─── Forgot Password ──────────────────────────────────────────────────────────
app.post('/api/auth/forgot-verify', (req, res) => {
  const email = (req.body.email || '').toLowerCase().trim();
  const name = (req.body.name || '').trim().toLowerCase();
  const user = data.users.find(u =>
    u.email.toLowerCase() === email &&
    u.name.trim().toLowerCase() === name
  );
  if (!user) return res.status(404).json({ error: 'No account found with this name and email combination!' });
  res.json({ verified: true });
});

app.post('/api/auth/forgot-reset', (req, res) => {
  const email = (req.body.email || '').toLowerCase().trim();
  const name = (req.body.name || '').trim().toLowerCase();
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters!' });
  const user = data.users.find(u =>
    u.email.toLowerCase() === email &&
    u.name.trim().toLowerCase() === name
  );
  if (!user) return res.status(404).json({ error: 'Verification failed! Name and email do not match.' });
  user.password = newPassword;
  saveData();
  res.json({ success: true });
});

// ─── FORGOT PASSWORD ─────────────────────────────────────────────────────────
app.post('/api/auth/forgot-password', (req, res) => {
  const email = (req.body.email || '').toLowerCase().trim();
  const { securityAnswer, newPassword } = req.body;
  const user = data.users.find(u => u.email.toLowerCase() === email);
  if (!user) return res.status(404).json({ error: 'No account found with this email!' });
  if (!user.securityQuestion) return res.status(400).json({ error: 'No security question set for this account! Please contact admin.' });
  if ((user.securityAnswer || '').toLowerCase().trim() !== (securityAnswer || '').toLowerCase().trim()) {
    return res.status(400).json({ error: 'Incorrect answer! Please try again.' });
  }
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters!' });
  user.password = newPassword;
  saveData();
  res.json({ success: true, message: 'Password reset successfully!' });
});

// Get security question for an email
app.post('/api/auth/get-question', (req, res) => {
  const email = (req.body.email || '').toLowerCase().trim();
  const user = data.users.find(u => u.email.toLowerCase() === email);
  if (!user) return res.status(404).json({ error: 'No account found with this email!' });
  if (!user.securityQuestion) return res.status(400).json({ error: 'No security question set for this account!' });
  res.json({ question: user.securityQuestion });
});

app.get('/api/auth/me', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token' });
  const userId = token.split('_')[1];
  const user = data.users.find(u => u.id === userId);
  if (!user) return res.status(401).json({ error: 'Invalid token' });
  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

// ─── DEPARTMENTS ──────────────────────────────────────────────────────────────
app.get('/api/departments', (req, res) => res.json(data.departments || []));

app.post('/api/departments', (req, res) => {
  const { name, shortName, icon } = req.body;
  const dept = { id: uuidv4(), name, shortName, icon: icon || '🏫', programs: [] };
  if (!data.departments) data.departments = [];
  data.departments.push(dept);
  saveData();
  res.json(dept);
});

app.put('/api/departments/:id', (req, res) => {
  const idx = data.departments.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.departments[idx] = { ...data.departments[idx], ...req.body };
  saveData();
  res.json(data.departments[idx]);
});

app.delete('/api/departments/:id', (req, res) => {
  const userId = req.headers.authorization?.replace('Bearer ', '').split('_')[1];
  const user = data.users.find(u => u.id === userId);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Only admin can delete departments!' });
  data.departments = data.departments.filter(d => d.id !== req.params.id);
  saveData();
  res.json({ success: true });
});

// ─── PROGRAMS ─────────────────────────────────────────────────────────────────
app.get('/api/programs', (req, res) => {
  const { deptId } = req.query;
  let programs = data.programs || [];
  if (deptId) programs = programs.filter(p => p.dept_id === deptId);
  res.json(programs);
});

app.post('/api/programs', (req, res) => {
  const { name, shortName, dept_id, totalSemesters } = req.body;
  const prog = { id: uuidv4(), name, shortName, dept_id, totalSemesters: totalSemesters || 8 };
  if (!data.programs) data.programs = [];
  data.programs.push(prog);
  // Add to dept
  const dept = data.departments.find(d => d.id === dept_id);
  if (dept) { if (!dept.programs) dept.programs = []; dept.programs.push(prog.id); }
  saveData();
  res.json(prog);
});

app.put('/api/programs/:id', (req, res) => {
  const idx = data.programs.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.programs[idx] = { ...data.programs[idx], ...req.body };
  saveData();
  res.json(data.programs[idx]);
});

app.delete('/api/programs/:id', (req, res) => {
  const userId = req.headers.authorization?.replace('Bearer ', '').split('_')[1];
  const user = data.users.find(u => u.id === userId);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Only admin can delete programs!' });
  data.programs = data.programs.filter(p => p.id !== req.params.id);
  saveData();
  res.json({ success: true });
});

// ─── USERS ────────────────────────────────────────────────────────────────────
app.get('/api/users', (req, res) => res.json(data.users.map(({ password, ...u }) => u)));

app.put('/api/users/:id', (req, res) => {
  const idx = data.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const { password, ...updates } = req.body;
  data.users[idx] = { ...data.users[idx], ...updates };
  saveData();
  const { password: _, ...safeUser } = data.users[idx];
  res.json(safeUser);
});

app.put('/api/users/:id/password', (req, res) => {
  const user = data.users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  if (user.password !== req.body.currentPassword) return res.status(400).json({ error: 'Incorrect current password!' });
  user.password = req.body.newPassword;
  saveData();
  res.json({ success: true });
});

// ─── CLASSES ──────────────────────────────────────────────────────────────────
// Join by code — MUST be before /:id routes
app.post('/api/classes/join', (req, res) => {
  const { joinCode, studentId } = req.body;
  if (!joinCode || !studentId) return res.status(400).json({ error: 'Join code and student ID required!' });
  const cls = data.classes.find(c => c.joinCode === joinCode.toUpperCase().trim());
  if (!cls) return res.status(404).json({ error: 'Invalid join code! Please check the code and try again.' });
  if (!cls.students) cls.students = [];
  if (cls.students.includes(studentId)) return res.status(400).json({ error: 'Already enrolled in this class!' });
  cls.students.push(studentId);
  saveData();
  res.json({ success: true, class: cls });
});

app.get('/api/classes', (req, res) => {
  const { userId, role, deptId, programId, semester } = req.query;
  let classes = data.classes;
  if (userId) {
    classes = role === 'teacher'
      ? classes.filter(c => c.teacher_id === userId)
      : classes.filter(c => (c.students || []).includes(userId));
  }
  if (deptId) classes = classes.filter(c => c.dept_id === deptId);
  if (programId) classes = classes.filter(c => c.program_id === programId);
  if (semester) classes = classes.filter(c => String(c.semester) === String(semester));
  res.json(classes);
});

app.get('/api/classes/:id', (req, res) => {
  const cls = data.classes.find(c => c.id === req.params.id);
  if (!cls) return res.status(404).json({ error: 'Not found' });
  const teacher = data.users.find(u => u.id === cls.teacher_id);
  const { password: _, ...safeTeacher } = teacher || {};
  const studentObjs = data.users.filter(u => (cls.students || []).includes(u.id)).map(({ password, ...u }) => u);
  const dept = data.departments?.find(d => d.id === cls.dept_id);
  const program = data.programs?.find(p => p.id === cls.program_id);
  res.json({ ...cls, teacherObj: safeTeacher, studentObjs, dept, program });
});

app.post('/api/classes', (req, res) => {
  const { name, teacher_id, teacher, grade, room, schedule, color, students, dept_id, program_id, semester } = req.body;
  const id = uuidv4();
  const joinCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  const newClass = { id, name, teacher_id: teacher_id || teacher, grade, room, schedule, color: color || '#6366f1', students: students || [], joinCode, dept_id: dept_id || null, program_id: program_id || null, semester: semester || null, created_at: new Date().toISOString() };
  data.classes.push(newClass);
  saveData();
  res.json(newClass);
});

app.put('/api/classes/:id', (req, res) => {
  const idx = data.classes.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.classes[idx] = { ...data.classes[idx], ...req.body };
  saveData();
  res.json(data.classes[idx]);
});

app.delete('/api/classes/:id', (req, res) => {
  const userId = req.headers.authorization?.replace('Bearer ', '').split('_')[1];
  const cls = data.classes.find(c => c.id === req.params.id);
  if (!cls) return res.status(404).json({ error: 'Not found' });
  const user = data.users.find(u => u.id === userId);
  if (!user) return res.status(403).json({ error: 'Unauthorized' });
  if (user.role !== 'admin' && cls.teacher_id !== userId) return res.status(403).json({ error: 'You can only delete your own classes!' });
  data.classes = data.classes.filter(c => c.id !== req.params.id);
  saveData();
  res.json({ success: true });
});



app.post('/api/classes/:id/enroll', (req, res) => {
  const cls = data.classes.find(c => c.id === req.params.id);
  if (!cls) return res.status(404).json({ error: 'Not found' });
  if (!cls.students) cls.students = [];
  if (!cls.students.includes(req.body.studentId)) cls.students.push(req.body.studentId);
  saveData();
  res.json({ success: true });
});

app.delete('/api/classes/:id/students/:studentId', (req, res) => {
  const cls = data.classes.find(c => c.id === req.params.id);
  if (!cls) return res.status(404).json({ error: 'Not found' });
  cls.students = (cls.students || []).filter(s => s !== req.params.studentId);
  saveData();
  res.json({ success: true });
});

// ─── ASSIGNMENTS ──────────────────────────────────────────────────────────────
app.get('/api/assignments', (req, res) => {
  const { classId, userId, role } = req.query;
  let assignments = data.assignments;
  if (classId) assignments = assignments.filter(a => a.class_id === classId);
  if (userId && role === 'student') {
    const studentClasses = data.classes.filter(c => (c.students || []).includes(userId)).map(c => c.id);
    assignments = assignments.filter(a => studentClasses.includes(a.class_id));
  } else if (userId && role === 'teacher') {
    const teacherClasses = data.classes.filter(c => c.teacher_id === userId).map(c => c.id);
    assignments = assignments.filter(a => teacherClasses.includes(a.class_id));
  }
  res.json(assignments);
});

app.post('/api/assignments', (req, res) => {
  const assignment = { id: uuidv4(), ...req.body, submissions: [], created_at: new Date().toISOString() };
  data.assignments.push(assignment);
  saveData();
  res.json(assignment);
});

app.put('/api/assignments/:id', (req, res) => {
  const idx = data.assignments.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.assignments[idx] = { ...data.assignments[idx], ...req.body };
  saveData();
  res.json(data.assignments[idx]);
});

app.delete('/api/assignments/:id', (req, res) => {
  data.assignments = data.assignments.filter(a => a.id !== req.params.id);
  saveData();
  res.json({ success: true });
});

app.post('/api/assignments/:id/submit', (req, res) => {
  const assignment = data.assignments.find(a => a.id === req.params.id);
  if (!assignment) return res.status(404).json({ error: 'Not found' });
  if (!assignment.submissions) assignment.submissions = [];
  const existing = assignment.submissions.findIndex(s => s.student_id === req.body.student_id);
  if (existing >= 0) assignment.submissions[existing] = { ...req.body, submitted_at: new Date().toISOString() };
  else assignment.submissions.push({ ...req.body, submitted_at: new Date().toISOString() });
  saveData();
  res.json({ success: true });
});

// ─── GRADES ───────────────────────────────────────────────────────────────────
app.get('/api/grades', (req, res) => {
  const { studentId, classId } = req.query;
  let grades = data.grades;
  if (studentId) grades = grades.filter(g => g.student_id === studentId);
  if (classId) grades = grades.filter(g => g.class_id === classId);
  res.json(grades);
});

app.post('/api/grades', (req, res) => {
  const existing = data.grades.findIndex(g => g.student_id === req.body.student_id && g.assignment_id === req.body.assignment_id);
  if (existing >= 0) { data.grades[existing] = { ...data.grades[existing], ...req.body }; saveData(); return res.json(data.grades[existing]); }
  const grade = { id: uuidv4(), ...req.body, created_at: new Date().toISOString() };
  data.grades.push(grade);
  saveData();
  res.json(grade);
});

// ─── ATTENDANCE ───────────────────────────────────────────────────────────────
app.get('/api/attendance', (req, res) => {
  const { classId, studentId, date } = req.query;
  let att = data.attendance;
  if (classId) att = att.filter(a => a.class_id === classId);
  if (studentId) att = att.filter(a => a.student_id === studentId);
  if (date) att = att.filter(a => a.date === date);
  res.json(att);
});

app.post('/api/attendance', (req, res) => {
  const { class_id, date, records } = req.body;
  data.attendance = data.attendance.filter(a => !(a.class_id === class_id && a.date === date));
  const newRecords = records.map(r => ({ id: uuidv4(), class_id, date, student_id: r.student_id, status: r.status }));
  data.attendance.push(...newRecords);
  saveData();
  res.json({ success: true });
});

app.get('/api/attendance/stats/:classId', (req, res) => {
  const att = data.attendance.filter(a => a.class_id === req.params.classId);
  const stats = {};
  att.forEach(a => {
    if (!stats[a.student_id]) stats[a.student_id] = { present: 0, absent: 0, late: 0 };
    stats[a.student_id][a.status] = (stats[a.student_id][a.status] || 0) + 1;
  });
  res.json(stats);
});

// ─── ANNOUNCEMENTS ────────────────────────────────────────────────────────────
app.get('/api/announcements', (req, res) => {
  const { classId } = req.query;
  let ann = data.announcements;
  if (classId) ann = ann.filter(a => a.class_id === classId);
  res.json(ann);
});

app.post('/api/announcements', (req, res) => {
  const ann = { id: uuidv4(), ...req.body, created_at: new Date().toISOString() };
  data.announcements.push(ann);
  saveData();
  res.json(ann);
});

// ─── MESSAGES ─────────────────────────────────────────────────────────────────
app.get('/api/messages', (req, res) => {
  const { classId } = req.query;
  let msgs = data.messages;
  if (classId) msgs = msgs.filter(m => m.class_id === classId);
  const withUsers = msgs.map(m => {
    const user = data.users.find(u => u.id === m.user_id);
    return { ...m, user: user ? { id: user.id, name: user.name, avatar: user.avatar } : null };
  });
  res.json(withUsers);
});

app.post('/api/messages', (req, res) => {
  const msg = { id: uuidv4(), ...req.body, timestamp: new Date().toISOString() };
  data.messages.push(msg);
  saveData();
  const user = data.users.find(u => u.id === msg.user_id);
  const fullMsg = { ...msg, user: user ? { id: user.id, name: user.name, avatar: user.avatar } : null };
  io.to(msg.class_id).emit('message', fullMsg);
  res.json(fullMsg);
});

// ─── RESOURCES ────────────────────────────────────────────────────────────────
app.get('/api/resources', (req, res) => {
  const { classId } = req.query;
  let res2 = data.resources;
  if (classId) res2 = res2.filter(r => r.class_id === classId);
  res.json(res2);
});

app.post('/api/resources', (req, res) => {
  const resource = { id: uuidv4(), ...req.body, uploaded_at: new Date().toISOString() };
  data.resources.push(resource);
  saveData();
  res.json(resource);
});

// ─── QUIZZES ──────────────────────────────────────────────────────────────────
app.get('/api/quizzes', (req, res) => {
  const { classId } = req.query;
  let quizzes = data.quizzes || [];
  if (classId) quizzes = quizzes.filter(q => q.class_id === classId);
  res.json(quizzes);
});

app.post('/api/quizzes', (req, res) => {
  const quiz = { id: uuidv4(), ...req.body, created_at: new Date().toISOString() };
  if (!data.quizzes) data.quizzes = [];
  data.quizzes.push(quiz);
  saveData();
  res.json(quiz);
});

// ─── DASHBOARD STATS ──────────────────────────────────────────────────────────
app.get('/api/dashboard/stats', (req, res) => {
  const { userId, role } = req.query;
  if (role === 'teacher') {
    const myClasses = data.classes.filter(c => c.teacher_id === userId);
    const studentIds = [...new Set(myClasses.flatMap(c => c.students || []))];
    const myAssignments = data.assignments.filter(a => myClasses.map(c=>c.id).includes(a.class_id));
    res.json({ classes: myClasses.length, students: studentIds.length, assignments: myAssignments.length, attendance: 0 });
  } else {
    const myClasses = data.classes.filter(c => (c.students||[]).includes(userId));
    const myAtt = data.attendance.filter(a => a.student_id === userId && a.status === 'present');
    const totalAtt = data.attendance.filter(a => a.student_id === userId);
    res.json({ classes: myClasses.length, assignments: data.assignments.filter(a => myClasses.map(c=>c.id).includes(a.class_id)).length, attendance: totalAtt.length > 0 ? Math.round((myAtt.length / totalAtt.length) * 100) : 0 });
  }
});


// ─── RESULTS (Semester wise) ──────────────────────────────────────────────────
app.get('/api/results', (req, res) => {
  const { studentId, programId, semester, classId } = req.query;
  let results = data.results || [];
  if (studentId) results = results.filter(r => r.student_id === studentId);
  if (programId) results = results.filter(r => r.program_id === programId);
  if (semester) results = results.filter(r => String(r.semester) === String(semester));
  if (classId) results = results.filter(r => r.class_id === classId);
  res.json(results);
});

app.post('/api/results', (req, res) => {
  if (!data.results) data.results = [];
  const result = { id: uuidv4(), ...req.body, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
  data.results.push(result);
  saveData();
  res.json(result);
});

// ─── Bulk Results Upload ─────────────────────────────────────────────────────
app.post('/api/results/bulk', (req, res) => {
  if (!data.results) data.results = [];
  const rows = req.body.results;
  if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ error: 'No results provided' });
  const inserted = [];
  const errors = [];
  rows.forEach((row, i) => {
    if (!row.student_name && !row.student_id) { errors.push(`Row ${i+1}: missing student_name`); return; }
    if (!row.subject)        { errors.push(`Row ${i+1}: missing subject`); return; }
    if (!row.obtained_marks) { errors.push(`Row ${i+1}: missing obtained_marks`); return; }
    if (!row.total_marks)    { errors.push(`Row ${i+1}: missing total_marks`); return; }
    let student_id = row.student_id;
    if (!student_id && row.student_name) {
      const u = (data.users || []).find(u => u.name.toLowerCase() === row.student_name.trim().toLowerCase() && u.role === 'student');
      if (!u) { errors.push(`Row ${i+1}: student not found (${row.student_name})`); return; }
      student_id = u.id;
    }
    const pct = (Number(row.obtained_marks) / Number(row.total_marks)) * 100;
    const grade = pct>=90?'A+':pct>=80?'A':pct>=70?'B':pct>=60?'C':pct>=50?'D':'F';
    const result = {
      id: require('crypto').randomUUID ? require('crypto').randomUUID() : Math.random().toString(36).slice(2),
      student_id, subject: row.subject, total_marks: row.total_marks,
      obtained_marks: row.obtained_marks, grade: row.grade || grade,
      cgpa: row.cgpa || '', semester: row.semester || '',
      program_id: row.program_id || '', remarks: row.remarks || '',
      teacher_id: row.teacher_id || '', created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    };
    data.results.push(result);
    inserted.push(result);
  });
  saveData();
  res.json({ inserted: inserted.length, errors });
});

app.put('/api/results/:id', (req, res) => {
  if (!data.results) data.results = [];
  const idx = data.results.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.results[idx] = { ...data.results[idx], ...req.body, updated_at: new Date().toISOString() };
  saveData();
  res.json(data.results[idx]);
});

app.delete('/api/results/:id', (req, res) => {
  if (!data.results) data.results = [];
  data.results = data.results.filter(r => r.id !== req.params.id);
  saveData();
  res.json({ success: true });
});

// ─── MEETINGS ─────────────────────────────────────────────────────────────────
app.get('/api/meetings', (req, res) => {
  const { type } = req.query; // type: hod | class
  let meetings = data.meetings_room || [];
  if (type) meetings = meetings.filter(m => m.type === type);
  res.json(meetings);
});

app.post('/api/meetings', (req, res) => {
  if (!data.meetings_room) data.meetings_room = [];
  const meeting = { id: uuidv4(), ...req.body, created_at: new Date().toISOString() };
  data.meetings_room.push(meeting);
  saveData();
  res.json(meeting);
});

app.put('/api/meetings/:id', (req, res) => {
  if (!data.meetings_room) data.meetings_room = [];
  const idx = data.meetings_room.findIndex(m => m.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.meetings_room[idx] = { ...data.meetings_room[idx], ...req.body };
  saveData();
  res.json(data.meetings_room[idx]);
});

app.delete('/api/meetings/:id', (req, res) => {
  if (!data.meetings_room) data.meetings_room = [];
  data.meetings_room = data.meetings_room.filter(m => m.id !== req.params.id);
  saveData();
  res.json({ success: true });
});

// ─── Socket.IO ────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  socket.on('join-class', (classId) => socket.join(classId));
  socket.on('leave-class', (classId) => socket.leave(classId));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`✅ SAP Server running on port ${PORT}`));