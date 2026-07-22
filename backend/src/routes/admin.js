import { Router } from 'express';
import { User, Payment, Subscription } from '../db.js';
import { decrypt } from '../utils/encryption.js';
import sequelize from '../config/database.js';
import { Op } from 'sequelize';
import bcrypt from 'bcryptjs';

const router = Router();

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

// GET /api/admin/users/list (Page 1: Only emails)
router.get('/users/list', isAdmin, async (req, res) => {
  try {
    const users = await User.findAll({ 
      where: { id: { [Op.ne]: req.user.id } },
      attributes: ['id', 'email', 'createdAt'] 
    });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch user list.' });
  }
});

// GET /api/admin/users/details (Page 2: Full details)
router.get('/users/details', isAdmin, async (req, res) => {
  try {
    const users = await User.findAll({
      where: { id: { [Op.ne]: req.user.id } },
      include: [{ model: Subscription }]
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

    // Device locking logic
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

// GET /api/admin/payments/analytics (Financial Data)
router.get('/payments/analytics', isAdmin, async (req, res) => {
  try {
    const totalRevenue = await Payment.sum('amount') || 0;
    const totalOrders = await Payment.count() || 0;
    const totalUsers = await User.count({ where: { role: { [Op.ne]: 'admin' } } });
    const activeSubs = await Subscription.count(); // Could add where: { status: 'active' } if schema supports it
    
    // Group payments by month
    const monthlyRevenue = await Payment.findAll({
      attributes: [
        [sequelize.fn('date_trunc', 'month', sequelize.col('createdAt')), 'month'],
        [sequelize.fn('sum', sequelize.col('amount')), 'total']
      ],
      group: ['month'],
      order: [[sequelize.col('month'), 'ASC']]
    });

    // Plan distribution
    const planStats = await Subscription.findAll({
      attributes: ['planName', [sequelize.fn('count', sequelize.col('id')), 'count']],
      group: ['planName']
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
          avgOrder: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch financial data.' });
  }
});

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
