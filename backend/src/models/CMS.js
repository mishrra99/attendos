import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// ── PRODUCT MODULES ─────────────────────────────────────────────────────────

export const FeatureItem = sequelize.define('FeatureItem', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  description: { type: DataTypes.TEXT, allowNull: false },
  category: { type: DataTypes.STRING, defaultValue: 'General' },
  icon: { type: DataTypes.STRING, defaultValue: 'Zap' },
  displayOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  metadata: { type: DataTypes.JSONB, defaultValue: {} },
});

export const PlanConfig = sequelize.define('PlanConfig', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  planType: { type: DataTypes.STRING, allowNull: false, unique: true },
  planName: { type: DataTypes.STRING, allowNull: false },
  monthlyPrice: { type: DataTypes.INTEGER, allowNull: false },
  yearlyPrice: { type: DataTypes.INTEGER, allowNull: false },
  employeeLimit: { type: DataTypes.INTEGER, defaultValue: -1 },
  badgeText: { type: DataTypes.STRING },
  description: { type: DataTypes.STRING },
  featuresList: { type: DataTypes.JSONB, defaultValue: [] },
  isPopular: { type: DataTypes.BOOLEAN, defaultValue: false },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
});

export const IntegrationItem = sequelize.define('IntegrationItem', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  logoUrl: { type: DataTypes.TEXT },
  description: { type: DataTypes.TEXT, allowNull: false },
  category: { type: DataTypes.STRING, defaultValue: 'General' },
  docUrl: { type: DataTypes.TEXT },
  setupGuide: { type: DataTypes.TEXT },
  status: { type: DataTypes.STRING, defaultValue: 'Available' }, // Available, Coming Soon, Beta
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
});

export const ChangelogRelease = sequelize.define('ChangelogRelease', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  version: { type: DataTypes.STRING, allowNull: false },
  title: { type: DataTypes.STRING, allowNull: false },
  releaseDate: { type: DataTypes.DATEONLY, defaultValue: DataTypes.NOW },
  category: { type: DataTypes.STRING, defaultValue: 'Feature' }, // Feature, Improvement, Bug Fix, Security
  content: { type: DataTypes.TEXT, allowNull: false },
  highlights: { type: DataTypes.JSONB, defaultValue: [] },
  isPublished: { type: DataTypes.BOOLEAN, defaultValue: true },
});

export const DocCategory = sequelize.define('DocCategory', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  description: { type: DataTypes.TEXT },
  displayOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
});

export const DocArticle = sequelize.define('DocArticle', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  categoryId: { type: DataTypes.INTEGER, allowNull: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  version: { type: DataTypes.STRING, defaultValue: 'v2.4' },
  views: { type: DataTypes.INTEGER, defaultValue: 0 },
  isPublished: { type: DataTypes.BOOLEAN, defaultValue: true },
  relatedDocIds: { type: DataTypes.JSONB, defaultValue: [] },
});

// ── COMPANY MODULES ─────────────────────────────────────────────────────────

export const CompanyPage = sequelize.define('CompanyPage', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  headline: { type: DataTypes.STRING, defaultValue: 'Reimagining Workforce Intelligence' },
  subheadline: { type: DataTypes.TEXT },
  missionText: { type: DataTypes.TEXT },
  visionText: { type: DataTypes.TEXT },
  teamMembers: { type: DataTypes.JSONB, defaultValue: [] },
  timeline: { type: DataTypes.JSONB, defaultValue: [] },
  stats: { type: DataTypes.JSONB, defaultValue: [] },
  awards: { type: DataTypes.JSONB, defaultValue: [] },
});

export const JobListing = sequelize.define('JobListing', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  department: { type: DataTypes.STRING, defaultValue: 'Engineering' },
  location: { type: DataTypes.STRING, defaultValue: 'Remote' },
  jobType: { type: DataTypes.STRING, defaultValue: 'Full-Time' },
  description: { type: DataTypes.TEXT, allowNull: false },
  requirements: { type: DataTypes.JSONB, defaultValue: [] },
  status: { type: DataTypes.STRING, defaultValue: 'Open' }, // Open, Closed
});

export const JobApplication = sequelize.define('JobApplication', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  jobId: { type: DataTypes.INTEGER, allowNull: false },
  jobTitle: { type: DataTypes.STRING, allowNull: false },
  applicantName: { type: DataTypes.STRING, allowNull: false },
  applicantEmail: { type: DataTypes.STRING, allowNull: false },
  phone: { type: DataTypes.STRING },
  resumeUrl: { type: DataTypes.TEXT },
  coverLetter: { type: DataTypes.TEXT },
  status: { type: DataTypes.STRING, defaultValue: 'New' }, // New, Reviewing, Shortlisted, Rejected
  appliedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
});

export const BlogCategory = sequelize.define('BlogCategory', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
});

export const BlogPost = sequelize.define('BlogPost', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  excerpt: { type: DataTypes.TEXT },
  content: { type: DataTypes.TEXT, allowNull: false },
  categoryId: { type: DataTypes.INTEGER },
  categoryName: { type: DataTypes.STRING, defaultValue: 'Engineering' },
  tags: { type: DataTypes.JSONB, defaultValue: [] },
  authorName: { type: DataTypes.STRING, defaultValue: 'AttendOS Team' },
  coverImage: { type: DataTypes.TEXT },
  status: { type: DataTypes.STRING, defaultValue: 'published' }, // draft, published
  publishDate: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  seoTitle: { type: DataTypes.STRING },
  seoDescription: { type: DataTypes.TEXT },
});

export const PressAsset = sequelize.define('PressAsset', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  assetType: { type: DataTypes.STRING, defaultValue: 'Logo' }, // Logo, Guideline, Photo, Release
  fileUrl: { type: DataTypes.TEXT },
  format: { type: DataTypes.STRING, defaultValue: 'PNG' },
  fileSize: { type: DataTypes.STRING, defaultValue: '2 MB' },
  description: { type: DataTypes.TEXT },
});

export const ContactSubmission = sequelize.define('ContactSubmission', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false },
  subject: { type: DataTypes.STRING, defaultValue: 'General Inquiry' },
  message: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.STRING, defaultValue: 'New' }, // New, Read, Replied
  ipAddress: { type: DataTypes.STRING },
  submittedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
});

// ── RESOURCES MODULES ────────────────────────────────────────────────────────

export const HelpCategory = sequelize.define('HelpCategory', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  description: { type: DataTypes.TEXT },
  icon: { type: DataTypes.STRING, defaultValue: 'HelpCircle' },
});

export const HelpArticle = sequelize.define('HelpArticle', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  categoryId: { type: DataTypes.INTEGER },
  categoryName: { type: DataTypes.STRING, defaultValue: 'General' },
  content: { type: DataTypes.TEXT, allowNull: false },
  helpfulVotes: { type: DataTypes.INTEGER, defaultValue: 0 },
  unhelpfulVotes: { type: DataTypes.INTEGER, defaultValue: 0 },
  views: { type: DataTypes.INTEGER, defaultValue: 0 },
  isPublished: { type: DataTypes.BOOLEAN, defaultValue: true },
});

export const CommunityPost = sequelize.define('CommunityPost', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  authorId: { type: DataTypes.STRING },
  authorName: { type: DataTypes.STRING, allowNull: false },
  authorAvatar: { type: DataTypes.STRING },
  title: { type: DataTypes.STRING, allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  category: { type: DataTypes.STRING, defaultValue: 'General' },
  likesCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  commentsCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  status: { type: DataTypes.STRING, defaultValue: 'active' }, // active, flagged, hidden
});

export const CommunityComment = sequelize.define('CommunityComment', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  postId: { type: DataTypes.INTEGER, allowNull: false },
  authorName: { type: DataTypes.STRING, allowNull: false },
  authorAvatar: { type: DataTypes.STRING },
  content: { type: DataTypes.TEXT, allowNull: false },
  likesCount: { type: DataTypes.INTEGER, defaultValue: 0 },
});

export const CommunityLike = sequelize.define('CommunityLike', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  postId: { type: DataTypes.INTEGER },
  commentId: { type: DataTypes.INTEGER },
  userId: { type: DataTypes.STRING },
});

export const ApiEndpointDoc = sequelize.define('ApiEndpointDoc', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  method: { type: DataTypes.STRING, defaultValue: 'GET' },
  path: { type: DataTypes.STRING, allowNull: false },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT },
  category: { type: DataTypes.STRING, defaultValue: 'Attendance' },
  headersJSON: { type: DataTypes.JSONB, defaultValue: [] },
  reqBodyJSON: { type: DataTypes.JSONB, defaultValue: {} },
  resBodyJSON: { type: DataTypes.JSONB, defaultValue: {} },
  codeSnippets: { type: DataTypes.JSONB, defaultValue: {} },
  displayOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
});

export const ServiceStatus = sequelize.define('ServiceStatus', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  serviceName: { type: DataTypes.STRING, allowNull: false, unique: true },
  status: { type: DataTypes.STRING, defaultValue: 'Operational' }, // Operational, Degraded, Outage
  latencyMs: { type: DataTypes.INTEGER, defaultValue: 45 },
  uptimePercent: { type: DataTypes.FLOAT, defaultValue: 99.98 },
});

export const IncidentReport = sequelize.define('IncidentReport', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  severity: { type: DataTypes.STRING, defaultValue: 'Minor' }, // Minor, Major, Critical
  status: { type: DataTypes.STRING, defaultValue: 'Resolved' }, // Investigating, Monitoring, Resolved
  impactedServices: { type: DataTypes.JSONB, defaultValue: [] },
  updates: { type: DataTypes.JSONB, defaultValue: [] },
  resolvedAt: { type: DataTypes.DATE },
});

export const PartnerItem = sequelize.define('PartnerItem', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  logoUrl: { type: DataTypes.TEXT },
  category: { type: DataTypes.STRING, defaultValue: 'System Integrator' }, // System Integrator, Reseller, Technology
  description: { type: DataTypes.TEXT },
  websiteUrl: { type: DataTypes.TEXT },
  partnerLevel: { type: DataTypes.STRING, defaultValue: 'Certified' },
});

// ── LEGAL MODULES ───────────────────────────────────────────────────────────

export const LegalDocument = sequelize.define('LegalDocument', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  docType: { type: DataTypes.STRING, allowNull: false, unique: true }, // privacy, terms, cookies, gdpr, security
  title: { type: DataTypes.STRING, allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  version: { type: DataTypes.STRING, defaultValue: '2.4.0' },
  metaDescription: { type: DataTypes.TEXT },
  lastUpdated: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  isPublished: { type: DataTypes.BOOLEAN, defaultValue: true },
});

export const LegalVersionHistory = sequelize.define('LegalVersionHistory', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  docType: { type: DataTypes.STRING, allowNull: false },
  version: { type: DataTypes.STRING, allowNull: false },
  title: { type: DataTypes.STRING, allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  changedBy: { type: DataTypes.STRING, defaultValue: 'Admin System' },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
});
