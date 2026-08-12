import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import pg from 'pg';
const { Pool } = pg;
import dotenv from 'dotenv';
dotenv.config();
import { encrypt, decrypt } from './utils/encryption.js';
import { getUserSubscription, PLAN_FEATURES, PLAN_DISPLAY_NAMES } from './middleware/subscription.js';

const app = express();
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'https://attendos.vercel.app',
  'https://attendos.io',
  'https://www.attendos.io',
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.some(o => origin === o || origin.endsWith('.vercel.app'))) {
      callback(null, true);
    } else {
      callback(new Error(`CORS policy: Origin ${origin} is not allowed on portal API`));
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));
app.use(express.json({ limit: '5mb' }));

// ─── COMPANY WiFi RESTRICTION ─────────────────────────────────────────────────
const ALLOWED_IPS = process.env.ALLOWED_IPS
  ? process.env.ALLOWED_IPS.split(',').map(s => s.trim())
  : [];

const wifiGuard = (req, res, next) => {
  if (ALLOWED_IPS.length === 0) return next();
  const clientIP = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '')
    .replace('::ffff:', '').split(',')[0].trim();
  if (ALLOWED_IPS.includes(clientIP)) return next();
  return res.status(403).json({ msg: 'ACCESS_DENIED', reason: 'Only accessible from company network.' });
};
app.use('/api', wifiGuard);

// ─── POSTGRESQL CONNECTION ────────────────────────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const query = (text, params) => pool.query(text, params);

import { getJwtSecret } from './utils/jwtSecret.js';

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const JWT_SECRET  = getJwtSecret();
const getTodayStr = () => { const n = new Date(); const ist = new Date(n.getTime() + (5.5*60*60*1000)); return ist.toISOString().split('T')[0]; };
const getTimeStr  = () => { const n = new Date(); const ist = new Date(n.getTime() + (5.5*60*60*1000)); return `${String(ist.getUTCHours()).padStart(2,'0')}:${String(ist.getUTCMinutes()).padStart(2,'0')}`; };
const getAttendanceStatus = (t) => {
  const [h, m] = t.split(':').map(Number);
  const mins = h * 60 + m;
  if (mins < 600) return 'TooEarly';
  if (mins <= 610) return 'Present';
  if (mins <= 630) return 'Late';
  if (mins >= 840 && mins <= 850) return 'HalfDay';
  return 'Blocked';
};
const uid         = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const makeAvatar  = (name) => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2);

// ─── CREATE TABLES ────────────────────────────────────────────────────────────
const initDB = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT,
      name        TEXT NOT NULL,
      email       TEXT UNIQUE,
      phone       TEXT,
      password    TEXT NOT NULL,
      role        TEXT DEFAULT 'employee',
      department  TEXT,
      avatar      TEXT,
      photo       TEXT,
      status      TEXT DEFAULT 'active',
      "tenantId"  TEXT NOT NULL,
      "createdAt" TEXT DEFAULT CURRENT_DATE,
      PRIMARY KEY (id, "tenantId")
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS attendance (
      id              TEXT PRIMARY KEY,
      "employeeId"    TEXT NOT NULL,
      "employeeName"  TEXT NOT NULL,
      department      TEXT,
      date            TEXT NOT NULL,
      "checkIn"       TEXT,
      "checkOut"      TEXT,
      status          TEXT DEFAULT 'Absent',
      "markedByAdmin" BOOLEAN DEFAULT false,
      "tenantId"      TEXT NOT NULL,
      UNIQUE("employeeId", date, "tenantId")
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS leaves (
      id              TEXT PRIMARY KEY,
      "employeeId"    TEXT NOT NULL,
      "employeeName"  TEXT NOT NULL,
      title           TEXT NOT NULL,
      "startDate"     TEXT NOT NULL,
      "endDate"       TEXT,
      reason          TEXT,
      status          TEXT DEFAULT 'Pending',
      "submittedAt"   TEXT,
      "tenantId"      TEXT NOT NULL
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS portal_users (
      id          TEXT,
      name        TEXT NOT NULL,
      email       TEXT UNIQUE,
      phone       TEXT,
      password    TEXT NOT NULL,
      role        TEXT DEFAULT 'employee',
      department  TEXT,
      avatar      TEXT,
      photo       TEXT,
      status      TEXT DEFAULT 'active',
      "tenantId"  TEXT NOT NULL,
      "createdAt" TEXT DEFAULT CURRENT_DATE,
      "deviceId"  TEXT,
      "plainPassword" TEXT,
      "companyName" TEXT,
      "companyLogo" TEXT,
      PRIMARY KEY (id, "tenantId")
    )
  `);
await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS "deviceId" TEXT`);
await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS "tenantId" TEXT`);
await query(`ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS "tenantId" TEXT`);
await query(`ALTER TABLE attendance ADD COLUMN IF NOT EXISTS "tenantId" TEXT`);
await query(`ALTER TABLE leaves ADD COLUMN IF NOT EXISTS "tenantId" TEXT`);
await query(`ALTER TABLE attendance ADD COLUMN IF NOT EXISTS "isHalfDay" BOOLEAN DEFAULT false`);
await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS "plainPassword" TEXT`);
await query(`ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS "plainPassword" TEXT`);
await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS "companyName" TEXT`);
await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS "companyLogo" TEXT`);
await query(`ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS "companyName" TEXT`);
await query(`ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS "companyLogo" TEXT`);
await query(`ALTER TABLE attendance ADD COLUMN IF NOT EXISTS "lunchOut" TEXT`);
await query(`ALTER TABLE attendance ADD COLUMN IF NOT EXISTS "lunchIn" TEXT`);
await query(`ALTER TABLE attendance ADD COLUMN IF NOT EXISTS "lunchLate" BOOLEAN DEFAULT false`);
await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS "faceDescriptor" TEXT`);
await query(`ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS "faceDescriptor" TEXT`);

await query(`UPDATE users SET "tenantId" = 'system-test' WHERE "tenantId" IS NULL`);
await query(`UPDATE attendance SET "tenantId" = 'system-test' WHERE "tenantId" IS NULL`);
await query(`UPDATE leaves SET "tenantId" = 'system-test' WHERE "tenantId" IS NULL`);

await query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_pkey CASCADE`);
await query(`ALTER TABLE users ADD PRIMARY KEY (id, "tenantId")`);
await query(`ALTER TABLE attendance DROP CONSTRAINT IF EXISTS attendance_employeeId_date_key`);
await query(`ALTER TABLE attendance DROP CONSTRAINT IF EXISTS attendance_tenant_unique`);
await query(`ALTER TABLE attendance ADD CONSTRAINT attendance_tenant_unique UNIQUE ("employeeId", date, "tenantId")`);

  // ── PostgreSQL Performance Indexing ──
  await query(`CREATE INDEX IF NOT EXISTS idx_att_tenant_emp_date ON attendance ("tenantId", "employeeId", date)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_att_tenant_date ON attendance ("tenantId", date)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_portal_users_tenant_role ON portal_users ("tenantId", role)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_users_tenant_role ON users ("tenantId", role)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_leaves_tenant_emp ON leaves ("tenantId", "employeeId")`);

  console.log('✅ Tables ready');
  await seedUsers();
};

// ─── ABSENT AUTO MARK ────────────────────────────────────────────────────────
const checkAndMarkAbsent = async () => {
  try {
    const ist = new Date(new Date().getTime() + (5.5*60*60*1000));
    const h = ist.getUTCHours(), m = ist.getUTCMinutes();
    const mins = h * 60 + m;
    if (mins < 630) return;
    const todayStr = ist.toISOString().split('T')[0];

    //Sunday check
    const dayOfWeek = new Date(todayStr + 'T00:00:00').getDay(); // 0 = Sunday
    if (dayOfWeek === 0) {
      const emps = await query(`SELECT id, name, department, "tenantId" FROM users WHERE role='employee' AND status='active'`);
      for (const emp of emps.rows) {
        const rec = await query(`SELECT id FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3`, [emp.id, todayStr, emp.tenantId]);
        if (rec.rows.length === 0) {
          await query(
            `INSERT INTO attendance (id,"employeeId","employeeName",department,date,status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT ("employeeId", date, "tenantId") DO NOTHING`,
            [uid(), emp.id, emp.name, emp.department, todayStr, 'Vacation', emp.tenantId]
          );
        }
      }
      console.log(`✅ Sunday — Vacation marked for ${todayStr}`);
      return; 
    }
    // Get all active employees
    const emps = await query(`SELECT id, name, department, "tenantId" FROM users WHERE role='employee' AND status='active'`);
    for (const emp of emps.rows) {
      // Check if attendance record exists for today
      const rec = await query(`SELECT id FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3`, [emp.id, todayStr, emp.tenantId]);
     if (rec.rows.length === 0) {
  // Check if employee has approved leave for today
  const leaveRec = await query(
    `SELECT id FROM leaves WHERE "employeeId"=$1 AND status='Approved' AND "startDate"<=$2 AND "endDate">=$2 AND "tenantId"=$3`,
    [emp.id, todayStr, emp.tenantId]
  );
 const status = leaveRec.rows.length > 0 ? 'On Leave' : 'Absent';
const id = uid();
await query(
  `INSERT INTO attendance (id,"employeeId","employeeName",department,date,status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT ("employeeId", date, "tenantId") DO NOTHING`,
  [id, emp.id, emp.name, emp.department, todayStr, status, emp.tenantId]
);
}
    }
    console.log(`✅ Absent auto-mark done for ${todayStr}`);
  } catch(e) {
    if (e.code === 'ENOTFOUND' || (e.message && e.message.includes('ENOTFOUND'))) {
      console.warn('⚠️ Absent auto-mark network warning: Database host temporarily unreachable (DNS/Network).');
    } else {
      console.log('Absent auto-mark err:', e.message);
    }
  }
};


// ─── HALF DAY AUTO MARK ───────────────────────────────────────────────────────
const checkAndMarkHalfDay = async () => {
  try {
    const ist = new Date(new Date().getTime() + (5.5*60*60*1000));
    const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
    if (mins < 830) return; // only run after 2:10 PM IST
    const todayStr = ist.toISOString().split('T')[0];
    const r = await query(
      `UPDATE attendance SET status='Half Day' WHERE date=$1 AND "lunchIn" IS NULL AND status IN ('Present','Late') RETURNING id`,
      [todayStr]
    );
    if (r.rowCount > 0) console.log(`Half Day marked for ${r.rowCount} employees`);
  } catch(e) { console.log('Half day check err:', e.message); }
};

// ─── SEED USERS ───────────────────────────────────────────────────────────────
const seedUsers = async () => {
  const r = await query('SELECT COUNT(*) as c FROM users');
  if (parseInt(r.rows[0].c) === 0) {
    const users = [
      { id:'ADM001', name:'Taylor Admin',  email:'admin@techcorp.io', phone:'9999999999', password: bcrypt.hashSync('admin123',10), role:'admin',    department:'HR',          avatar:'TA', status:'active', tenantId:'system-test' },
      { id:'EMP001', name:'Alex Morgan',   email:'alex@techcorp.io',  phone:'9876543210', password: bcrypt.hashSync('pass123',10),  role:'employee', department:'Engineering', avatar:'AM', status:'active', tenantId:'system-test' },
    ];
    for (const u of users) {
      await query(
        'INSERT INTO users (id,name,email,phone,password,role,department,avatar,status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT DO NOTHING',
        [u.id, u.name, u.email, u.phone, u.password, u.role, u.department, u.avatar, u.status, u.tenantId]
      );
    }
    console.log('✅ Default users seeded');
  }
};

// ─── AUTH MIDDLEWARE ──────────────────────────────────────────────────────────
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

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// Employee login
app.post('/api/auth/employee-login', async (req, res) => {
    try {
      const { id, password, deviceId, tenantId } = req.body;
      let r;
      
      // 1. Get all potential users matching this ID
      let potentialUsers = [];
      if (tenantId) {
        // If tenantId is provided (from branding), use it
        const u1 = await query('SELECT * FROM users WHERE id=$1 AND role=$2 AND "tenantId"=$3', [id, 'employee', tenantId]);
        const u2 = await query('SELECT * FROM portal_users WHERE id=$1 AND role=$2 AND "tenantId"=$3', [id, 'employee', tenantId]);
        potentialUsers = [...u1.rows, ...u2.rows];
      } else {
        // If no tenantId, search everywhere
        const u1 = await query('SELECT * FROM users WHERE id=$1 AND role=$2', [id, 'employee']);
        const u2 = await query('SELECT * FROM portal_users WHERE id=$1 AND role=$2', [id, 'employee']);
        potentialUsers = [...u1.rows, ...u2.rows];
      }

      if (potentialUsers.length === 0) return res.status(400).json({ msg: 'Invalid Employee ID or password' });

      // 2. Find the user where the password matches
      let user = null;
      for (const u of potentialUsers) {
        if (bcrypt.compareSync(password, u.password)) {
          user = u;
          break;
        }
      }

      if (!user) return res.status(400).json({ msg: 'Invalid Employee ID or password' });
      
      if (user.status === 'fired') return res.status(403).json({ msg: 'FIRED', reason: 'You have been removed from the company. Please contact HR.' });

      // Device check
      if (user.deviceId && deviceId && user.deviceId !== deviceId) {
        return res.status(403).json({ msg: 'DEVICE_BLOCKED', reason: 'This account is registered on another device. Contact admin to reset.' });
      }

      // Save device if first time or after reset
      if (!user.deviceId && deviceId) {
        await query('UPDATE users SET "deviceId"=$1 WHERE id=$2 AND "tenantId"=$3', [deviceId, user.id, user.tenantId]);
        await query('UPDATE portal_users SET "deviceId"=$1 WHERE id=$2 AND "tenantId"=$3', [deviceId, user.id, user.tenantId]);
      }

      const token = jwt.sign({ id: user.id, role: user.role, tenantId: user.tenantId }, JWT_SECRET, { expiresIn: '8h' });
      const { password: _, ...safeUser } = user;
      res.json({ token, user: safeUser });
    } catch (e) { res.status(500).json({ msg: e.message }); }
  });

// Portal face login
app.post('/api/auth/portal-face-login', async (req, res) => {
  try {
    const { descriptor, tenantId } = req.body;
    if (!descriptor || !Array.isArray(descriptor) || descriptor.length !== 128) {
      return res.status(400).json({ msg: 'Invalid face descriptor' });
    }

    let usersRes;
    if (tenantId) {
      usersRes = await query('SELECT * FROM portal_users WHERE "faceDescriptor" IS NOT NULL AND "tenantId"=$1', [tenantId]);
      if (usersRes.rows.length === 0) {
        usersRes = await query('SELECT * FROM users WHERE "faceDescriptor" IS NOT NULL AND "tenantId"=$1', [tenantId]);
      }
    } else {
      usersRes = await query('SELECT * FROM portal_users WHERE "faceDescriptor" IS NOT NULL');
    }

    let bestMatch = null;
    let minDistance = Infinity;

    for (const u of usersRes.rows) {
      const stored = typeof u.faceDescriptor === 'string' ? JSON.parse(u.faceDescriptor) : u.faceDescriptor;
      let dist = Infinity;
      if (Array.isArray(stored) && stored.length === 128) {
        let sum = 0;
        for (let i = 0; i < 128; i++) {
          const diff = descriptor[i] - stored[i];
          sum += diff * diff;
        }
        dist = Math.sqrt(sum);
      }
      if (dist < minDistance) {
        minDistance = dist;
        bestMatch = u;
      }
    }

    if (!bestMatch || minDistance >= 0.45) {
      return res.status(401).json({ msg: 'Face not recognized. Please sign in with ID and password.' });
    }

    if (bestMatch.status === 'fired') {
      return res.status(403).json({ msg: 'FIRED' });
    }

    const token = jwt.sign({ id: bestMatch.id, role: bestMatch.role, tenantId: bestMatch.tenantId }, JWT_SECRET, { expiresIn: '8h' });
    const { password: _, ...safeUser } = bestMatch;
    res.json({ token, user: safeUser });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Get subscription plan details & feature limits for portal UI
app.get('/api/auth/my-plan', auth, async (req, res) => {
  try {
    const sub = await getUserSubscription(req.user.tenantId);
    const planType = sub?.planType || 'starter';
    const features = PLAN_FEATURES[planType] || PLAN_FEATURES.starter;

    const countRes = await query(
      'SELECT COUNT(*) as count FROM users WHERE role=$1 AND "tenantId"=$2 AND status!=$3',
      ['employee', req.user.tenantId, 'fired']
    );
    const employeeCount = parseInt(countRes.rows[0]?.count || 0, 10);

    res.json({
      planType,
      planName: PLAN_DISPLAY_NAMES[planType] || 'Starter',
      employeeLimit: features.employeeLimit,
      employeeCount,
      features,
      status: sub?.status || 'active',
      expiryDate: sub?.expiryDate || null
    });
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Employee self-enroll face descriptor (with password check if updating)
app.put('/api/auth/employee/my-face', auth, async (req, res) => {
  try {
    const sub = await getUserSubscription(req.user.tenantId);
    const planType = sub?.planType || 'starter';
    const features = PLAN_FEATURES[planType] || PLAN_FEATURES.starter;
    if (!features.aiRecognition) {
      return res.status(403).json({
        msg: `AI Face Recognition is not included in the ${PLAN_DISPLAY_NAMES[planType] || 'Starter'} plan. Please upgrade to Pro or Enterprise to unlock Face ID.`
      });
    }

    const { descriptor, password } = req.body;
    if (!descriptor || !Array.isArray(descriptor) || descriptor.length !== 128) {
      return res.status(400).json({ msg: 'Invalid face descriptor format.' });
    }

    // Check in both tables for the employee record
    let empRes = await query('SELECT password, "faceDescriptor" FROM portal_users WHERE id=$1 AND "tenantId"=$2', [req.user.id, req.user.tenantId]);
    let emp = empRes.rows[0];
    if (!emp) {
      // Fallback: check users table
      const empRes2 = await query('SELECT password, "faceDescriptor" FROM users WHERE id=$1 AND "tenantId"=$2', [req.user.id, req.user.tenantId]);
      emp = empRes2.rows[0];
    }
    if (emp && emp.faceDescriptor) {
      if (!password) {
        return res.status(400).json({ msg: 'Current password required to update existing Face ID.' });
      }
      if (!bcrypt.compareSync(password, emp.password)) {
        return res.status(401).json({ msg: 'Incorrect password. Face ID update rejected.' });
      }
    }

    const descStr = JSON.stringify(descriptor);
    // Update both tables so face descriptor is always in sync
    const puRes = await query('UPDATE portal_users SET "faceDescriptor"=$1 WHERE id=$2 AND "tenantId"=$3', [descStr, req.user.id, req.user.tenantId]);
    await query('UPDATE users SET "faceDescriptor"=$1 WHERE id=$2 AND "tenantId"=$3', [descStr, req.user.id, req.user.tenantId]);
    res.json({ msg: 'Face ID enrolled successfully!' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Admin/Employee enroll face descriptor
app.put('/api/auth/employees/:id/face', auth, async (req, res) => {
  try {
    const sub = await getUserSubscription(req.user.tenantId);
    const planType = sub?.planType || 'starter';
    const features = PLAN_FEATURES[planType] || PLAN_FEATURES.starter;
    if (!features.aiRecognition) {
      return res.status(403).json({
        msg: `AI Face Recognition is not included in the ${PLAN_DISPLAY_NAMES[planType] || 'Starter'} plan. Please upgrade to Pro or Enterprise to unlock Face ID.`
      });
    }

    const { descriptor } = req.body;
    if (!descriptor || !Array.isArray(descriptor) || descriptor.length !== 128) {
      return res.status(400).json({ msg: 'Invalid face descriptor format.' });
    }
    const descStr = JSON.stringify(descriptor);
    await query('UPDATE portal_users SET "faceDescriptor"=$1 WHERE id=$2 AND "tenantId"=$3', [descStr, req.params.id, req.user.tenantId]);
    await query('UPDATE users SET "faceDescriptor"=$1 WHERE id=$2 AND "tenantId"=$3', [descStr, req.params.id, req.user.tenantId]);
    res.json({ msg: 'Face ID enrolled successfully!' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Admin login
app.post('/api/auth/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const r = await query('SELECT * FROM users WHERE email=$1 AND role=$2', [email, 'admin']);
    const user = r.rows[0];
    if (!user || !bcrypt.compareSync(password, user.password)) return res.status(400).json({ msg: 'Invalid email or password' });
    const token = jwt.sign({ id: user.id, role: user.role, tenantId: user.tenantId }, JWT_SECRET, { expiresIn: '8h' });
    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Portal SSO Login (seamless authentication for main SaaS platform users)
app.post('/api/auth/portal-sso', auth, async (req, res) => {
  try {
    const tenantId = req.user.tenantId || req.user.id;
    const userEmail = req.user.email;
    
    let r = await query('SELECT * FROM users WHERE email=$1 AND role=$2 AND "tenantId"=$3', [userEmail, 'admin', tenantId]);
    if (r.rows.length === 0) {
      r = await query('SELECT * FROM users WHERE "tenantId"=$1 AND role=$2 LIMIT 1', [tenantId, 'admin']);
    }
    if (r.rows.length === 0) {
      r = await query('SELECT * FROM portal_users WHERE "tenantId"=$1 AND role=$2 LIMIT 1', [tenantId, 'admin']);
    }
    
    const user = r.rows[0];
    if (!user) return res.status(404).json({ msg: 'Portal user not provisioned yet.' });
    
    const token = jwt.sign({ id: user.id, role: user.role, tenantId: user.tenantId }, JWT_SECRET, { expiresIn: '8h' });
    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Change password
app.put('/api/auth/change-password', auth, adminOnly, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) return res.status(400).json({ msg: 'Min 6 characters' });
    const r = await query('SELECT * FROM users WHERE id=$1 AND "tenantId"=$2', [req.user.id, req.user.tenantId]);
    if (!bcrypt.compareSync(currentPassword, r.rows[0].password)) return res.status(400).json({ msg: 'Current password is incorrect' });
    await query('UPDATE users SET password=$1 WHERE id=$2 AND "tenantId"=$3', [bcrypt.hashSync(newPassword, 10), req.user.id, req.user.tenantId]);
    res.json({ msg: 'Password changed successfully' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Change name
app.put('/api/auth/change-name', auth, adminOnly, async (req, res) => {
  try {
    const { newName } = req.body;
    if (!newName || newName.trim().length < 2) return res.status(400).json({ msg: 'Name must be at least 2 characters.' });
    const trimmed = newName.trim();
    const avatar  = makeAvatar(trimmed);
    await query('UPDATE users SET name=$1, avatar=$2 WHERE id=$3 AND "tenantId"=$4', [trimmed, avatar, req.user.id, req.user.tenantId]);
    res.json({ msg: 'Name updated successfully.', name: trimmed, avatar });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Change email
app.put('/api/auth/change-email', auth, adminOnly, async (req, res) => {
  try {
    const { newEmail, password } = req.body;
    if (!newEmail || !newEmail.includes('@')) return res.status(400).json({ msg: 'Please enter a valid email.' });
    const r = await query('SELECT * FROM users WHERE id=$1 AND "tenantId"=$2', [req.user.id, req.user.tenantId]);
    if (!password || !bcrypt.compareSync(password, r.rows[0].password)) return res.status(400).json({ msg: 'Incorrect password.' });
    const exists = await query('SELECT id FROM users WHERE email=$1 AND id!=$2 AND "tenantId"=$3', [newEmail.trim(), req.user.id, req.user.tenantId]);
    if (exists.rows.length > 0) return res.status(400).json({ msg: 'Email already in use.' });
    await query('UPDATE users SET email=$1 WHERE id=$2 AND "tenantId"=$3', [newEmail.trim(), req.user.id, req.user.tenantId]);
    res.json({ msg: 'Email updated successfully.', email: newEmail.trim() });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Change photo
app.put('/api/auth/change-photo', auth, adminOnly, async (req, res) => {
  try {
    const { photo } = req.body;
    if (photo === '' || photo === null || photo === undefined) {
      await query('UPDATE users SET photo=NULL WHERE id=$1 AND "tenantId"=$2', [req.user.id, req.user.tenantId]);
      return res.json({ msg: 'Photo removed.', photo: null });
    }
    if (typeof photo !== 'string' || !photo.startsWith('data:image/')) return res.status(400).json({ msg: 'Invalid image.' });
    if (photo.length > 4 * 1024 * 1024) return res.status(400).json({ msg: 'Image too large.' });
    await query('UPDATE users SET photo=$1 WHERE id=$2 AND "tenantId"=$3', [photo, req.user.id, req.user.tenantId]);
    res.json({ msg: 'Photo updated.', photo });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

  // Change company branding
  app.put('/api/auth/company/branding', auth, adminOnly, async (req, res) => {
    try {
      const { companyName, companyLogo } = req.body;
      if (companyLogo && companyLogo.length > 2 * 1024 * 1024) return res.status(400).json({ msg: 'Image too large. Max 2MB.' });
      await query('UPDATE users SET "companyName"=$1, "companyLogo"=$2 WHERE "tenantId"=$3', [companyName, companyLogo, req.user.tenantId]);
      await query('UPDATE portal_users SET "companyName"=$1, "companyLogo"=$2 WHERE "tenantId"=$3', [companyName, companyLogo, req.user.tenantId]);
      res.json({ msg: 'Company branding updated successfully.', companyName, companyLogo });
    } catch (e) { res.status(500).json({ msg: e.message }); }
  });
  
  // Lookup company branding
  app.post('/api/auth/company/branding-lookup', async (req, res) => {
      try {
        const { id } = req.body;
        if (!id) return res.status(400).json({ msg: 'ID required' });
        
        let tid = null;
        
        // Universal Case-Insensitive Search
        let uRes = id.includes('@') 
          ? await query('SELECT "tenantId" FROM users WHERE email ILIKE $1', [id])
          : await query('SELECT "tenantId" FROM users WHERE id ILIKE $1', [id]);
        
        if (uRes.rows.length > 0) {
          tid = uRes.rows[0].tenantId;
        } else {
          let puRes = id.includes('@')
            ? await query('SELECT "tenantId" FROM portal_users WHERE email ILIKE $1', [id])
            : await query('SELECT "tenantId" FROM portal_users WHERE id ILIKE $1', [id]);
          if (puRes.rows.length > 0) tid = puRes.rows[0].tenantId;
        }
        
        if (!tid) return res.status(404).json({ msg: 'Company not found' });
        
        // Fetch branding from either table
        let brandRes = await query(
          'SELECT "companyName", "companyLogo" FROM users WHERE "tenantId"=$1 AND "companyName" IS NOT NULL LIMIT 1',
          [tid]
        );
        
        if (brandRes.rows.length === 0) {
          brandRes = await query(
            'SELECT "companyName", "companyLogo" FROM portal_users WHERE "tenantId"=$1 AND "companyName" IS NOT NULL LIMIT 1',
            [tid]
          );
        }
        
        res.json({ 
          tenantId: tid,
          companyName: brandRes.rows[0]?.companyName || null, 
          companyLogo: brandRes.rows[0]?.companyLogo || null 
        });
      } catch (e) { res.status(500).json({ msg: e.message }); }
    });
    
    app.delete('/api/auth/company', auth, adminOnly, async (req, res) => {
    try {
      const { password } = req.body;
      const admin = await query('SELECT password FROM users WHERE id=$1 AND "tenantId"=$2', [req.user.id, req.user.tenantId]);
      if (!admin.rows[0] || !bcrypt.compareSync(password, admin.rows[0].password)) {
        return res.status(400).json({ msg: 'Incorrect password' });
      }
      await query('DELETE FROM attendance WHERE "tenantId"=$1', [req.user.tenantId]);
      await query('DELETE FROM leaves WHERE "tenantId"=$1', [req.user.tenantId]);
      await query('DELETE FROM users WHERE "tenantId"=$1', [req.user.tenantId]);
      res.json({ msg: 'Company deleted successfully' });
    } catch (e) { res.status(500).json({ msg: e.message }); }
  });

  // Get all employees
app.get('/api/auth/employees', auth, async (req, res) => {
  try {
    const r = await query('SELECT id,name,email,phone,role,department,avatar,photo,status,"createdAt","plainPassword","deviceId" FROM users WHERE role=$1 AND "tenantId"=$2 ORDER BY "createdAt" DESC', ['employee', req.user.tenantId]);
    const safeRows = r.rows.map(row => ({
      ...row,
      plainPassword: row.plainPassword ? (decrypt(row.plainPassword) || row.plainPassword) : null
    }));
    res.json(safeRows);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Add employee
app.post('/api/auth/employees', auth, adminOnly, async (req, res) => {
  try {
    const { id, name, phone, password, department, email: customEmail } = req.body;
    if (!id || !name || !password) return res.status(400).json({ msg: 'ID, Name & Password required' });

    // Enforce Plan Employee Limit
    const sub = await getUserSubscription(req.user.tenantId);
    const planType = sub?.planType || 'starter';
    const features = PLAN_FEATURES[planType] || PLAN_FEATURES.starter;
    const limit = features.employeeLimit;

    if (limit !== -1) {
      const countRes = await query(
        'SELECT COUNT(*) as count FROM users WHERE role=$1 AND "tenantId"=$2 AND status!=$3',
        ['employee', req.user.tenantId, 'fired']
      );
      const currentCount = parseInt(countRes.rows[0]?.count || 0, 10);
      if (currentCount >= limit) {
        return res.status(403).json({
          msg: `Your ${PLAN_DISPLAY_NAMES[planType] || 'Starter'} plan allows a maximum of ${limit} employees. Upgrade your subscription plan to add more.`,
          code: 'EMPLOYEE_LIMIT_REACHED',
          limit,
          current: currentCount
        });
      }
    }

    const exists = await query('SELECT id FROM users WHERE id=$1 AND "tenantId"=$2', [id, req.user.tenantId]);
    if (exists.rows.length > 0) return res.status(400).json({ msg: `Employee ID "${id}" already exists` });
    const hashed = bcrypt.hashSync(password, 10);
    const encPass = encrypt(password);
    const avatar = makeAvatar(name);
    const email  = (customEmail && typeof customEmail === 'string' && customEmail.includes('@'))
      ? customEmail.trim()
      : `${id.toLowerCase()}_${req.user.tenantId}@mssquaretechnologies.com`;
    await query(
      'INSERT INTO users (id,name,email,phone,password,"plainPassword",role,department,avatar,status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
      [id, name, email, phone || '', hashed, encPass, 'employee', department || 'General', avatar, 'active', req.user.tenantId]
    );
    const r = await query('SELECT id,name,email,phone,role,department,avatar,photo,status,"createdAt" FROM users WHERE id=$1 AND "tenantId"=$2', [id, req.user.tenantId]);
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Admin change employee password
app.put('/api/auth/employees/:id/password', auth, adminOnly, async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 4) return res.status(400).json({ msg: 'Min 4 characters' });
    const hashed = await bcrypt.hash(password, 10);
    const encPass = encrypt(password);
    await query('UPDATE users SET password=$1, "plainPassword"=$2 WHERE id=$3 AND "tenantId"=$4', [hashed, encPass, req.params.id, req.user.tenantId]);
    res.json({ msg: 'Password updated' });
  } catch(e) { res.status(500).json({ msg: e.message }); }
});

// Admin reset device
app.put('/api/auth/employees/:id/reset-device', auth, adminOnly, async (req, res) => {
    try {
      await query('UPDATE users SET "deviceId"=NULL WHERE id=$1 AND "tenantId"=$2', [req.params.id, req.user.tenantId]);
      await query('UPDATE portal_users SET "deviceId"=NULL WHERE id=$1 AND "tenantId"=$2', [req.params.id, req.user.tenantId]);
      res.json({ msg: 'Device reset successfully. Employee can now login from any device.' });
    } catch(e) { res.status(500).json({ msg: e.message }); }
});

// Fire employee
app.put('/api/auth/employees/:id/fire', auth, adminOnly, async (req, res) => {
  try {
    const r = await query('SELECT * FROM users WHERE id=$1 AND role=$2 AND "tenantId"=$3', [req.params.id, 'employee', req.user.tenantId]);
    if (r.rows.length === 0) return res.status(404).json({ msg: 'Employee not found' });
    await query("UPDATE users SET status='fired' WHERE id=$1 AND \"tenantId\"=$2", [req.params.id, req.user.tenantId]);
    res.json({ msg: 'Employee removed successfully', id: req.params.id });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Reactivate employee
app.put('/api/auth/employees/:id/reactivate', auth, adminOnly, async (req, res) => {
  try {
    await query("UPDATE users SET status='active' WHERE id=$1 AND \"tenantId\"=$2", [req.params.id, req.user.tenantId]);
    res.json({ msg: 'Employee reactivated', id: req.params.id });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Employee change own photo
app.put('/api/auth/employee/photo', auth, async (req, res) => {
  try {
    const { photo } = req.body;
    if (photo === '' || photo === null || photo === undefined) {
      await query('UPDATE users SET photo=NULL WHERE id=$1 AND "tenantId"=$2', [req.user.id, req.user.tenantId]);
      return res.json({ msg: 'Photo removed.', photo: null });
    }
    if (typeof photo !== 'string' || !photo.startsWith('data:image/')) 
      return res.status(400).json({ msg: 'Invalid image.' });
    if (photo.length > 2 * 1024 * 1024) 
      return res.status(400).json({ msg: 'Image too large. Max 2MB.' });
    await query('UPDATE users SET photo=$1 WHERE id=$2 AND "tenantId"=$3', [photo, req.user.id, req.user.tenantId]);
    res.json({ msg: 'Photo updated.', photo });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Delete employee
app.delete('/api/auth/employees/:id', auth, adminOnly, async (req, res) => {
  try {
    const empId = req.params.id;
    await query('DELETE FROM attendance WHERE "employeeId"=$1 AND "tenantId"=$2', [empId, req.user.tenantId]);
    await query('DELETE FROM leaves WHERE "employeeId"=$1 AND "tenantId"=$2', [empId, req.user.tenantId]);
    await query('DELETE FROM users WHERE id=$1 AND role=$2 AND "tenantId"=$3', [empId, 'employee', req.user.tenantId]);
    res.json({ msg: 'Employee and all records deleted permanently' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/attendance', auth, async (req, res) => {
  try {
    const r = await query('SELECT * FROM attendance WHERE "tenantId"=$1 ORDER BY date DESC', [req.user.tenantId]);
    res.json(r.rows.map(row => ({ ...row, markedByAdmin: !!row.markedByAdmin })));
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

app.get('/api/attendance/my', auth, async (req, res) => {
  try {
    const userEmail = req.user.email || '';
    const userId    = req.user.id || '';
    const r = await query(
      `SELECT * FROM attendance 
       WHERE ("employeeId"=$1 OR "employeeId"=$3 OR "employeeName"=(SELECT name FROM users WHERE id=$1 AND "tenantId"=$2 LIMIT 1))
         AND "tenantId"=$2 
       ORDER BY date DESC`,
      [userId, req.user.tenantId, userEmail]
    );
    res.json(r.rows.map(row => ({ ...row, markedByAdmin: !!row.markedByAdmin })));
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

app.post('/api/attendance/checkin', auth, async (req, res) => {
  try {
    const today  = getTodayStr();
   const exists = await query('SELECT * FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3', [req.user.id, today, req.user.tenantId]);
if (exists.rows.length > 0) {
  // Agar auto-marked Absent hai aur checkIn nahi hai toh allow karo
  if (exists.rows[0].status === 'Absent' && !exists.rows[0].checkIn) {
    // Delete karo aur fresh checkin karne do
    await query('DELETE FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3', [req.user.id, today, req.user.tenantId]);
  } else {
    return res.status(400).json({ msg: 'Already checked in today' });
  }
}
    const time   = getTimeStr();
    const status = getAttendanceStatus(time);
    if (status === 'TooEarly') {
  return res.status(400).json({ msg: 'TOO_EARLY', reason: 'Check-in starts at 10:00 AM only.' });
}
if (status === 'HalfDay') {
  const id = uid();
  await query(
    'INSERT INTO attendance (id,"employeeId","employeeName",department,date,"checkIn",status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    [id, req.user.id, req.body.employeeName, req.body.department, today, time, 'Half Day', req.user.tenantId]
  );
  const r = await query('SELECT * FROM attendance WHERE id=$1 AND "tenantId"=$2', [id, req.user.tenantId]);
  return res.json({ ...r.rows[0], isHalfDayCheckin: true });
}
if (status === 'Blocked') {
  const id = uid();
  await query(
    'INSERT INTO attendance (id,"employeeId","employeeName",department,date,"checkIn",status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    [id, req.user.id, req.body.employeeName, req.body.department, today, time, 'Half Day', req.user.tenantId]
  );
  const r = await query('SELECT * FROM attendance WHERE id=$1 AND "tenantId"=$2', [id, req.user.tenantId]);
  return res.json({ ...r.rows[0], isHalfDayCheckin: true });
}
const id = uid();
await query(
  'INSERT INTO attendance (id,"employeeId","employeeName",department,date,"checkIn",status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
  [id, req.user.id, req.body.employeeName, req.body.department, today, time, status, req.user.tenantId]
);
const r = await query('SELECT * FROM attendance WHERE id=$1 AND "tenantId"=$2', [id, req.user.tenantId]);
res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// AI Face Check-in (Plan gated)
app.post('/api/attendance/face-checkin', auth, async (req, res) => {
  try {
    const { descriptor } = req.body;
    if (!descriptor || !Array.isArray(descriptor) || descriptor.length !== 128) {
      return res.status(400).json({ msg: 'Invalid face descriptor format.' });
    }

    // Check Plan features
    const { getUserSubscription, PLAN_FEATURES } = await import('./middleware/subscription.js');
    const sub = await getUserSubscription(req.user.tenantId);
    if (!sub || !['active', 'trial'].includes(sub.status) || (sub.expiryDate && new Date(sub.expiryDate) <= new Date())) {
      return res.status(403).json({ msg: 'Active subscription required for AI Face Check-in.' });
    }
    const features = PLAN_FEATURES[sub.planType] || PLAN_FEATURES.starter;
    if (!features.aiRecognition) {
      return res.status(403).json({ msg: 'AI Face Recognition requires Pro or Enterprise plan. Upgrade to unlock.' });
    }

    // Verify employee's stored face descriptor — check portal_users first, then users table as fallback
    let empRes = await query('SELECT "faceDescriptor", name, department FROM portal_users WHERE id=$1 AND "tenantId"=$2', [req.user.id, req.user.tenantId]);
    let emp = empRes.rows[0];
    if (!emp || !emp.faceDescriptor) {
      // Fallback: check users table (employee may have enrolled via main app)
      const empRes2 = await query('SELECT "faceDescriptor", name, department FROM users WHERE id=$1 AND "tenantId"=$2', [req.user.id, req.user.tenantId]);
      const emp2 = empRes2.rows[0];
      if (emp2 && emp2.faceDescriptor) {
        emp = emp2;
      }
    }
    if (!emp || !emp.faceDescriptor) {
      return res.status(400).json({ msg: 'No Face ID enrolled for your account. Please set up your Face ID from your profile settings first.' });
    }

    const stored = typeof emp.faceDescriptor === 'string' ? JSON.parse(emp.faceDescriptor) : emp.faceDescriptor;
    let dist = Infinity;
    if (Array.isArray(stored) && stored.length === 128) {
      let sum = 0;
      for (let i = 0; i < 128; i++) {
        const diff = descriptor[i] - stored[i];
        sum += diff * diff;
      }
      dist = Math.sqrt(sum);
    }

    if (dist >= 0.45) {
      return res.status(401).json({ msg: 'Face verification failed! Face does not match registered employee profile.' });
    }

    // Mark check-in
    const today = getTodayStr();
    const exists = await query('SELECT * FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3', [req.user.id, today, req.user.tenantId]);
    if (exists.rows.length > 0) {
      if (exists.rows[0].status === 'Absent' && !exists.rows[0].checkIn) {
        await query('DELETE FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3', [req.user.id, today, req.user.tenantId]);
      } else {
        return res.status(400).json({ msg: 'Already checked in today' });
      }
    }

    const time = getTimeStr();
    const status = getAttendanceStatus(time);
    if (status === 'TooEarly') {
      return res.status(400).json({ msg: 'TOO_EARLY', reason: 'Check-in starts at 10:00 AM only.' });
    }

    const id = uid();
    const finalStatus = (status === 'HalfDay' || status === 'Blocked') ? 'Half Day' : status;
    await query(
      'INSERT INTO attendance (id,"employeeId","employeeName",department,date,"checkIn",status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [id, req.user.id, emp.name, emp.department || 'General', today, time, finalStatus, req.user.tenantId]
    );

    const r = await query('SELECT * FROM attendance WHERE id=$1 AND "tenantId"=$2', [id, req.user.tenantId]);
    res.json({ ...r.rows[0], faceVerified: true });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});





app.put('/api/attendance/checkout', auth, async (req, res) => {
  try {
    const today = getTodayStr();
    const time  = getTimeStr();
    const [h, m] = time.split(':').map(Number);
    const mins = h * 60 + m;
    // Agar checkout 1:00 PM pe ya pehle ho toh Half Day mark karo
    const rec = await query('SELECT * FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3', [req.user.id, today, req.user.tenantId]);
    if (rec.rows.length === 0) return res.status(404).json({ msg: 'No check-in found for today' });
    let newStatus = rec.rows[0].status;
    if (mins >= 780 && mins <= 840 && (rec.rows[0].status === 'Present' || rec.rows[0].status === 'Late')) {
      newStatus = 'Half Day';
    }
    const r = await query(
      'UPDATE attendance SET "checkOut"=$1, status=$2 WHERE "employeeId"=$3 AND date=$4 AND "tenantId"=$5 RETURNING *',
      [time, newStatus, req.user.id, today, req.user.tenantId]
    );
    res.json({ ...r.rows[0], earlyCheckout: newStatus === 'Half Day' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

app.put('/api/attendance/:id', auth, adminOnly, async (req, res) => {
  try {
    const { checkIn, checkOut, status } = req.body;
    const r = await query(
      'UPDATE attendance SET "checkIn"=$1,"checkOut"=$2,status=$3,"markedByAdmin"=true WHERE id=$4 AND "tenantId"=$5 RETURNING *',
      [checkIn, checkOut, status, req.params.id, req.user.tenantId]
    );
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Admin mark employee attendance (Present, Late, Half Day, Absent) for today or date
app.post('/api/attendance/mark-admin', auth, adminOnly, async (req, res) => {
  try {
    const { employeeId, employeeName, department, status, date, checkIn, checkOut } = req.body;
    if (!employeeId) return res.status(400).json({ msg: 'Employee ID is required.' });

    const targetDate = date || getTodayStr();
    const time = checkIn || getTimeStr();
    const markStatus = status || 'Present';

    let empName = employeeName;
    let empDept = department;
    if (!empName) {
      const uRes = await query('SELECT name, department FROM users WHERE id=$1 AND "tenantId"=$2', [employeeId, req.user.tenantId]);
      if (uRes.rows.length > 0) {
        empName = uRes.rows[0].name;
        empDept = uRes.rows[0].department;
      }
    }

    const rec = await query('SELECT * FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3', [employeeId, targetDate, req.user.tenantId]);
    let result;
    if (rec.rows.length > 0) {
      result = await query(
        'UPDATE attendance SET status=$1, "checkIn"=COALESCE("checkIn", $2), "checkOut"=COALESCE($3, "checkOut"), "markedByAdmin"=true WHERE id=$4 AND "tenantId"=$5 RETURNING *',
        [markStatus, time, checkOut || null, rec.rows[0].id, req.user.tenantId]
      );
    } else {
      const id = uid();
      result = await query(
        'INSERT INTO attendance (id, "employeeId", "employeeName", department, date, "checkIn", "checkOut", status, "markedByAdmin", "tenantId") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9) RETURNING *',
        [id, employeeId, empName || 'Employee', empDept || 'General', targetDate, time, checkOut || null, markStatus, req.user.tenantId]
      );
    }

    res.json(result.rows[0]);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});


// Lunch checkout
app.post('/api/attendance/lunch-out', auth, async (req, res) => {
  try {
    const today = getTodayStr();
    const rec = await query('SELECT * FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3', [req.user.id, today, req.user.tenantId]);
    if (rec.rows.length === 0) return res.status(400).json({ msg: 'No check-in found for today' });
    if (rec.rows[0].lunchOut) return res.status(400).json({ msg: 'Lunch checkout already done' });
    if (!rec.rows[0].checkIn) return res.status(400).json({ msg: 'Please check in first' });
    const time = getTimeStr();
    const r = await query('UPDATE attendance SET "lunchOut"=$1 WHERE "employeeId"=$2 AND date=$3 AND "tenantId"=$4 RETURNING *', [time, req.user.id, today, req.user.tenantId]);
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// Lunch checkin
app.post('/api/attendance/lunch-in', auth, async (req, res) => {
  try {
    // Time restriction: only from 1:00 PM IST
    const nowIST = new Date(new Date().getTime() + 5.5*60*60*1000);
    const totalMins = nowIST.getUTCHours() * 60 + nowIST.getUTCMinutes();
    if (totalMins < 780) return res.status(400).json({ msg: 'LUNCH_TOO_EARLY' }); // before 1:00 PM
    if (totalMins > 850) return res.status(400).json({ msg: 'LUNCH_TOO_LATE' });   // after 2:10 PM

    const today = getTodayStr();

    const rec = await query('SELECT * FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3', [req.user.id, today, req.user.tenantId]);
    if (rec.rows.length === 0) return res.status(400).json({ msg: 'No attendance found for today' });
    if (rec.rows[0].lunchIn) return res.status(400).json({ msg: 'Lunch check-in already done' });
    const time = getTimeStr();
    const [h, m] = time.split(':').map(Number);
    const lunchLate = (h * 60 + m) > (14 * 60 + 10); // after 2:10 PM
    // Revert Half Day if it was auto-marked before employee returned
    await query(
      `UPDATE attendance SET status=CASE WHEN "checkIn" <= '10:10' THEN 'Present' ELSE 'Late' END WHERE id=$1 AND status='Half Day' AND "tenantId"=$2`,
      [rec.rows[0].id, req.user.tenantId]
    );

    const r = await query(
      'UPDATE attendance SET "lunchIn"=$1, "lunchLate"=$2 WHERE "employeeId"=$3 AND date=$4 AND "tenantId"=$5 RETURNING *',
      [time, lunchLate, req.user.id, today, req.user.tenantId]
    );
    res.json({ ...r.rows[0], lunchLateWarning: lunchLate });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});


// Delete single attendance record
app.delete('/api/attendance/:id', auth, adminOnly, async (req, res) => {
  try {
    await query('DELETE FROM attendance WHERE id=$1 AND "tenantId"=$2', [req.params.id, req.user.tenantId]);
    res.json({ msg: 'Record deleted' });
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// ═══════════════════════════════════════════════════════════════════════════════
// LEAVE ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/leave', auth, async (req, res) => {
  try {
    const r = await query('SELECT * FROM leaves WHERE "tenantId"=$1 ORDER BY "submittedAt" DESC', [req.user.tenantId]);
    res.json(r.rows);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

app.get('/api/leave/my', auth, async (req, res) => {
  try {
    const r = await query('SELECT * FROM leaves WHERE "employeeId"=$1 AND "tenantId"=$2 ORDER BY "submittedAt" DESC', [req.user.id, req.user.tenantId]);
    res.json(r.rows);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

app.post('/api/leave', auth, async (req, res) => {
  try {
    const { employeeName, title, startDate, endDate, reason } = req.body;
    const id = uid();
    await query(
      'INSERT INTO leaves (id,"employeeId","employeeName",title,"startDate","endDate",reason,status,"submittedAt","tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
      [id, req.user.id, employeeName, title, startDate, endDate || startDate, reason, 'Pending', getTodayStr(), req.user.tenantId]
    );
    const r = await query('SELECT * FROM leaves WHERE id=$1 AND "tenantId"=$2', [id, req.user.tenantId]);
    res.json(r.rows[0]);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

app.put('/api/leave/:id', auth, adminOnly, async (req, res) => {
  try {
    const r = await query('UPDATE leaves SET status=$1 WHERE id=$2 AND "tenantId"=$3 RETURNING *', [req.body.status, req.params.id, req.user.tenantId]);
    const leave = r.rows[0];

    if (req.body.status === 'Approved') {
  // Sirf aaj ka din insert karo agar leave range mein hai
  const ist = new Date(new Date().getTime() + (5.5*60*60*1000));
  const todayStr = ist.toISOString().split('T')[0];
  const startStr = leave.startDate;
  const endStr   = leave.endDate || leave.startDate;

  // Sirf agar aaj leave range mein hai tabhi insert karo
  if (todayStr >= startStr && todayStr <= endStr) {
    const emp = await query('SELECT name, department FROM users WHERE id=$1 AND "tenantId"=$2', [leave.employeeId, req.user.tenantId]);
    const exists = await query('SELECT id, status FROM attendance WHERE "employeeId"=$1 AND date=$2 AND "tenantId"=$3', [leave.employeeId, todayStr, req.user.tenantId]);
    if (exists.rows.length > 0) {
      if (exists.rows[0].status === 'Absent') {
        await query('UPDATE attendance SET status=$1 WHERE "employeeId"=$2 AND date=$3 AND "tenantId"=$4', ['On Leave', leave.employeeId, todayStr, req.user.tenantId]);
      }
    } else {
      const id = uid();
      await query(
        'INSERT INTO attendance (id,"employeeId","employeeName",department,date,status,"tenantId") VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [id, leave.employeeId, emp.rows[0].name, emp.rows[0].department, todayStr, 'On Leave', req.user.tenantId]
      );
    }
  }
}

    if (req.body.status === 'Rejected') {
      // Revert On Leave back to Absent
      const leave2 = await query('SELECT * FROM leaves WHERE id=$1 AND "tenantId"=$2', [req.params.id, req.user.tenantId]);
      const l = leave2.rows[0];
      const start = new Date((l.startDate) + 'T00:00:00');
      const end   = new Date((l.endDate || l.startDate) + 'T00:00:00');
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        await query(
          'UPDATE attendance SET status=$1 WHERE "employeeId"=$2 AND date=$3 AND status=$4 AND "tenantId"=$5',
          ['Absent', leave.employeeId, dateStr, 'On Leave', req.user.tenantId]
        );
      }
    }

    res.json(leave);
  } catch (e) { res.status(500).json({ msg: e.message }); }
});

// ═══════════════════════════════════════════════════════════════════════════════
// ANALYTICS ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// GET /api/analytics/overview — Summary stats
app.get('/api/analytics/overview', auth, adminOnly, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const today = getTodayStr();

    // Total active employees
    const empR = await query(
      'SELECT COUNT(*) as count FROM users WHERE role=$1 AND "tenantId"=$2 AND status=$3',
      ['employee', tenantId, 'active']
    );
    const totalEmployees = parseInt(empR.rows[0]?.count || 0);

    // Today's attendance breakdown
    const todayR = await query(
      'SELECT status, COUNT(*) as count FROM attendance WHERE date=$1 AND "tenantId"=$2 GROUP BY status',
      [today, tenantId]
    );
    const todayStats = { Present: 0, Late: 0, HalfDay: 0, Absent: 0 };
    todayR.rows.forEach(r => {
      const s = r.status === 'Half Day' ? 'HalfDay' : r.status;
      if (s in todayStats) todayStats[s] = parseInt(r.count);
    });
    todayStats.Absent = Math.max(0, totalEmployees - todayStats.Present - todayStats.Late - todayStats.HalfDay);

    // On leave today
    const leaveR = await query(
      'SELECT COUNT(*) as count FROM leaves WHERE status=$1 AND "tenantId"=$2 AND "startDate"<=$3 AND "endDate">=$3',
      ['Approved', tenantId, today]
    );
    const onLeave = parseInt(leaveR.rows[0]?.count || 0);

    // This month stats
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const monthR = await query(
      'SELECT status, COUNT(*) as count FROM attendance WHERE date>=$1 AND date<=$2 AND "tenantId"=$3 GROUP BY status',
      [monthStart, today, tenantId]
    );
    const monthStats = { Present: 0, Late: 0, HalfDay: 0 };
    monthR.rows.forEach(r => {
      const s = r.status === 'Half Day' ? 'HalfDay' : r.status;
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
app.get('/api/analytics/daily', auth, adminOnly, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const days = Math.min(parseInt(req.query.days) || 30, 90);

    const empR = await query(
      'SELECT COUNT(*) as count FROM users WHERE role=$1 AND "tenantId"=$2 AND status=$3',
      ['employee', tenantId, 'active']
    );
    const totalEmployees = parseInt(empR.rows[0]?.count || 1);

    const attR = await query(
      `SELECT date, status, COUNT(*) as count
       FROM attendance
       WHERE "tenantId"=$1
         AND date >= (CURRENT_DATE - INTERVAL '90 days')::text
       GROUP BY date, status
       ORDER BY date ASC`,
      [tenantId]
    );

    const dateMap = {};
    attR.rows.forEach(r => {
      if (!dateMap[r.date]) dateMap[r.date] = { Present: 0, Late: 0, HalfDay: 0, Absent: 0 };
      const s = r.status === 'Half Day' ? 'HalfDay' : r.status;
      if (['Present', 'Late', 'HalfDay'].includes(s)) {
        dateMap[r.date][s] = parseInt(r.count);
      }
    });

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
app.get('/api/analytics/department', auth, adminOnly, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const today = getTodayStr();
    const monthStart = (() => {
      const n = new Date();
      return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-01`;
    })();

    const deptEmpR = await query(
      'SELECT department, COUNT(*) as total FROM users WHERE role=$1 AND "tenantId"=$2 AND status=$3 GROUP BY department',
      ['employee', tenantId, 'active']
    );

    const deptAttR = await query(
      `SELECT department, COUNT(*) as attended
       FROM attendance
       WHERE "tenantId"=$1 AND date>=$2 AND date<=$3
         AND status IN ('Present','Late','Half Day','HalfDay')
       GROUP BY department`,
      [tenantId, monthStart, today]
    );

    const attMap = {};
    deptAttR.rows.forEach(r => { attMap[r.department] = parseInt(r.attended); });

    const result = deptEmpR.rows.map(r => {
      const dept = r.department || 'General';
      const total = parseInt(r.total);
      const attended = attMap[dept] || 0;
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
app.get('/api/analytics/top-performers', auth, adminOnly, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const limit = Math.min(parseInt(req.query.limit) || 5, 20);
    const monthStart = (() => {
      const n = new Date();
      return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-01`;
    })();
    const today = getTodayStr();

    const r = await query(
      `SELECT pa."employeeId", pa."employeeName", pa.department,
              COUNT(*) FILTER (WHERE pa.status='Present') as present,
              COUNT(*) FILTER (WHERE pa.status='Late') as late,
              COUNT(*) FILTER (WHERE pa.status='Half Day' OR pa.status='HalfDay') as halfday,
              COUNT(*) as total_days,
              pu.photo, pu.avatar
       FROM attendance pa
       LEFT JOIN users pu ON pu.id = pa."employeeId" AND pu."tenantId" = pa."tenantId"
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


export const initPortalDB = initDB;
export { checkAndMarkAbsent, checkAndMarkHalfDay };
export default app;
