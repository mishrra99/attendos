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
    const user = await User.findByPk(req.user.id);
    if (user && user.role === 'admin') {
      next();
    } else {
      res.status(403).json({ success: false, message: 'Admin access denied.' });
    }
  } catch (error) {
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
  const { targetUserId, deviceId } = req.body;
  try {
    const admin = await User.findByPk(req.user.id);
    const targetUser = await User.findByPk(targetUserId);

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
  const { billingCycle } = req.body;
  try {
    const sub = await Subscription.findByPk(req.params.id);
    if (!sub) return res.status(404).json({ success: false, message: 'Subscription not found.' });

    const cycle = billingCycle || sub.billingCycle || 'monthly';
    const now = new Date();
    // Extend from current expiry if not expired, else from now
    const base = sub.expiryDate && new Date(sub.expiryDate) > now ? new Date(sub.expiryDate) : now;
    let newExpiry;
    if (cycle === 'yearly') {
      newExpiry = new Date(base);
      newExpiry.setFullYear(newExpiry.getFullYear() + 1);
    } else {
      newExpiry = new Date(base);
      newExpiry.setMonth(newExpiry.getMonth() + 1);
    }

    await sub.update({
      status: 'active',
      expiryDate: newExpiry,
      renewalDate: newExpiry,
      lastPaymentDate: now,
    });

    res.json({ success: true, message: 'Subscription renewed successfully.', newExpiry });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to renew subscription.' });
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
