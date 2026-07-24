import sequelize from './config/database.js';
import User from './models/User.js';
import Payment from './models/Payment.js';
import Subscription from './models/Subscription.js';
import {
  FeatureItem, PlanConfig, IntegrationItem, ChangelogRelease, DocCategory, DocArticle,
  CompanyPage, JobListing, JobApplication, BlogPost, BlogCategory, PressAsset,
  ContactSubmission, HelpCategory, HelpArticle, CommunityPost, CommunityComment,
  CommunityLike, ApiEndpointDoc, ServiceStatus, IncidentReport, PartnerItem,
  LegalDocument, LegalVersionHistory
} from './models/CMS.js';

// Define Associations
User.hasMany(Payment, { foreignKey: 'userId' });
Payment.belongsTo(User, { foreignKey: 'userId' });

User.hasOne(Subscription, { foreignKey: 'userId' });
Subscription.belongsTo(User, { foreignKey: 'userId' });

// ── Safe column migration helper ──────────────────────────────────────────────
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
      if (!err.message.includes('already exists') && !err.message.includes('duplicate')) {
        console.warn(`⚠️ Migration skipped: ${err.message.split('\n')[0]}`);
      }
    }
  }

  console.log('✅ Database migrations applied.');
};

// ── Seed Initial Data if Tables are Empty ─────────────────────────────────────
const seedInitialCMSData = async () => {
  try {
    // 1. Legal Documents Seeding
    const legalCount = await LegalDocument.count();
    if (legalCount === 0) {
      await LegalDocument.bulkCreate([
        {
          docType: 'privacy',
          title: 'Privacy Policy',
          version: '2.4.0',
          content: `### 1. Information We Collect
When you use AttendOS, we collect information required to deliver intelligent workforce management services. This includes company contact details, employee names, email addresses, department assignments, and biometric mathematical hashes used for face recognition verification.

- **Biometric Data:** Face recognition data is stored exclusively as non-reversible mathematical vector embeddings.
- **Log & Device Data:** IP addresses, browser user-agents, hardware fingerprints (for hardware binding security), and clock-in timestamp telemetry.

### 2. How We Use Information
We use collected information solely for verifying attendance, calculating shift hours, providing analytics dashboards, detecting fraudulent check-ins, and delivering system status alerts. We never sell or monetize user data.

### 3. Security & Data Retention
All data in transit is encrypted using TLS 1.3, and data at rest is encrypted using AES-256 bit encryption. Customer data is retained for the duration of your active subscription.`
        },
        {
          docType: 'terms',
          title: 'Terms of Service',
          version: '2.4.0',
          content: `### 1. Acceptance of Terms
By creating an AttendOS account or purchasing a subscription plan (Starter, Pro, or Enterprise), you agree to be bound by these Terms of Service and all applicable data compliance laws.

### 2. Service Level Agreement (SLA)
AttendOS guarantees a 99.9% uptime SLA for all Pro and Enterprise subscribers. In the event of unscheduled downtime exceeding 0.1% in a billing period, eligible accounts may request service credits.

### 3. Plan Tier Limits & Usage
Each subscription plan grants access to specific employee limits and feature tiers (e.g., 25 employees for Starter, 200 for Pro). Exceeding employee thresholds requires upgrading to the corresponding plan tier.`
        },
        {
          docType: 'cookies',
          title: 'Cookie Policy',
          version: '2.4.0',
          content: `### Essential Session Cookies
AttendOS uses essential session cookies and local storage tokens to maintain authenticated sessions and preserve UI preferences.

### Preference Storage
Stores your preferred visual theme (dark or light mode) and sidebar state locally in your browser.`
        },
        {
          docType: 'gdpr',
          title: 'GDPR Compliance',
          version: '2.4.0',
          content: `### EU GDPR & Data Protection Standard
AttendOS complies with European General Data Protection Regulation (GDPR) standards for all tenant accounts worldwide.

- **Right to Access:** Admins and employees can export complete data records in JSON and CSV formats at any time.
- **Right to Erasure:** Upon employee termination, all associated biometric embeddings are permanently erased.`
        },
        {
          docType: 'security',
          title: 'Security & Encryption Standards',
          version: '2.4.0',
          content: `### Enterprise Security Standards
- **256-Bit AES Encryption:** Data at rest and in transit.
- **Hardware Binding:** Terminal fingerprinting lock preventing unauthorized access.
- **SOC 2 Type II Aligned:** Audited cloud database infrastructure.`
        }
      ]);
      console.log('✅ Initial Legal Documents seeded.');
    }

    // 2. Service Status Seeding
    const statusCount = await ServiceStatus.count();
    if (statusCount === 0) {
      await ServiceStatus.bulkCreate([
        { serviceName: 'Authentication & JWT Gateways', status: 'Operational', latencyMs: 38, uptimePercent: 99.99 },
        { serviceName: 'AI Face Vision Inference Engine', status: 'Operational', latencyMs: 124, uptimePercent: 99.95 },
        { serviceName: 'PostgreSQL Primary Cluster', status: 'Operational', latencyMs: 14, uptimePercent: 100.00 },
        { serviceName: 'Webhook & Notification Dispatcher', status: 'Operational', latencyMs: 52, uptimePercent: 99.98 },
      ]);
      console.log('✅ Initial Service Statuses seeded.');
    }

    // 3. Features Seeding
    const featureCount = await FeatureItem.count();
    if (featureCount === 0) {
      await FeatureItem.bulkCreate([
        { title: 'Sub-Second AI Vision', slug: 'ai-vision', description: 'Facial recognition match processing under 300ms.', category: 'AI & Vision', icon: 'Zap', displayOrder: 1 },
        { title: 'Real-Time Telemetry', slug: 'live-telemetry', description: 'Live check-in activity stream with instant WebSocket updates.', category: 'Analytics', icon: 'Activity', displayOrder: 2 },
        { title: 'Automated Payroll Export', slug: 'payroll-export', description: 'One-click CSV/PDF export formatted for Razorpay and HRMS.', category: 'Payroll', icon: 'FileText', displayOrder: 3 },
        { title: 'Hardware Binding Security', slug: 'hardware-lock', description: 'Bind terminal sessions to specific hardware devices.', category: 'Security', icon: 'Lock', displayOrder: 4 },
      ]);
      console.log('✅ Initial Features seeded.');
    }

    // 4. Integrations Seeding
    const integrationCount = await IntegrationItem.count();
    if (integrationCount === 0) {
      await IntegrationItem.bulkCreate([
        { name: 'Slack Bot', slug: 'slack', description: 'Instant shift check-in notifications in Slack channels.', category: 'Communication', status: 'Available' },
        { name: 'WhatsApp Business', slug: 'whatsapp', description: 'Automated leave requests and attendance alerts on WhatsApp.', category: 'Notifications', status: 'Available' },
        { name: 'Razorpay Payroll', slug: 'razorpay', description: 'Automated monthly working hours sync for salary processing.', category: 'Payroll', status: 'Available' },
        { name: 'Zapier & Webhooks', slug: 'zapier', description: 'Connect attendance triggers to 5,000+ cloud apps.', category: 'Automation', status: 'Available' },
      ]);
      console.log('✅ Initial Integrations seeded.');
    }

    // 5. Changelog Seeding
    const changelogCount = await ChangelogRelease.count();
    if (changelogCount === 0) {
      await ChangelogRelease.bulkCreate([
        { version: 'v2.4.0', title: 'Mobile Responsive Navigation & Quick Access', category: 'Feature', highlights: ['Mobile Drawer sidebar', 'Direct Landing page logout access', 'WebSocket stability fix'], content: 'Released full mobile responsive navigation drawer and instant header login/logout access.' },
        { version: 'v2.3.0', title: 'Financial Intelligence & Hardware Binding', category: 'Security', highlights: ['Gantt Timeline Revenue analytics', 'Hardware Lock Terminal Fingerprinting', 'Auto Subscription Expiry'], content: 'Introduced Gantt-like financial analytics and terminal hardware security.' },
      ]);
      console.log('✅ Initial Changelog seeded.');
    }

  } catch (err) {
    console.warn('⚠️ CMS Seeding warning:', err.message);
  }
};

const initDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ PostgreSQL Database connected successfully.');
    
    // Sync models (create tables if missing)
    await sequelize.sync({ alter: false });
    console.log('✅ Database models synced.');

    // Run safe column migrations
    await runMigrations();

    // Seed initial production CMS data
    await seedInitialCMSData();

  } catch (error) {
    if (process.env.DATABASE_URL) {
      console.error('❌ Database connection failed:', error);
    } else {
      console.log('ℹ️ Waiting for DATABASE_URL for PostgreSQL connection...');
    }
  }
};

export {
  initDB, User, Payment, Subscription,
  FeatureItem, PlanConfig, IntegrationItem, ChangelogRelease, DocCategory, DocArticle,
  CompanyPage, JobListing, JobApplication, BlogPost, BlogCategory, PressAsset,
  ContactSubmission, HelpCategory, HelpArticle, CommunityPost, CommunityComment,
  CommunityLike, ApiEndpointDoc, ServiceStatus, IncidentReport, PartnerItem,
  LegalDocument, LegalVersionHistory
};

