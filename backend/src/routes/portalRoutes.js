import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { portalQuery, portalExecute } from '../config/portalDb.js';
import { Subscription } from '../db.js';
import { PLAN_FEATURES, getUserSubscription } from '../middleware/subscription.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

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
    if (!req.user.tenantId) return res.status(401).json({ msg: 'Incomplete session (No Tenant)' });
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
      await portalExecute('UPDATE portal_users SET password=$1, "plainPassword"=$2 WHERE id=$3', [hashed, password, req.params.id]);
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
    res.json(r.rows);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

router.post('/auth/employees', auth, adminOnly, subscriptionCheck, checkPortalEmployeeLimit, async (req, res) => {
  try {
    const { id, name, phone, password, department } = req.body;
    const hashed = bcrypt.hashSync(password, 10);
    const avatar = makeAvatar(name);
    const email = `${id.toLowerCase()}_${req.user.tenantId}@attendos.portal`;
    await portalExecute(
      'INSERT INTO portal_users (id,name,email,phone,password,"plainPassword",role,department,avatar,status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
      [id, name, email, phone || '', hashed, password, 'employee', department || 'General', avatar, 'active', req.user.tenantId]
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

export default router;
