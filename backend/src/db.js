import sequelize from './config/database.js';
import User from './models/User.js';
import Payment from './models/Payment.js';
import Subscription from './models/Subscription.js';
import ScheduledReport from './models/ScheduledReport.js';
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

User.hasMany(ScheduledReport, { foreignKey: 'userId' });
ScheduledReport.belongsTo(User, { foreignKey: 'userId' });

// ── Safe column migration helper ──────────────────────────────────────────────
const runMigrations = async () => {
  const migrations = [
    // User model: trialUsed and faceDescriptor
    `ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "trialUsed" BOOLEAN NOT NULL DEFAULT false`,
    `ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "faceDescriptor" JSONB`,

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
    `ALTER TABLE "Subscriptions" ADD COLUMN IF NOT EXISTS "userEmail" VARCHAR(255)`,

    // Backfill expiryDate from old endDate for existing records
    `UPDATE "Subscriptions" SET "expiryDate" = "endDate" WHERE "expiryDate" IS NULL AND "endDate" IS NOT NULL`,

    // Backfill userEmail from Users table join for existing subscription rows
    `UPDATE "Subscriptions" s SET "userEmail" = u.email FROM "Users" u WHERE s."userId"::uuid = u.id AND s."userEmail" IS NULL`,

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
        { name: 'WhatsApp Business API', slug: 'whatsapp', description: 'Automated leave requests and attendance alerts on WhatsApp.', category: 'Notifications', status: 'Available' },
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

    // 6. Job Listings Seeding (Careers)
    const jobCount = await JobListing.count();
    if (jobCount === 0) {
      await JobListing.bulkCreate([
        { title: 'Senior Full-Stack Engineer (React & Node.js)', department: 'Engineering', location: 'Remote', jobType: 'Full-Time', description: 'Build high-performance real-time workforce telemetry pipelines and mobile drawer interfaces.', status: 'Open' },
        { title: 'AI Computer Vision Specialist (PyTorch / ONNX)', department: 'AI Lab', location: 'Remote', jobType: 'Full-Time', description: 'Optimize face recognition inference models to achieve <300ms match latency.', status: 'Open' },
        { title: 'Product Marketing Manager', department: 'Growth', location: 'Hybrid / Remote', jobType: 'Full-Time', description: 'Lead product positioning, enterprise campaigns, and customer success stories.', status: 'Open' },
        { title: 'Enterprise Customer Success Specialist', department: 'Operations', location: 'Remote', jobType: 'Full-Time', description: 'Manage tier-1 enterprise accounts, onboarding workflows, and technical support.', status: 'Open' },
      ]);
      console.log('✅ Initial Job Listings seeded.');
    }

    // 7. Blog Posts Seeding
    const blogCount = await BlogPost.count();
    if (blogCount === 0) {
      await BlogPost.bulkCreate([
        { title: 'How AI Face Recognition Replaces Legacy Punch Cards', slug: 'ai-face-recognition-guide', categoryName: 'AI & Vision', excerpt: 'Discover how computer vision models reduce buddy punching and cut attendance processing time by 90%.', content: 'Legacy punch cards and biometric fingerprint scanners suffer from hardware wear and buddy punching. AttendOS uses non-reversible mathematical face embeddings to verify identities in under 300 milliseconds.', status: 'published', publishDate: new Date() },
        { title: 'Scaling Attendance Telemetry Pipelines for 100,000+ Workers', slug: 'scaling-attendance-telemetry', categoryName: 'Engineering', excerpt: 'An engineering deep dive into real-time PostgreSQL database indexing and WebSocket updates.', content: 'Handling peak shift check-ins requires sub-second database indexing and efficient WebSocket connection pooling. Learn how AttendOS scales backend routes seamlessly.', status: 'published', publishDate: new Date() },
        { title: 'Hardware Binding Security: Protecting Admin Terminals', slug: 'hardware-binding-security', categoryName: 'Security', excerpt: 'Why hardware-verified terminal fingerprinting is critical for enterprise access control.', content: 'Hardware binding binds an admin session to specific hardware fingerprints, preventing unauthorized password decryption across untrusted devices.', status: 'published', publishDate: new Date() },
      ]);
      console.log('✅ Initial Blog Posts seeded.');
    }

    // 8. Help Articles Seeding
    const helpCount = await HelpArticle.count();
    if (helpCount === 0) {
      await HelpArticle.bulkCreate([
        { title: 'How do I setup AI Face Recognition for check-ins?', slug: 'setup-ai-face-recognition', categoryName: 'Getting Started', content: 'Navigate to Admin Portal > Employee Enrollment. Click "Add Face Profile" and capture 3 camera angles for the employee.', helpfulVotes: 42, unhelpfulVotes: 1, isPublished: true },
        { title: 'What happens if an employee changes their phone or device?', slug: 'reset-device-binding', categoryName: 'Troubleshooting', content: 'Admins can click "Reset Device Binding" in the Admin Portal under User Management to allow the employee to log in on their new device.', helpfulVotes: 28, unhelpfulVotes: 0, isPublished: true },
        { title: 'How does the Starter vs Pro plan limit work?', slug: 'plan-limits-explained', categoryName: 'Billing', content: 'Starter plan supports up to 25 active employees. Pro plan supports up to 200 employees with full AI face recognition.', helpfulVotes: 35, unhelpfulVotes: 2, isPublished: true },
        { title: 'How to export monthly attendance logs for payroll processing?', slug: 'export-payroll-reports', categoryName: 'Reports', content: 'Navigate to Attendance Portal > Export Reports to generate CSV or PDF summary sheets formatted for Razorpay and HRMS.', helpfulVotes: 51, unhelpfulVotes: 1, isPublished: true },
      ]);
      console.log('✅ Initial Help Articles seeded.');
    }

    // 9. API Reference Seeding
    const apiDocCount = await ApiEndpointDoc.count();
    if (apiDocCount === 0) {
      await ApiEndpointDoc.bulkCreate([
        { method: 'POST', path: '/api/portal/attendance/checkin', title: 'Employee Check-in API', category: 'Attendance', description: 'Records employee check-in timestamp and attendance status.', sampleCurl: 'curl -X POST https://attendos.io/api/portal/attendance/checkin \\\n  -H "Authorization: Bearer <JWT_TOKEN>" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"employeeName": "Sarah Chen", "department": "Engineering"}\'', displayOrder: 1 },
        { method: 'GET', path: '/api/portal/attendance', title: 'Fetch Attendance Logs', category: 'Attendance', description: 'Retrieves complete attendance records for the tenant workspace.', sampleCurl: 'curl -X GET https://attendos.io/api/portal/attendance \\\n  -H "Authorization: Bearer <JWT_TOKEN>"', displayOrder: 2 },
        { method: 'POST', path: '/api/portal/auth/employee-login', title: 'Employee Authentication', category: 'Auth', description: 'Authenticates employee credentials and returns session JWT token.', sampleCurl: 'curl -X POST https://attendos.io/api/portal/auth/employee-login \\\n  -H "Content-Type: application/json" \\\n  -d \'{"id": "EMP101", "password": "password123"}\'', displayOrder: 3 },
      ]);
      console.log('✅ Initial API Docs seeded.');
    }

    // 10. Partners Seeding
    const partnerCount = await PartnerItem.count();
    if (partnerCount === 0) {
      await PartnerItem.bulkCreate([
        { name: 'Slack Technologies', category: 'Communication', description: 'Instant shift check-in notifications and daily attendance summaries.', partnerLevel: 'Premier' },
        { name: 'Razorpay Payroll', category: 'Financial', description: 'Automated monthly working hours and attendance data sync.', partnerLevel: 'Strategic' },
        { name: 'Matrix Biometrics', category: 'Hardware', description: 'Direct TCP/IP hardware integration for physical biometric Readers.', partnerLevel: 'Certified' },
        { name: 'Zoho HRMS', category: 'Enterprise', description: 'Enterprise employee roster synchronization and leave management.', partnerLevel: 'Certified' },
      ]);
      console.log('✅ Initial Partners seeded.');
    }

    // 11. Community Posts Seeding
    const communityCount = await CommunityPost.count();
    if (communityCount === 0) {
      await CommunityPost.bulkCreate([
        { authorName: 'Alex Rivera', authorAvatar: 'AR', title: 'Best practices for setting up facial recognition in low-light environments', content: 'We recently deployed AttendOS in a warehouse environment with dynamic lighting. Adding a soft LED ring light near the tablet check-in station increased match accuracy to 99.8%.', category: 'Hardware & Setup', likesCount: 24, commentsCount: 5, status: 'active' },
        { authorName: 'Priya Sharma', authorAvatar: 'PS', title: 'Automating monthly payroll exports with Razorpay webhooks', content: 'Here is how we configured automatic monthly CSV reports to sync directly into our accounting software every 1st of the month.', category: 'Payroll & Integrations', likesCount: 18, commentsCount: 3, status: 'active' },
      ]);
      console.log('✅ Initial Community Posts seeded.');
    }

    // 12. Press Assets Seeding
    const pressCount = await PressAsset.count();
    if (pressCount === 0) {
      await PressAsset.bulkCreate([
        { title: 'AttendOS Primary Brand Assets Pack', assetType: 'Logo', format: 'PNG, SVG, EPS', fileSize: '4.2 MB', description: 'High-resolution logo marks in light, dark, and vector formats.' },
        { title: 'Brand Guidelines & Typography Spec', assetType: 'Guideline', format: 'PDF Document', fileSize: '1.8 MB', description: 'Official hex colors (#6366F1, #0F172A) and font specs (Outfit, Inter).' },
      ]);
      console.log('✅ Initial Press Assets seeded.');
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
  initDB, User, Payment, Subscription, ScheduledReport,
  FeatureItem, PlanConfig, IntegrationItem, ChangelogRelease, DocCategory, DocArticle,
  CompanyPage, JobListing, JobApplication, BlogPost, BlogCategory, PressAsset,
  ContactSubmission, HelpCategory, HelpArticle, CommunityPost, CommunityComment,
  CommunityLike, ApiEndpointDoc, ServiceStatus, IncidentReport, PartnerItem,
  LegalDocument, LegalVersionHistory
};

