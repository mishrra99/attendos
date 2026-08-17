import sequelize from './database.js';

// Raw SQL for Portal Tables (Preserving Schema exactly as in legacy portal)
const PORTAL_TABLES = [
  `CREATE TABLE IF NOT EXISTS portal_users (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    email       TEXT UNIQUE,
    phone       TEXT,
    password    TEXT NOT NULL,
    role        TEXT DEFAULT 'employee',
    department  TEXT,
    avatar      TEXT,
    photo       TEXT,
    status      TEXT DEFAULT 'active',
    "createdAt" TEXT DEFAULT CURRENT_DATE,
    "deviceId"  TEXT,
    "plainPassword" TEXT,
    "tenantId"  TEXT,
    "companyName" TEXT,
    "companyLogo" TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS portal_attendance (
    id              TEXT PRIMARY KEY,
    "employeeId"    TEXT NOT NULL,
    "employeeName"  TEXT NOT NULL,
    department      TEXT,
    date            TEXT NOT NULL,
    "checkIn"       TEXT,
    "checkOut"      TEXT,
    status          TEXT DEFAULT 'Absent',
    "markedByAdmin" BOOLEAN DEFAULT false,
    "isHalfDay"     BOOLEAN DEFAULT false,
    "lunchOut"      TEXT,
    "lunchIn"       TEXT,
    "lunchLate"     BOOLEAN DEFAULT false,
    "tenantId"      TEXT,
    UNIQUE("employeeId", date)
  )`,
  `CREATE TABLE IF NOT EXISTS portal_leaves (
    id              TEXT PRIMARY KEY,
    "employeeId"    TEXT NOT NULL,
    "employeeName"  TEXT NOT NULL,
    title           TEXT NOT NULL,
    "startDate"     TEXT NOT NULL,
    "endDate"       TEXT,
    reason          TEXT,
    status          TEXT DEFAULT 'Pending',
    "submittedAt"   TEXT,
    "tenantId"      TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS portal_company_about (
    "tenantId"      TEXT PRIMARY KEY,
    "companyName"   TEXT,
    "aboutText"     TEXT,
    "tagline"       TEXT,
    "industry"      TEXT,
    "website"       TEXT,
    "location"      TEXT,
    "phone"         TEXT,
    "email"         TEXT,
    "officeHours"   TEXT,
    "instructions"  TEXT,
    "updatedAt"     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`
];

export const initPortalTables = async () => {
  try {
    for (const sql of PORTAL_TABLES) {
      await sequelize.query(sql);
    }

    // Dynamic Migration: Add new columns if they don't exist
    const tables = ['portal_users', 'portal_attendance', 'portal_leaves'];
    for (const table of tables) {
      try {
        await sequelize.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS "tenantId" TEXT;`);
      } catch (e) {
        if (!e.message.includes('duplicate column name') && !e.message.includes('duplicate column')) {
          console.warn(`Could not add tenantId to ${table}:`, e.message);
        }
      }
    }

    // Dynamic Migration for company branding
    try {
      await sequelize.query(`ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS "companyName" TEXT;`);
    } catch (e) {
      if (!e.message.includes('duplicate column')) console.warn(`Could not add companyName:`, e.message);
    }
    try {
      await sequelize.query(`ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS "companyLogo" TEXT;`);
    } catch (e) {
      if (!e.message.includes('duplicate column')) console.warn(`Could not add companyLogo:`, e.message);
    }

    console.log('✅ Portal tables initialized/migrated successfully.');
  } catch (error) {
    console.error('❌ Failed to initialize portal tables:', error);
  }
};

// Raw Query Helper for Portal logic (Preserving legacy behavior)
export const portalQuery = async (text, params) => {
  // Convert $1, $2... to ? for Sequelize array replacements
  const sequelizeSql = text.replace(/\$(\d+)/g, '?');
  return await sequelize.query(sequelizeSql, {
    replacements: params,
    type: sequelize.QueryTypes.SELECT,
    raw: true
  }).then(rows => ({ rows, rowCount: rows.length }));
};

// Specialized execute for non-SELECT (Update/Insert)
export const portalExecute = async (text, params) => {
  const sequelizeSql = text.replace(/\$(\d+)/g, '?');
  const [results, metadata] = await sequelize.query(sequelizeSql, {
    replacements: params
  });
  // Return rowCount compatible with legacy logic
  return { rows: results, rowCount: metadata.rowCount || (Array.isArray(results) ? results.length : 0) };
};
