import sequelize from './config/database.js';
import User from './models/User.js';
import Payment from './models/Payment.js';
import Subscription from './models/Subscription.js';

// Define Associations
User.hasMany(Payment, { foreignKey: 'userId' });
Payment.belongsTo(User, { foreignKey: 'userId' });

User.hasOne(Subscription, { foreignKey: 'userId' });
Subscription.belongsTo(User, { foreignKey: 'userId' });

// ── Safe column migration helper ──────────────────────────────────────────────
// Adds new columns if they don't exist, without breaking production data.
// Required because sequelize.sync({ alter: false }) won't auto-add columns.
const runMigrations = async () => {
  const migrations = [
    // User model: trialUsed
    `ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "trialUsed" BOOLEAN NOT NULL DEFAULT false`,

    // Subscription model: new fields
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "planType" VARCHAR(255) DEFAULT 'free_trial'`,
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "billingCycle" VARCHAR(255) DEFAULT 'trial'`,
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "purchaseDate" TIMESTAMP WITH TIME ZONE`,
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "activationDate" TIMESTAMP WITH TIME ZONE DEFAULT NOW()`,
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "expiryDate" TIMESTAMP WITH TIME ZONE`,
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "lastPaymentDate" TIMESTAMP WITH TIME ZONE`,
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "renewalDate" TIMESTAMP WITH TIME ZONE`,
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "employeeLimit" INTEGER DEFAULT -1`,
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "features" JSONB DEFAULT '{}'`,
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "razorpayOrderId" VARCHAR(255)`,

    // Backfill expiryDate from old endDate for existing records
    `UPDATE "Subscriptions" SET "expiryDate" = "endDate" WHERE "expiryDate" IS NULL AND "endDate" IS NOT NULL`,

    // Payment model: new fields
    `ALTER TABLE "Payments" ADD COLUMN IF NOT EXISTS "planType" VARCHAR(255)`,
    `ALTER TABLE "Payments" ADD COLUMN IF NOT EXISTS "billingCycle" VARCHAR(255) DEFAULT 'monthly'`,
    `ALTER TABLE "Payments" ADD COLUMN IF NOT EXISTS "expiryDate" TIMESTAMP WITH TIME ZONE`,
  ];

  for (const sql of migrations) {
    try {
      await sequelize.query(sql);
    } catch (err) {
      // Column already exists or constraint issue — safe to ignore
      if (!err.message.includes('already exists') && !err.message.includes('duplicate')) {
        console.warn(`⚠️  Migration skipped: ${err.message.split('\n')[0]}`);
      }
    }
  }

  console.log('✅ Database migrations applied.');
};

const initDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ PostgreSQL Database connected successfully.');
    
    // Sync models (create tables if missing, but don't alter columns)
    await sequelize.sync({ alter: false });
    console.log('✅ Database models synced.');

    // Run safe column migrations for new fields
    await runMigrations();

  } catch (error) {
    if (process.env.DATABASE_URL) {
      console.error('❌ Database connection failed:', error);
    } else {
      console.log('ℹ️ Waiting for DATABASE_URL for PostgreSQL connection...');
    }
  }
};

export { initDB, User, Payment, Subscription };
