import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { portalQuery, portalExecute } from '../config/portalDb.js';
import { Subscription } from '../db.js';
import { PLAN_FEATURES, getUserSubscription } from '../middleware/subscription.js';
import { getJwtSecret } from '../utils/jwtSecret.js';
import { encrypt, decrypt } from '../utils/encryption.js';

const router = Router();
const JWT_SECRET = getJwtSecret();

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const getTodayStr = () => { const n = new Date(); const ist = new Date(n.getTime() + (5.5 * 60 * 60 * 1000)); return ist.toISOString().split('T')[0]; };
const getTimeStr = () => { const n = new Date(); const ist = new Date(n.getTime() + (5.5 * 60 * 60 * 1000)); return `${String(ist.getUTCHours()).padStart(2, '0')}:${String(ist.getUTCMinutes()).padStart(2, '0')}`; };
const getAttendanceStatus = (t) => {
  const [h, m] = t.split(':').map(Number);
  const mins = h * 60 + m;
  if (mins < 600) return 'TooEarly';
  if (mins <= 610) return 'Present';
  if (mins <= 630) return 'Late';
  if (mins >= 840 && mins <= 850) return 'HalfDay';
  return 'Blocked';
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const makeAvatar = (name) => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ msg: 'No token' });
  try { 
    req.user = jwt.verify(token, JWT_SECRET); 
    if (!req.user.tenantId) {
      req.user.tenantId = req.user.id;
    }
    next(); 
  }
  catch { res.status(401).json({ msg: 'Invalid token' }); }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
  next();
};

// ─── SUBSCRIPTION CHECK MIDDLEWARE ───────────────────────────────────────────
// Validates that the tenant (portal admin's company) has an active subscription.
// Uses tenantId from the JWT to look up the subscription.
const subscriptionCheck = async (req, res, next) => {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) return res.status(401).json({ msg: 'Missing tenant context.' });

    // tenantId in portal = userId in main Subscriptions table
    const sub = await getUserSubscription(tenantId);

    if (!sub) {
      return res.status(403).json({ 
        msg: 'No active subscription found. Please subscribe to use the portal.',
        code: 'SUBSCRIPTION_REQUIRED'
      });
    }

    if (!['active', 'trial'].includes(sub.status) || (sub.expiryDate && new Date(sub.expiryDate) <= new Date())) {
      return res.status(403).json({
        msg: 'Your subscription has expired. Please renew to continue using the portal.',
        code: 'SUBSCRIPTION_EXPIRED'
      });
    }

    req.tenantSubscription = sub;
    next();
  } catch (err) {
    console.error('❌ Portal subscription check error:', err);
    res.status(500).json({ msg: 'Subscription validation failed.' });
  }
};

// ─── EMPLOYEE LIMIT CHECK ────────────────────────────────────────────────────
const checkPortalEmployeeLimit = async (req, res, next) => {
  try {
    const sub = req.tenantSubscription;
    if (!sub) return res.status(403).json({ msg: 'No active subscription.' });

    const features = PLAN_FEATURES[sub.planType] || PLAN_FEATURES.starter;
    const limit = features.employeeLimit;

    // -1 = unlimited
    if (limit === -1) return next();

    const result = await portalQuery(
      'SELECT COUNT(*) as count FROM portal_users WHERE role=$1 AND "tenantId"=$2 AND status!=$3',
      ['employee', req.user.tenantId, 'fired']
    );
    const currentCount = parseInt(result.rows[0]?.count || 0, 10);

    if (currentCount >= limit) {
      return res.status(403).json({
        msg: `Employee limit reached. Your ${sub.planName} plan allows a maximum of ${limit} employees. Please upgrade your plan to add more.`,
        code: 'EMPLOYEE_LIMIT_REACHED',
        limit,
        current: currentCount,
      });
    }

    next();
  } catch (err) {
    console.error('❌ Employee limit check error:', err);
    res.status(500).json({ msg: 'Employee limit check failed.' });
  }
};

// ─── AUTH SYNC BRIDGE ──────────────────────────────────────────────────────────
// Updates the landing page dashboard info when portal admin changes profile
const syncToLandingPage = async (portalId, data) => {
    try {
        // Find subscription associated with this portal admin email
        const sub = await Subscription.findOne({ where: { portalEmail: portalId } });
        if (sub) {
            await sub.update(data);
        }
    } catch (e) { console.error('Sync to landing page failed:', e.message); }
};

// Simple ID Generator
// Already declared above at line 22

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

router.post('/auth/employee-login', async (req, res) => {
  try {
    const { id, password, deviceId } = req.body;
    const r = await portalQuery('SELECT * FROM portal_users WHERE id=$1 AND role=$2', [id, 'employee']);
    const user = r.rows[0];
    if (!user) return res.status(400).json({ msg: 'Invalid Employee ID or password' });
    if (user.status === 'fired') return res.status(403).json({ msg: 'FIRED' });
    if (!bcrypt.compareSync(password, user.password)) return res.status(400).json({ msg: 'Invalid Employee ID or password' });
    if (user.deviceId && deviceId && user.deviceId !== deviceId) return res.status(403).json({ msg: 'DEVICE_BLOCKED' });
    if (!user.deviceId && deviceId) await portalExecute('UPDATE portal_users SET "deviceId"=$1 WHERE id=$2', [deviceId, user.id]);
    const token = jwt.sign({ id: user.id, role: user.role, tenantId: user.tenantId }, JWT_SECRET, { expiresIn: '8h' });
    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.post('/auth/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const r = await portalQuery('SELECT * FROM portal_users WHERE email=$1 AND role=$2', [email, 'admin']);
    const user = r.rows[0];
    if (!user || !bcrypt.compareSync(password, user.password)) return res.status(400).json({ msg: 'Invalid email or password' });
    const token = jwt.sign({ id: user.id, role: user.role, tenantId: user.tenantId }, JWT_SECRET, { expiresIn: '8h' });
    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/auth/change-password', auth, adminOnly, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const r = await portalQuery('SELECT * FROM portal_users WHERE id=$1', [req.user.id]);
    if (!bcrypt.compareSync(currentPassword, r.rows[0].password)) return res.status(400).json({ msg: 'Incorrect current password' });
    const hashed = bcrypt.hashSync(newPassword, 10);
    await portalExecute('UPDATE portal_users SET password=$1 WHERE id=$2', [hashed, req.user.id]);
    
    // Sync to landing page dashboard
    await syncToLandingPage(r.rows[0].email, { portalPassword: newPassword });
    
    res.json({ msg: 'Password changed successfully' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/auth/change-email', auth, adminOnly, async (req, res) => {
  try {
    const { newEmail, password } = req.body;
    const r = await portalQuery('SELECT * FROM portal_users WHERE id=$1', [req.user.id]);
    if (!bcrypt.compareSync(password, r.rows[0].password)) return res.status(400).json({ msg: 'Incorrect password.' });
    const oldEmail = r.rows[0].email;
    await portalExecute('UPDATE portal_users SET email=$1 WHERE id=$2', [newEmail.trim(), req.user.id]);
    
    // Sync to landing page dashboard
    await syncToLandingPage(oldEmail, { portalEmail: newEmail.trim() });
    
    res.json({ msg: 'Email updated successfully.', email: newEmail.trim() });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/auth/change-name', auth, adminOnly, async (req, res) => {
    try {
      const { newName } = req.body;
      const avatar = makeAvatar(newName);
      await portalExecute('UPDATE portal_users SET name=$1, avatar=$2 WHERE id=$3 AND "tenantId"=$4', [newName.trim(), avatar, req.user.id, req.user.tenantId]);
      res.json({ msg: 'Name updated successfully.', name: newName.trim(), avatar });
    } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/auth/change-photo', auth, adminOnly, async (req, res) => {
    try {
      const { photo } = req.body;
      await portalExecute('UPDATE portal_users SET photo=$1 WHERE id=$2 AND "tenantId"=$3', [photo, req.user.id, req.user.tenantId]);
      res.json({ msg: 'Photo updated successfully.', photo });
    } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/auth/employees/:id/password', auth, adminOnly, async (req, res) => {
    try {
      const { password } = req.body;
      const hashed = bcrypt.hashSync(password, 10);
      const encPass = encrypt(password);
      await portalExecute('UPDATE portal_users SET password=$1, "plainPassword"=$2 WHERE id=$3', [hashed, encPass, req.params.id]);
      res.json({ msg: 'Password updated successfully' });
    } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/auth/employees/:id/reset-device', auth, adminOnly, async (req, res) => {
    try {
      await portalExecute('UPDATE portal_users SET "deviceId"=NULL WHERE id=$1', [req.params.id]);
      res.json({ msg: 'Device reset successfully' });
    } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/auth/employees/:id/fire', auth, adminOnly, async (req, res) => {
    try {
      await portalExecute('UPDATE portal_users SET status=$1 WHERE id=$2 AND "tenantId"=$3', ['fired', req.params.id, req.user.tenantId]);
      res.json({ msg: 'Employee fired' });
    } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/auth/employees/:id/reactivate', auth, adminOnly, async (req, res) => {
    try {
      await portalExecute('UPDATE portal_users SET status=$1 WHERE id=$2 AND "tenantId"=$3', ['active', req.params.id, req.user.tenantId]);
      res.json({ msg: 'Employee reactivated' });
    } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.delete('/auth/employees/:id', auth, adminOnly, async (req, res) => {
    try {
      await portalExecute('DELETE FROM portal_users WHERE id=$1 AND "tenantId"=$2', [req.params.id, req.user.tenantId]);
      res.json({ msg: 'Employee deleted' });
    } catch (e) { res.status(500).json({ msg: e.message }); }
});


router.get('/auth/employees', auth, async (req, res) => {
  try {
    const r = await portalQuery('SELECT id,name,email,phone,role,department,avatar,photo,status,"createdAt","plainPassword","deviceId" FROM portal_users WHERE role=$1 AND "tenantId"=$2 ORDER BY "createdAt" DESC', ['employee', req.user.tenantId]);
    const safeRows = r.rows.map(row => ({
      ...row,
      plainPassword: row.plainPassword ? (decrypt(row.plainPassword) || row.plainPassword) : null
    }));
    res.json(safeRows);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.post('/auth/employees', auth, adminOnly, subscriptionCheck, checkPortalEmployeeLimit, async (req, res) => {
  try {
    const { id, name, phone, password, department } = req.body;
    const hashed = bcrypt.hashSync(password, 10);
    const encPass = encrypt(password);
    const avatar = makeAvatar(name);
    const email = `${id.toLowerCase()}_${req.user.tenantId}@attendos.portal`;
    await portalExecute(
      'INSERT INTO portal_users (id,name,email,phone,password,"plainPassword",role,department,avatar,status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
      [id, name, email, phone || '', hashed, encPass, 'employee', department || 'General', avatar, 'active', req.user.tenantId]
    );
    res.json({ id, name, email, role: 'employee' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE & LEAVE ROUTES (Core legacy logic)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/attendance', auth, async (req, res) => {
  try {
    const r = await portalQuery('SELECT * FROM portal_attendance WHERE "tenantId"=$1 ORDER BY date DESC', [req.user.tenantId]);
    res.json(r.rows);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.get('/attendance/my', auth, async (req, res) => {
    try {
      const r = await portalQuery('SELECT * FROM portal_attendance WHERE "employeeId"=$1 AND "tenantId"=$2 ORDER BY date DESC', [req.user.id, req.user.tenantId]);
      res.json(r.rows);
    } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.post('/attendance/checkin', auth, async (req, res) => {
  try {
    const today = getTodayStr();
    const time = getTimeStr();
    const status = getAttendanceStatus(time);
    const id = uid();
    await portalExecute(
      'INSERT INTO portal_attendance (id,"employeeId","employeeName",department,date,"checkIn",status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [id, req.user.id, req.body.employeeName, req.body.department, today, time, status, req.user.tenantId]
    );
    res.json({ id, status });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/attendance/checkout', auth, async (req, res) => {
  try {
    const today = getTodayStr();
    const time = getTimeStr();
    await portalExecute('UPDATE portal_attendance SET "checkOut"=$1 WHERE "employeeId"=$2 AND date=$3 AND "tenantId"=$4', [time, req.user.id, today, req.user.tenantId]);
    res.json({ msg: 'Checked out' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/attendance/:id', auth, adminOnly, async (req, res) => {
  try {
    const { checkIn, checkOut, status } = req.body;
    await portalExecute(
      'UPDATE portal_attendance SET "checkIn"=$1, "checkOut"=$2, status=$3 WHERE id=$4 AND "tenantId"=$5',
      [checkIn, checkOut, status, req.params.id, req.user.tenantId]
    );
    const r = await portalQuery('SELECT * FROM portal_attendance WHERE id=$1 AND "tenantId"=$2', [req.params.id, req.user.tenantId]);
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.delete('/attendance/:id', auth, adminOnly, async (req, res) => {
  try {
    await portalExecute('DELETE FROM portal_attendance WHERE id=$1 AND "tenantId"=$2', [req.params.id, req.user.tenantId]);
    res.json({ msg: 'Record deleted' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});


router.get('/leave', auth, async (req, res) => {
    try {
      const r = await portalQuery('SELECT * FROM portal_leaves WHERE "tenantId"=$1 ORDER BY "submittedAt" DESC', [req.user.tenantId]);
      res.json(r.rows);
    } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.post('/leave', auth, async (req, res) => {
  try {
    const { employeeName, title, startDate, endDate, reason } = req.body;
    const id = uid();
    await portalExecute(
      'INSERT INTO portal_leaves (id,"employeeId","employeeName",title,"startDate","endDate",reason,status,"submittedAt","tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
      [id, req.user.id, employeeName, title, startDate, endDate || startDate, reason, 'Pending', getTodayStr(), req.user.tenantId]
    );
    res.json({ id, status: 'Pending' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.put('/leave/:id', auth, adminOnly, async (req, res) => {
    try {
      const { status } = req.body;
      await portalExecute('UPDATE portal_leaves SET status=$1 WHERE id=$2 AND "tenantId"=$3', [status, req.params.id, req.user.tenantId]);
      const r = await portalQuery('SELECT * FROM portal_leaves WHERE id=$1 AND "tenantId"=$2', [req.params.id, req.user.tenantId]);
      res.json(r.rows[0]);
    } catch (e) { res.status(500).json({ msg: e.message }); }
});

// ═══════════════════════════════════════════════════════════════════════════════
// ANALYTICS ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// GET /api/analytics/overview — Summary stats: total employees, today attendance, this month
router.get('/analytics/overview', auth, adminOnly, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const today = getTodayStr();

    // Total active employees
    const empR = await portalQuery(
      'SELECT COUNT(*) as count FROM portal_users WHERE role=$1 AND "tenantId"=$2 AND status=$3',
      ['employee', tenantId, 'active']
    );
    const totalEmployees = parseInt(empR.rows[0]?.count || 0);

    // Today's attendance breakdown
    const todayR = await portalQuery(
      'SELECT status, COUNT(*) as count FROM portal_attendance WHERE date=$1 AND "tenantId"=$2 GROUP BY status',
      [today, tenantId]
    );
    const todayStats = { Present: 0, Late: 0, HalfDay: 0, Absent: 0 };
    todayR.rows.forEach(r => {
      const s = r.status;
      if (s === 'Present' || s === 'Late' || s === 'HalfDay') todayStats[s] = parseInt(r.count);
    });
    todayStats.Absent = Math.max(0, totalEmployees - todayStats.Present - todayStats.Late - todayStats.HalfDay);

    // On leave today
    const leaveR = await portalQuery(
      'SELECT COUNT(*) as count FROM portal_leaves WHERE status=$1 AND "tenantId"=$2 AND "startDate"<=$3 AND "endDate">=$3',
      ['Approved', tenantId, today]
    );
    const onLeave = parseInt(leaveR.rows[0]?.count || 0);

    // This month stats
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const monthR = await portalQuery(
      'SELECT status, COUNT(*) as count FROM portal_attendance WHERE date>=$1 AND date<=$2 AND "tenantId"=$3 GROUP BY status',
      [monthStart, today, tenantId]
    );
    const monthStats = { Present: 0, Late: 0, HalfDay: 0 };
    monthR.rows.forEach(r => {
      const s = r.status;
      if (s in monthStats) monthStats[s] = parseInt(r.count);
    });

    res.json({
      totalEmployees,
      today: { ...todayStats, onLeave },
      month: monthStats,
      attendanceRate: totalEmployees > 0
        ? Math.round(((todayStats.Present + todayStats.Late) / totalEmployees) * 100)
        : 0,
    });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// GET /api/analytics/daily?days=30 — Daily attendance rate for last N days
router.get('/analytics/daily', auth, adminOnly, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const days = Math.min(parseInt(req.query.days) || 30, 90);

    // Get total active employees for rate calculation
    const empR = await portalQuery(
      'SELECT COUNT(*) as count FROM portal_users WHERE role=$1 AND "tenantId"=$2 AND status=$3',
      ['employee', tenantId, 'active']
    );
    const totalEmployees = parseInt(empR.rows[0]?.count || 1);

    // Get attendance grouped by date for last N days
    const attR = await portalQuery(
      `SELECT date, status, COUNT(*) as count
       FROM portal_attendance
       WHERE "tenantId"=$1
         AND date >= CURRENT_DATE - INTERVAL '${days} days'
       GROUP BY date, status
       ORDER BY date ASC`,
      [tenantId]
    );

    // Build map: date → { Present, Late, HalfDay, Absent }
    const dateMap = {};
    attR.rows.forEach(r => {
      if (!dateMap[r.date]) dateMap[r.date] = { Present: 0, Late: 0, HalfDay: 0, Absent: 0 };
      if (['Present', 'Late', 'HalfDay'].includes(r.status)) {
        dateMap[r.date][r.status] = parseInt(r.count);
      }
    });

    // Build result array for each date in range
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const day = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const stats = dateMap[dateStr] || { Present: 0, Late: 0, HalfDay: 0, Absent: 0 };
      const marked = stats.Present + stats.Late + stats.HalfDay;
      stats.Absent = Math.max(0, totalEmployees - marked);
      const rate = totalEmployees > 0 ? Math.round((marked / totalEmployees) * 100) : 0;
      result.push({ date: dateStr, day, ...stats, rate, total: totalEmployees });
    }

    res.json(result);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// GET /api/analytics/department — Attendance by department
router.get('/analytics/department', auth, adminOnly, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const today = getTodayStr();
    const monthStart = (() => {
      const n = new Date();
      return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-01`;
    })();

    // Employees per department
    const deptEmpR = await portalQuery(
      'SELECT department, COUNT(*) as total FROM portal_users WHERE role=$1 AND "tenantId"=$2 AND status=$3 GROUP BY department',
      ['employee', tenantId, 'active']
    );

    // Attendance per department this month
    const deptAttR = await portalQuery(
      `SELECT department, COUNT(*) as attended
       FROM portal_attendance
       WHERE "tenantId"=$1 AND date>=$2 AND date<=$3
         AND status IN ('Present','Late','HalfDay')
       GROUP BY department`,
      [tenantId, monthStart, today]
    );

    const attMap = {};
    deptAttR.rows.forEach(r => { attMap[r.department] = parseInt(r.attended); });

    const result = deptEmpR.rows.map(r => {
      const dept = r.department || 'General';
      const total = parseInt(r.total);
      const attended = attMap[dept] || 0;
      // Working days so far this month
      const today2 = new Date();
      const workingDays = today2.getDate();
      const maxExpected = total * workingDays;
      const rate = maxExpected > 0 ? Math.round((attended / maxExpected) * 100) : 0;
      return { department: dept, total, attended, rate: Math.min(rate, 100) };
    }).sort((a, b) => b.rate - a.rate);

    res.json(result);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// GET /api/analytics/top-performers?limit=5 — Best attendance employees
router.get('/analytics/top-performers', auth, adminOnly, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const limit = Math.min(parseInt(req.query.limit) || 5, 20);
    const monthStart = (() => {
      const n = new Date();
      return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-01`;
    })();
    const today = getTodayStr();

    const r = await portalQuery(
      `SELECT pa."employeeId", pa."employeeName", pa.department,
              COUNT(*) FILTER (WHERE pa.status='Present') as present,
              COUNT(*) FILTER (WHERE pa.status='Late') as late,
              COUNT(*) FILTER (WHERE pa.status='HalfDay') as halfday,
              COUNT(*) as total_days,
              pu.photo, pu.avatar
       FROM portal_attendance pa
       LEFT JOIN portal_users pu ON pu.id = pa."employeeId"
       WHERE pa."tenantId"=$1 AND pa.date>=$2 AND pa.date<=$3
       GROUP BY pa."employeeId", pa."employeeName", pa.department, pu.photo, pu.avatar
       ORDER BY (COUNT(*) FILTER (WHERE pa.status='Present') + COUNT(*) FILTER (WHERE pa.status='Late')) DESC
       LIMIT $4`,
      [tenantId, monthStart, today, limit]
    );

    const workingDays = new Date().getDate();
    const result = r.rows.map(e => ({
      id: e.employeeId,
      name: e.employeeName,
      department: e.department,
      present: parseInt(e.present),
      late: parseInt(e.late),
      halfday: parseInt(e.halfday),
      totalDays: parseInt(e.total_days),
      rate: workingDays > 0 ? Math.round(((parseInt(e.present) + parseInt(e.late)) / workingDays) * 100) : 0,
      photo: e.photo,
      avatar: e.avatar,
    }));

    res.json(result);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

export default router;

