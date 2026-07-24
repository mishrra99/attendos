import { Router } from 'express';
import { 
  FeatureItem, PlanConfig, IntegrationItem, ChangelogRelease, DocCategory, DocArticle,
  CompanyPage, JobListing, JobApplication, BlogPost, BlogCategory, PressAsset,
  ContactSubmission, HelpCategory, HelpArticle, CommunityPost, CommunityComment,
  CommunityLike, ApiEndpointDoc, ServiceStatus, IncidentReport, PartnerItem,
  LegalDocument, LegalVersionHistory
} from '../db.js';
import { contactFormLimiter, jobApplicationLimiter, communityPostLimiter } from '../middleware/rateLimiter.js';
import { authenticateToken } from './auth.js';

const router = Router();

// ── 1. FEATURES ─────────────────────────────────────────────────────────────
router.get('/features', async (req, res) => {
  try {
    const { category, search } = req.query;
    const where = { isActive: true };
    if (category && category !== 'All') where.category = category;

    let items = await FeatureItem.findAll({ where, order: [['displayOrder', 'ASC']] });
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(i => i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q));
    }
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 2. PRICING ──────────────────────────────────────────────────────────────
router.get('/pricing', async (req, res) => {
  try {
    const plans = await PlanConfig.findAll({ where: { isActive: true }, order: [['id', 'ASC']] });
    res.json({ success: true, data: plans });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 3. INTEGRATIONS ─────────────────────────────────────────────────────────
router.get('/integrations', async (req, res) => {
  try {
    const { category, search } = req.query;
    const where = { isActive: true };
    if (category && category !== 'All') where.category = category;

    let items = await IntegrationItem.findAll({ where, order: [['id', 'ASC']] });
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(i => i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q));
    }
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 4. CHANGELOG & RSS ──────────────────────────────────────────────────────
router.get('/changelog', async (req, res) => {
  try {
    const releases = await ChangelogRelease.findAll({ 
      where: { isPublished: true }, 
      order: [['releaseDate', 'DESC']] 
    });
    res.json({ success: true, data: releases });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/changelog/rss', async (req, res) => {
  try {
    const releases = await ChangelogRelease.findAll({ 
      where: { isPublished: true }, 
      order: [['releaseDate', 'DESC']],
      limit: 20
    });
    
    let rss = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n<title>AttendOS Changelog</title>\n<link>https://attendos.io/changelog</link>\n<description>Latest updates and release notes from AttendOS</description>\n`;
    for (const rel of releases) {
      rss += `<item>\n<title>${rel.version} - ${rel.title}</title>\n<pubDate>${new Date(rel.releaseDate).toUTCString()}</pubDate>\n<description>${rel.content}</description>\n</item>\n`;
    }
    rss += `</channel>\n</rss>`;

    res.set('Content-Type', 'text/xml');
    res.send(rss);
  } catch (err) {
    res.status(500).send('Error generating RSS feed');
  }
});

// ── 5. DOCUMENTATION ────────────────────────────────────────────────────────
router.get('/docs', async (req, res) => {
  try {
    const { categoryId, search } = req.query;
    const where = { isPublished: true };
    if (categoryId) where.categoryId = categoryId;

    let articles = await DocArticle.findAll({ where, order: [['id', 'ASC']] });
    if (search) {
      const q = search.toLowerCase();
      articles = articles.filter(a => a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q));
    }
    const categories = await DocCategory.findAll({ order: [['displayOrder', 'ASC']] });
    res.json({ success: true, data: { articles, categories } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 6. ABOUT COMPANY ────────────────────────────────────────────────────────
router.get('/about', async (req, res) => {
  try {
    const page = await CompanyPage.findOne() || {
      headline: 'Reimagining Workforce Intelligence',
      subheadline: 'AttendOS brings intelligent attendance tracking and workforce management into one operating system.',
      missionText: 'Replace slow, error-prone punch cards with automated AI vision.',
      visionText: 'Empower 100,000+ businesses worldwide with sub-second attendance telemetry.',
      teamMembers: [
        { name: 'Shrey Mishra', role: 'Founder & CEO', avatar: 'SM' },
        { name: 'Sarah Chen', role: 'Head of Engineering', avatar: 'SC' },
      ],
      stats: [
        { number: '2,500+', label: 'Active Organizations' },
        { number: '500k+', label: 'Daily Check-ins' },
        { number: '99.98%', label: 'System Uptime' },
        { number: '< 0.3s', label: 'AI Match Latency' },
      ]
    };
    res.json({ success: true, data: page });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 7. CAREERS & JOB APPLICATIONS ───────────────────────────────────────────
router.get('/careers', async (req, res) => {
  try {
    const jobs = await JobListing.findAll({ where: { status: 'Open' }, order: [['id', 'DESC']] });
    res.json({ success: true, data: jobs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/careers/apply', jobApplicationLimiter, async (req, res) => {
  try {
    const { jobId, jobTitle, applicantName, applicantEmail, phone, resumeUrl, coverLetter } = req.body;
    if (!jobId || !applicantName || !applicantEmail) {
      return res.status(400).json({ success: false, message: 'Missing required applicant fields.' });
    }

    const application = await JobApplication.create({
      jobId, jobTitle: jobTitle || 'General Application',
      applicantName, applicantEmail, phone, resumeUrl, coverLetter, status: 'New'
    });

    res.json({ success: true, message: 'Application submitted successfully! Our talent team will review it shortly.', applicationId: application.id });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 8. BLOG ─────────────────────────────────────────────────────────────────
router.get('/blog', async (req, res) => {
  try {
    const { search, categoryId, page = 1 } = req.query;
    const limit = 6;
    const offset = (page - 1) * limit;

    const where = { status: 'published' };
    if (categoryId) where.categoryId = categoryId;

    let { count, rows } = await BlogPost.findAndCountAll({
      where,
      order: [['publishDate', 'DESC']],
      limit,
      offset
    });

    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(b => b.title.toLowerCase().includes(q) || b.excerpt.toLowerCase().includes(q));
    }

    const categories = await BlogCategory.findAll();
    res.json({ success: true, data: { posts: rows, total: count, categories } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 9. PRESS KIT ────────────────────────────────────────────────────────────
router.get('/press', async (req, res) => {
  try {
    const assets = await PressAsset.findAll({ order: [['id', 'ASC']] });
    res.json({ success: true, data: assets });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 10. CONTACT FORM ────────────────────────────────────────────────────────
router.post('/contact', contactFormLimiter, async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ success: false, message: 'Name, email, and message are required.' });
    }

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    const submission = await ContactSubmission.create({
      name, email, subject: subject || 'General Inquiry', message, status: 'New', ipAddress: ip
    });

    res.json({ success: true, message: 'Your message has been received! Our support team will get back to you shortly.', id: submission.id });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 11. HELP CENTER ─────────────────────────────────────────────────────────
router.get('/help', async (req, res) => {
  try {
    const { search } = req.query;
    let articles = await HelpArticle.findAll({ where: { isPublished: true } });
    if (search) {
      const q = search.toLowerCase();
      articles = articles.filter(a => a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q));
    }
    const categories = await HelpCategory.findAll();
    res.json({ success: true, data: { articles, categories } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/help/vote', async (req, res) => {
  try {
    const { articleId, voteType } = req.body; // voteType: 'helpful' or 'unhelpful'
    const article = await HelpArticle.findByPk(articleId);
    if (!article) return res.status(404).json({ success: false, message: 'Article not found.' });

    if (voteType === 'helpful') {
      await article.increment('helpfulVotes');
    } else {
      await article.increment('unhelpfulVotes');
    }
    res.json({ success: true, message: 'Vote recorded.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 12. COMMUNITY ───────────────────────────────────────────────────────────
router.get('/community', async (req, res) => {
  try {
    const posts = await CommunityPost.findAll({
      where: { status: 'active' },
      order: [['createdAt', 'DESC']],
      limit: 20
    });
    res.json({ success: true, data: posts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/community/posts', communityPostLimiter, async (req, res) => {
  try {
    const { authorName, title, content, category } = req.body;
    if (!authorName || !title || !content) {
      return res.status(400).json({ success: false, message: 'Missing fields' });
    }
    const post = await CommunityPost.create({
      authorName,
      authorAvatar: authorName.slice(0, 2).toUpperCase(),
      title,
      content,
      category: category || 'General',
      status: 'active'
    });
    res.json({ success: true, data: post });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 13. API REFERENCE ───────────────────────────────────────────────────────
router.get('/api-docs', async (req, res) => {
  try {
    const docs = await ApiEndpointDoc.findAll({ order: [['displayOrder', 'ASC']] });
    res.json({ success: true, data: docs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 14. STATUS PAGE ─────────────────────────────────────────────────────────
router.get('/status', async (req, res) => {
  try {
    const services = await ServiceStatus.findAll();
    const incidents = await IncidentReport.findAll({ order: [['createdAt', 'DESC']], limit: 5 });
    res.json({ success: true, data: { services, incidents, overallHealth: '100% OPERATIONAL' } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 15. PARTNERS ────────────────────────────────────────────────────────────
router.get('/partners', async (req, res) => {
  try {
    const partners = await PartnerItem.findAll();
    res.json({ success: true, data: partners });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── 16. LEGAL DOCUMENTS (Dynamic Versioned CMS) ────────────────────────────
router.get('/legal/:docType', async (req, res) => {
  try {
    const { docType } = req.params;
    const doc = await LegalDocument.findOne({ where: { docType, isPublished: true } });
    if (!doc) return res.status(404).json({ success: false, message: `Legal document '${docType}' not found.` });

    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/legal/:docType/history', async (req, res) => {
  try {
    const { docType } = req.params;
    const history = await LegalVersionHistory.findAll({
      where: { docType },
      order: [['createdAt', 'DESC']]
    });
    res.json({ success: true, data: history });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ═════════════════════════════════════════════════════════════════════════════
// ADMIN CMS MANAGEMENT ENDPOINTS (PROTECTED VIA AUTHENTICATE TOKEN)
// ═════════════════════════════════════════════════════════════════════════════

router.use('/admin', authenticateToken);

// Update/Create Legal Document with Version History
router.post('/admin/legal', async (req, res) => {
  try {
    const { docType, title, content, version, changedBy } = req.body;
    let doc = await LegalDocument.findOne({ where: { docType } });

    if (doc) {
      // Save old version to history
      await LegalVersionHistory.create({
        docType: doc.docType,
        version: doc.version,
        title: doc.title,
        content: doc.content,
        changedBy: changedBy || 'Admin'
      });

      await doc.update({ title, content, version, lastUpdated: new Date() });
    } else {
      doc = await LegalDocument.create({ docType, title, content, version });
    }

    res.json({ success: true, message: 'Legal document published and versioned successfully.', data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin CMS General Item Handlers (Features, Integrations, Changelogs, Jobs, Status Incidents, etc.)
router.post('/admin/changelog', async (req, res) => {
  try {
    const release = await ChangelogRelease.create(req.body);
    res.json({ success: true, data: release });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/admin/jobs', async (req, res) => {
  try {
    const job = await JobListing.create(req.body);
    res.json({ success: true, data: job });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/admin/contact-inbox', async (req, res) => {
  try {
    const messages = await ContactSubmission.findAll({ order: [['submittedAt', 'DESC']] });
    res.json({ success: true, data: messages });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/admin/job-applications', async (req, res) => {
  try {
    const apps = await JobApplication.findAll({ order: [['appliedAt', 'DESC']] });
    res.json({ success: true, data: apps });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

export default router;
