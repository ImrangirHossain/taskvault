const express = require('express');
const mysql = require('mysql2/promise');
const crypto = require('crypto');
const path = require('path');

// ====== MySQL settings: change password to YOUR MySQL password ======
const useSSL = process.env.DB_SSL === 'true';
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 8889),
  user: process.env.DB_USER || 'root', password: process.env.DB_PASS ?? 'root',
  database: process.env.DB_NAME || 'taskvault',
  ssl: useSSL ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  waitForConnections: true, connectionLimit: useSSL ? 3 : 10, dateStrings: true
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const SECRET = process.env.SECRET || 'dev-secret-change-me';
const mac = p => crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
const sign = u => { const p = Buffer.from(JSON.stringify({ ...u, exp: Date.now() + 864e5 })).toString('base64url'); return p + '.' + mac(p); };
const verify = t => {
  const [p, sg] = String(t || '').split('.');
  if (!p || !sg || sg !== mac(p)) return null;
  const u = JSON.parse(Buffer.from(p, 'base64url').toString());
  return u.exp > Date.now() ? u : null;
};
const r = express.Router();

const wrap = fn => (req, res) => fn(req, res).catch(e => {
  console.error(e);
  res.status(e.code === 'ER_DUP_ENTRY' ? 409 : 500)
     .json({ error: e.code === 'ER_DUP_ENTRY' ? 'Already exists (duplicate)' : e.message });
});
const auth = (req, res, next) => {
  const u = verify((req.headers.authorization || '').replace('Bearer ', ''));
  if (!u) return res.status(401).json({ error: 'Please log in' });
  req.user = u; next();
};
const adminOnly = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Admin only' });

// ---------- Auth ----------
r.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await pool.query(
    'SELECT id,name,email,role FROM employees WHERE email=? AND password_hash=?', [email, sha(password || '')]);
  if (!rows.length) return res.status(401).json({ error: 'Wrong email or password' });
  const token = sign(rows[0]);
  res.json({ token, user: rows[0] });
}));
r.post('/logout', auth, (req, res) => res.json({ ok: true }));

// ---------- Dashboard ----------
r.get('/stats', auth, wrap(async (req, res) => {
  const mine = req.user.role === 'admin' ? '' : ' WHERE assigned_to=' + Number(req.user.id);
  const [[c]] = await pool.query(`SELECT
    COUNT(*) total, SUM(status='todo') todo, SUM(status='in_progress') in_progress,
    SUM(status='done') done, SUM(status<>'done' AND due_date<CURDATE()) overdue FROM tasks${mine}`);
  const [[e]] = await pool.query('SELECT COUNT(*) n FROM employees');
  const [[d]] = await pool.query('SELECT COUNT(*) n FROM departments');
  res.json({ ...c, employees: e.n, departments: d.n });
}));

// ---------- Departments ----------
r.get('/departments', auth, wrap(async (req, res) => {
  const [r] = await pool.query(`SELECT d.*, COUNT(e.id) employees FROM departments d
    LEFT JOIN employees e ON e.department_id=d.id GROUP BY d.id ORDER BY d.name`);
  res.json(r);
}));
r.post('/departments', auth, adminOnly, wrap(async (req, res) => {
  const [r] = await pool.query('INSERT INTO departments (name) VALUES (?)', [req.body.name]);
  res.json({ id: r.insertId });
}));
r.put('/departments/:id', auth, adminOnly, wrap(async (req, res) => {
  await pool.query('UPDATE departments SET name=? WHERE id=?', [req.body.name, req.params.id]); res.json({ ok: true });
}));
r.delete('/departments/:id', auth, adminOnly, wrap(async (req, res) => {
  await pool.query('DELETE FROM departments WHERE id=?', [req.params.id]); res.json({ ok: true });
}));

// ---------- Employees ----------
r.get('/employees', auth, wrap(async (req, res) => {
  const [r] = await pool.query(`SELECT e.id,e.name,e.email,e.role,e.position,e.phone,e.department_id,
    d.name department, e.joined_on FROM employees e LEFT JOIN departments d ON d.id=e.department_id ORDER BY e.name`);
  res.json(r);
}));
r.post('/employees', auth, adminOnly, wrap(async (req, res) => {
  const b = req.body;
  const [r] = await pool.query(
    'INSERT INTO employees (name,email,password_hash,role,position,phone,department_id) VALUES (?,?,?,?,?,?,?)',
    [b.name, b.email, sha(b.password || 'pass123'), b.role || 'employee', b.position, b.phone, b.department_id || null]);
  res.json({ id: r.insertId });
}));
r.put('/employees/:id', auth, adminOnly, wrap(async (req, res) => {
  const b = req.body;
  await pool.query('UPDATE employees SET name=?,email=?,role=?,position=?,phone=?,department_id=? WHERE id=?',
    [b.name, b.email, b.role, b.position, b.phone, b.department_id || null, req.params.id]);
  if (b.password) await pool.query('UPDATE employees SET password_hash=? WHERE id=?', [sha(b.password), req.params.id]);
  res.json({ ok: true });
}));
r.delete('/employees/:id', auth, adminOnly, wrap(async (req, res) => {
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: "You can't delete yourself" });
  await pool.query('DELETE FROM employees WHERE id=?', [req.params.id]); res.json({ ok: true });
}));

// ---------- Tasks ----------
r.get('/tasks', auth, wrap(async (req, res) => {
  const mine = req.user.role === 'admin' ? '' : 'WHERE t.assigned_to=' + Number(req.user.id);
  const [r] = await pool.query(`SELECT t.*, e.name assignee FROM tasks t
    LEFT JOIN employees e ON e.id=t.assigned_to ${mine} ORDER BY t.due_date`);
  res.json(r);
}));
r.post('/tasks', auth, adminOnly, wrap(async (req, res) => {
  const b = req.body;
  const [r] = await pool.query(
    'INSERT INTO tasks (title,description,assigned_to,created_by,priority,status,due_date) VALUES (?,?,?,?,?,?,?)',
    [b.title, b.description, b.assigned_to || null, req.user.id, b.priority || 'medium', b.status || 'todo', b.due_date || null]);
  res.json({ id: r.insertId });
}));
r.put('/tasks/:id', auth, adminOnly, wrap(async (req, res) => {
  const b = req.body;
  await pool.query('UPDATE tasks SET title=?,description=?,assigned_to=?,priority=?,status=?,due_date=? WHERE id=?',
    [b.title, b.description, b.assigned_to || null, b.priority, b.status, b.due_date || null, req.params.id]);
  res.json({ ok: true });
}));
// employees can change status of their own tasks
r.patch('/tasks/:id/status', auth, wrap(async (req, res) => {
  const own = req.user.role === 'admin' ? '' : ' AND assigned_to=' + Number(req.user.id);
  const [r] = await pool.query('UPDATE tasks SET status=? WHERE id=?' + own, [req.body.status, req.params.id]);
  if (!r.affectedRows) return res.status(403).json({ error: 'Not your task' });
  res.json({ ok: true });
}));
r.delete('/tasks/:id', auth, adminOnly, wrap(async (req, res) => {
  await pool.query('DELETE FROM tasks WHERE id=?', [req.params.id]); res.json({ ok: true });
}));

app.use('/api', r);
app.use('/.netlify/functions/api', r);
module.exports = app;
if (require.main === module)
  app.listen(process.env.PORT || 3000, () => console.log('TaskVault running -> http://localhost:3000'));
