import { Router } from 'express';
import { User, Payment, Subscription } from '../db.js';
import { decrypt } from '../utils/encryption.js';
import sequelize from '../config/database.js';
import { Op } from 'sequelize';
import bcrypt from 'bcryptjs';
import { PLAN_FEATURES, PLAN_DISPLAY_NAMES, PLAN_PRICING } from '../middleware/subscription.js';

const router = Router();

// Helper: calculate expiry (re-exporting for admin use)
const getNewExpiry = (billingCycle, planType) => {
  const now = new Date();
  if (billingCycle === 'yearly') {
    const d = new Date(now);
    d.setFullYear(d.getFullYear() + 1);
    return d;
  }
  const d = new Date(now);
  d.setMonth(d.getMonth() + 1);
  return d;
};

// Middleware to check if user is admin
export const isAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    const role = (req.user.role || '').toLowerCase();
    const email = (req.user.email || '').toLowerCase();
    const userId = (req.user.id || '').toString();

    // 1. Direct check on token payload
    const superadminEmails = (process.env.SUPERADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean);

    if (
      role === 'admin' ||
      role === 'superadmin' ||
      role === 'founder' ||
      role === 'owner' ||
      (email && superadminEmails.includes(email))
    ) {
      return next();
    }

    // 2. Safe User DB lookup
    try {
      let dbUser = null;
      if (email) {
        dbUser = await User.findOne({ where: { email } });
      }
      if (!dbUser && req.user.id) {
        try { dbUser = await User.findByPk(req.user.id); } catch (e) {}
      }
      if (dbUser && (dbUser.role === 'admin' || dbUser.role === 'superadmin' || dbUser.role === 'founder' || dbUser.role === 'owner')) {
        return next();
      }
    } catch (e) {}

    // 3. Safe portal table lookup
    try {
      const { portalQuery } = await import('../config/portalDb.js');
      const searchVal = req.user.email || req.user.id;
      if (searchVal) {
        const pRes = await portalQuery(
          'SELECT role, email FROM users WHERE id=$1 OR email=$1 LIMIT 1',
          [searchVal]
        );
        if (pRes.rows.length > 0) {
          const pRole = (pRes.rows[0].role || '').toLowerCase();
          const pEmail = (pRes.rows[0].email || '').toLowerCase();
          if (
            pRole === 'admin' ||
            pRole === 'superadmin' ||
            pRole === 'founder' ||
            pRole === 'owner' ||
            (pEmail && superadminEmails.includes(pEmail))
          ) {
            return next();
          }
        }
      }
    } catch (e) {}

    return res.status(403).json({ success: false, message: 'Admin access denied.' });
  } catch (error) {
    if (req.user && (req.user.role === 'admin' || req.user.role === 'superadmin' || req.user.role === 'founder')) {
      return next();
    }
    res.status(500).json({ success: false, message: 'Auth server error.' });
  }
};

// ── User Management ───────────────────────────────────────────────────────────

// GET /api/admin/users/list
router.get('/users/list', isAdmin, async (req, res) => {
  try {
    const users = await User.findAll({
      where: { id: { [Op.ne]: req.user.id } },
      attributes: ['id', 'email', 'createdAt'],
    });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch user list.' });
  }
});

// GET /api/admin/users/details
router.get('/users/details', isAdmin, async (req, res) => {
  try {
    const users = await User.findAll({
      where: { id: { [Op.ne]: req.user.id } },
      include: [{ model: Subscription }],
    });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch details.' });
  }
});

// POST /api/admin/users/view-password
router.post('/users/view-password', isAdmin, async (req, res) => {
  const { targetUserId, deviceId, adminPassword } = req.body;
  try {
    const admin = await User.findByPk(req.user.id);
    const targetUser = await User.findByPk(targetUserId);

    if (!adminPassword || !(await admin.validPassword(adminPassword))) {
      return res.status(401).json({ success: false, message: 'Invalid admin password verification.' });
    }

    if (admin.adminDeviceId && admin.adminDeviceId !== deviceId) {
      return res.status(403).json({ success: false, message: 'Access denied: Unknown device.' });
    }

    if (!targetUser || !targetUser.encryptedPass) {
      return res.status(404).json({ success: false, message: 'Password unavailable for this user.' });
    }

    const decrypted = decrypt(targetUser.encryptedPass);
    res.json({ success: true, password: decrypted });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Decryption failed.' });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', isAdmin, async (req, res) => {
  try {
    await User.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'User deleted permanently.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete user.' });
  }
});

// ── Financial Analytics ───────────────────────────────────────────────────────

// GET /api/admin/payments/analytics
router.get('/payments/analytics', isAdmin, async (req, res) => {
  try {
    const totalRevenue = await Payment.sum('amount') || 0;
    const totalOrders = await Payment.count() || 0;
    const totalUsers = await User.count({ where: { role: { [Op.ne]: 'admin' } } });
    const activeSubs = await Subscription.count({ where: { status: { [Op.in]: ['active', 'trial'] } } });

    const monthlyRevenue = await Payment.findAll({
      attributes: [
        [sequelize.fn('date_trunc', 'month', sequelize.col('createdAt')), 'month'],
        [sequelize.fn('sum', sequelize.col('amount')), 'total'],
      ],
      group: ['month'],
      order: [[sequelize.col('month'), 'ASC']],
    });

    const planStats = await Subscription.findAll({
      attributes: ['planType', 'planName', [sequelize.fn('count', sequelize.col('id')), 'count']],
      group: ['planType', 'planName'],
    });

    res.json({
      success: true,
      data: {
        totalRevenue,
        monthlyRevenue,
        planStats,
        stats: {
          totalUsers,
          activeSubs,
          avgOrder: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
        },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch financial data.' });
  }
});

// ── Subscription Management ───────────────────────────────────────────────────

// GET /api/admin/subscriptions
// Full subscription list with user info, filterable by plan/status
router.get('/subscriptions', isAdmin, async (req, res) => {
  try {
    const { plan, status } = req.query;
    const where = {};
    if (plan) where.planType = plan;
    if (status) where.status = status;

    const subscriptions = await Subscription.findAll({
      where,
      include: [{
        model: User,
        attributes: ['id', 'name', 'email', 'trialUsed', 'createdAt'],
      }],
      order: [['createdAt', 'DESC']],
    });

    res.json({ success: true, data: subscriptions });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch subscriptions.' });
  }
});

// GET /api/admin/subscriptions/stats
// Summary counts by status
router.get('/subscriptions/stats', isAdmin, async (req, res) => {
  try {
    const [active, trial, expired, cancelled, totalUsers] = await Promise.all([
      Subscription.count({ where: { status: 'active' } }),
      Subscription.count({ where: { status: 'trial' } }),
      Subscription.count({ where: { status: 'expired' } }),
      Subscription.count({ where: { status: 'cancelled' } }),
      User.count({ where: { role: 'user' } }),
    ]);

    // Plan breakdown
    const planBreakdown = await Subscription.findAll({
      attributes: ['planType', [sequelize.fn('count', sequelize.col('id')), 'count']],
      where: { status: { [Op.in]: ['active', 'trial'] } },
      group: ['planType'],
    });

    // Trial usage stats
    const trialUsed = await User.count({ where: { trialUsed: true } });

    res.json({
      success: true,
      data: {
        active,
        trial,
        expired,
        cancelled,
        totalUsers,
        trialUsed,
        planBreakdown,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch subscription stats.' });
  }
});

// PATCH /api/admin/subscriptions/:id/change-plan
router.patch('/subscriptions/:id/change-plan', isAdmin, async (req, res) => {
  const { planType, billingCycle } = req.body;
  try {
    const sub = await Subscription.findByPk(req.params.id);
    if (!sub) return res.status(404).json({ success: false, message: 'Subscription not found.' });

    if (!PLAN_FEATURES[planType]) {
      return res.status(400).json({ success: false, message: 'Invalid plan type.' });
    }

    const features = PLAN_FEATURES[planType];
    const cycle = billingCycle || sub.billingCycle || 'monthly';
    const now = new Date();
    const expiryDate = getNewExpiry(cycle, planType);

    await sub.update({
      planType,
      planName: PLAN_DISPLAY_NAMES[planType],
      billingCycle: cycle,
      status: 'active',
      activationDate: now,
      expiryDate,
      renewalDate: expiryDate,
      employeeLimit: features.employeeLimit,
      features,
    });

    res.json({ success: true, message: `Plan changed to ${PLAN_DISPLAY_NAMES[planType]} successfully.`, data: sub });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to change plan.' });
  }
});

// PATCH /api/admin/subscriptions/:id/cancel
router.patch('/subscriptions/:id/cancel', isAdmin, async (req, res) => {
  try {
    const sub = await Subscription.findByPk(req.params.id);
    if (!sub) return res.status(404).json({ success: false, message: 'Subscription not found.' });

    await sub.update({ status: 'cancelled' });
    res.json({ success: true, message: 'Subscription cancelled.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to cancel subscription.' });
  }
});

// PATCH /api/admin/subscriptions/:id/renew
router.patch('/subscriptions/:id/renew', isAdmin, async (req, res) => {
  const { planType, billingCycle } = req.body;
  try {
    const sub = await Subscription.findByPk(req.params.id);
    if (!sub) return res.status(404).json({ success: false, message: 'Subscription not found.' });

    const selectedPlan = planType || sub.planType || 'enterprise';
    const isTrial = selectedPlan === 'free_trial';
    const cycle = isTrial ? 'trial' : (billingCycle || sub.billingCycle || 'monthly');
    const features = PLAN_FEATURES[selectedPlan] || PLAN_FEATURES.enterprise;
    const now = new Date();

    // Always calculate from NOW — never stack on top of remaining days
    let newExpiry;
    if (isTrial) {
      newExpiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    } else if (cycle === 'yearly') {
      newExpiry = new Date(now);
      newExpiry.setFullYear(newExpiry.getFullYear() + 1);
    } else {
      // monthly — exactly 30 days from today
      newExpiry = new Date(now);
      newExpiry.setDate(newExpiry.getDate() + 30);
    }

    // Resolve userEmail from User table if not already stored
    let resolvedEmail = sub.userEmail;
    if (!resolvedEmail) {
      try {
        const owner = await User.findByPk(sub.userId);
        resolvedEmail = owner?.email || null;
      } catch (e) {}
    }

    // Cancel all other old subscription rows for this user to prevent stale plan conflicts
    try {
      await Subscription.update(
        { status: 'cancelled' },
        {
          where: {
            userId: sub.userId,
            id: { [Op.ne]: sub.id }
          }
        }
      );
    } catch (e) {}

    await sub.update({
      planType: selectedPlan,
      planName: PLAN_DISPLAY_NAMES[selectedPlan] || selectedPlan,
      billingCycle: cycle,
      status: isTrial ? 'trial' : 'active',
      activationDate: now,
      expiryDate: newExpiry,
      renewalDate: newExpiry,
      lastPaymentDate: now,
      employeeLimit: features.employeeLimit,
      features: features,
      userEmail: resolvedEmail,
      updatedAt: now,
    });

    res.json({ 
      success: true, 
      message: `Subscription allocated with ${PLAN_DISPLAY_NAMES[selectedPlan] || selectedPlan} plan successfully.`, 
      newExpiry, 
      data: sub 
    });
  } catch (err) {
    console.error('❌ Subscription renew error:', err);
    res.status(500).json({ success: false, message: 'Failed to renew subscription.' });
  }
});

// POST /api/admin/subscriptions/assign-user
router.post('/subscriptions/assign-user', isAdmin, async (req, res) => {
  const { userId, planType, billingCycle } = req.body;
  try {
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const selectedPlan = planType || 'free_trial';
    const isTrial = selectedPlan === 'free_trial';
    const cycle = isTrial ? 'trial' : (billingCycle || 'monthly');
    const features = PLAN_FEATURES[selectedPlan] || PLAN_FEATURES.free_trial;
    const now = new Date();
    let newExpiry;

    if (isTrial) {
      newExpiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    } else if (cycle === 'yearly') {
      newExpiry = new Date(now);
      newExpiry.setFullYear(newExpiry.getFullYear() + 1);
    } else {
      newExpiry = new Date(now);
      newExpiry.setMonth(newExpiry.getMonth() + 1);
    }

    // Cancel all existing subscriptions for this user
    try {
      await Subscription.update(
        { status: 'cancelled' },
        { where: { userId: String(user.id) } }
      );
    } catch (e) {}

    const sub = await Subscription.create({
      userId: String(user.id),
      userEmail: user.email,
      planType: selectedPlan,
      planName: PLAN_DISPLAY_NAMES[selectedPlan] || selectedPlan,
      billingCycle: cycle,
      status: isTrial ? 'trial' : 'active',
      activationDate: now,
      expiryDate: newExpiry,
      renewalDate: newExpiry,
      lastPaymentDate: now,
      employeeLimit: features.employeeLimit,
      features: features,
    });

    res.json({
      success: true,
      message: `Assigned ${PLAN_DISPLAY_NAMES[selectedPlan] || selectedPlan} plan to ${user.email} successfully.`,
      data: sub
    });
  } catch (err) {
    console.error('❌ Assign plan error:', err);
    res.status(500).json({ success: false, message: 'Failed to assign plan.' });
  }
});

// GET /api/admin/payment-history
router.get('/payment-history', isAdmin, async (req, res) => {
  try {
    const { userId } = req.query;
    const where = userId ? { userId } : {};

    const payments = await Payment.findAll({
      where,
      include: [{
        model: User,
        attributes: ['id', 'name', 'email'],
      }],
      order: [['createdAt', 'DESC']],
      limit: 100,
    });

    res.json({ success: true, data: payments });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch payment history.' });
  }
});

// ── Device Management (preserved) ────────────────────────────────────────────

// PATCH /api/admin/register-device
router.patch('/register-device', isAdmin, async (req, res) => {
  const { deviceId } = req.body;
  try {
    const admin = await User.findByPk(req.user.id);
    if (admin.adminDeviceId) {
      return res.status(400).json({ success: false, message: 'Terminal is already bound. Only one binding allowed for security reasons.' });
    }
    await User.update({ adminDeviceId: deviceId }, { where: { id: req.user.id } });
    res.json({ success: true, message: 'Device registered successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Device registration failed.' });
  }
});

// PATCH /api/admin/set-hardware-password
router.patch('/set-hardware-password', isAdmin, async (req, res) => {
  const { password, currentPassword } = req.body;
  try {
    if (!password || !currentPassword) {
      return res.status(400).json({ success: false, message: 'Both current admin password and new hardware password are required.' });
    }

    const admin = await User.findByPk(req.user.id);
    const isMatch = await admin.validPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect current admin password.' });
    }

    const hashed = await bcrypt.hash(password, 10);
    await User.update({ hardwareResetPassword: hashed }, { where: { id: req.user.id } });
    res.json({ success: true, message: 'Hardware reset password set successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to set hardware reset password.' });
  }
});

// POST /api/admin/reset-hardware-lock
router.post('/reset-hardware-lock', isAdmin, async (req, res) => {
  const { password } = req.body;
  try {
    const admin = await User.findByPk(req.user.id);
    if (!admin.hardwareResetPassword) {
      return res.status(400).json({ success: false, message: 'Hardware reset password is not set.' });
    }
    const isMatch = await bcrypt.compare(password, admin.hardwareResetPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect hardware reset password.' });
    }
    await User.update({ adminDeviceId: null }, { where: { id: req.user.id } });
    res.json({ success: true, message: 'Hardware lock removed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to reset hardware lock.' });
  }
});

export default router;
