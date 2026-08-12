/**
 * Subscription Middleware — AttendOS
 * 
 * Central RBAC enforcement layer. All feature-level access control
 * happens here, server-side. Never trust frontend values.
 */

import { Subscription } from '../db.js';

// ── Plan Definitions ──────────────────────────────────────────────────────────
// Canonical source of truth for plan features and limits.
// Any frontend display must match this exactly.
export const PLAN_FEATURES = {
  free_trial: {
    employeeLimit: -1,         // unlimited
    aiRecognition: true,
    analytics: true,
    reports: true,
    multiAdmin: true,
    prioritySupport: true,
    advancedReports: true,
    roleManagement: true,
    allFeatures: true,
  },
  starter: {
    employeeLimit: 25,
    aiRecognition: false,
    analytics: false,
    reports: true,
    multiAdmin: false,
    prioritySupport: false,
    advancedReports: false,
    roleManagement: false,
    allFeatures: false,
  },
  pro: {
    employeeLimit: 200,
    aiRecognition: true,
    analytics: true,
    reports: true,
    multiAdmin: false,
    prioritySupport: true,
    advancedReports: true,
    roleManagement: false,
    allFeatures: false,
  },
  enterprise: {
    employeeLimit: -1,         // unlimited
    aiRecognition: true,
    analytics: true,
    reports: true,
    multiAdmin: true,
    prioritySupport: true,
    advancedReports: true,
    roleManagement: true,
    allFeatures: true,
  },
};

// ── Pricing (canonical, server-side only) ─────────────────────────────────────
export const PLAN_PRICING = {
  starter:    { monthly: 799,  yearly: 7999  },
  pro:        { monthly: 2399, yearly: 23999 },
  enterprise: { monthly: 6399, yearly: 63999 },
};

// ── Plan Display Names ────────────────────────────────────────────────────────
export const PLAN_DISPLAY_NAMES = {
  free_trial: 'Free Trial',
  starter:    'Starter',
  pro:        'Pro',
  enterprise: 'Enterprise',
};

// ── Helper: Check if subscription is currently valid ─────────────────────────
export const isSubscriptionActive = (subscription) => {
  if (!subscription) return false;
  if (!['active', 'trial'].includes(subscription.status)) return false;
  if (!subscription.expiryDate) return false;
  return new Date(subscription.expiryDate) > new Date();
};

// ── Memory Cache for Subscriptions (30s TTL for fast API responses) ──────────
const subCache = new Map();
const CACHE_TTL_MS = 30000;

export const clearSubscriptionCache = (userId) => {
  if (userId) {
    subCache.delete(String(userId));
  } else {
    subCache.clear();
  }
};

// ── Helper: Get subscription for user (auto-expires if needed) ───────────────
export const getUserSubscription = async (userId) => {
  try {
    const key = String(userId);
    const cached = subCache.get(key);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
      return cached.data;
    }

    const { Op } = await import('sequelize');
    const sub = await Subscription.findOne({
      where: {
        [Op.or]: [
          { userId: String(userId) },
          ...(typeof userId === 'string' && userId.includes('@') ? [{ userId }] : [])
        ]
      },
      order: [['updatedAt', 'DESC'], ['createdAt', 'DESC']],
    });

    if (!sub) {
      subCache.set(key, { data: null, timestamp: Date.now() });
      return null;
    }

    // Check expiry for active or trial subscriptions
    if (['active', 'trial'].includes(sub.status) && sub.expiryDate && new Date(sub.expiryDate) <= new Date()) {
      await sub.update({ status: 'expired' });
      sub.status = 'expired';
    }

    subCache.set(key, { data: sub, timestamp: Date.now() });
    return sub;
  } catch (err) {
    console.warn('⚠️ getUserSubscription error:', err.message);
    return null;
  }
};

// ── Middleware: Require any active subscription ───────────────────────────────
// Attaches `req.subscription` for downstream use.
export const requireActiveSubscription = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const sub = await getUserSubscription(userId);

    if (!sub || !isSubscriptionActive(sub)) {
      return res.status(403).json({
        success: false,
        code: 'SUBSCRIPTION_EXPIRED',
        message: 'Your subscription has expired. Please renew to continue.',
      });
    }

    req.subscription = sub;
    next();
  } catch (err) {
    console.error('❌ Subscription middleware error:', err);
    res.status(500).json({ success: false, message: 'Subscription check failed.' });
  }
};

// ── Middleware: Require specific plan tier(s) ─────────────────────────────────
// Usage: requirePlan('pro', 'enterprise')
export const requirePlan = (...allowedPlanTypes) => async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const sub = await getUserSubscription(userId);

    if (!sub || !isSubscriptionActive(sub)) {
      return res.status(403).json({
        success: false,
        code: 'SUBSCRIPTION_EXPIRED',
        message: 'Your subscription has expired. Please renew to continue.',
      });
    }

    if (!allowedPlanTypes.includes(sub.planType)) {
      const requiredPlan = allowedPlanTypes.includes('enterprise') ? 'Enterprise' : 'Pro';
      return res.status(403).json({
        success: false,
        code: 'PLAN_UPGRADE_REQUIRED',
        message: `This feature requires the ${requiredPlan} plan or higher.`,
        requiredPlans: allowedPlanTypes,
        currentPlan: sub.planType,
      });
    }

    req.subscription = sub;
    next();
  } catch (err) {
    console.error('❌ Plan check middleware error:', err);
    res.status(500).json({ success: false, message: 'Plan validation failed.' });
  }
};

// ── Middleware: Check employee limit before adding ────────────────────────────
// Requires req.subscription to be set (call after requireActiveSubscription)
export const checkEmployeeLimit = async (req, res, next) => {
  try {
    const sub = req.subscription;
    if (!sub) return res.status(403).json({ success: false, message: 'No active subscription.' });

    const features = PLAN_FEATURES[sub.planType] || PLAN_FEATURES.starter;
    const limit = features.employeeLimit;

    // -1 means unlimited
    if (limit === -1) return next();

    const { portalQuery } = await import('../config/portalDb.js');
    const result = await portalQuery(
      'SELECT COUNT(*) as count FROM portal_users WHERE role=$1 AND "tenantId"=$2 AND status!=$3',
      ['employee', req.user.tenantId || sub.userId, 'fired']
    );
    const currentCount = parseInt(result.rows[0]?.count || 0, 10);

    if (currentCount >= limit) {
      return res.status(403).json({
        success: false,
        code: 'EMPLOYEE_LIMIT_REACHED',
        message: `Your ${PLAN_DISPLAY_NAMES[sub.planType]} plan allows a maximum of ${limit} employees. Upgrade to add more.`,
        limit,
        current: currentCount,
      });
    }

    next();
  } catch (err) {
    console.error('❌ Employee limit check error:', err);
    res.status(500).json({ success: false, message: 'Employee limit check failed.' });
  }
};

// ── Helper: Get feature access map for a planType ────────────────────────────
export const getPlanFeatures = (planType) => {
  return PLAN_FEATURES[planType] || PLAN_FEATURES.starter;
};

// ── Cron: Auto-expire subscriptions ──────────────────────────────────────────
export const checkExpiredSubscriptions = async () => {
  try {
    const { Op } = await import('sequelize');
    const now = new Date();

    const expired = await Subscription.findAll({
      where: {
        status: { [Op.in]: ['active', 'trial'] },
        expiryDate: { [Op.lt]: now },
      },
    });

    if (expired.length > 0) {
      for (const sub of expired) {
        await sub.update({ status: 'expired' });
      }
      console.log(`⏰ Auto-expired ${expired.length} subscription(s).`);
    }
  } catch (err) {
    if (err.code === 'ENOTFOUND' || (err.message && err.message.includes('ENOTFOUND')) || err.name === 'SequelizeHostNotFoundError') {
      console.warn('⚠️ Subscription cron network warning: Database host temporarily unreachable (DNS/Network lookup failed).');
    } else {
      console.error('❌ Subscription expiry cron error:', err.message || err);
    }
  }
};
