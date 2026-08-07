/**
 * Payment Routes — AttendOS
 * 
 * All pricing is computed SERVER-SIDE from the canonical PLAN_PRICING map.
 * Frontend price values are IGNORED for security.
 * 
 * Trial-once enforcement: trialUsed flag is permanent on the User record.
 * Checked server-side on every trial request.
 * 
 * Portal Credentials & Tenant Data Auto-Healing:
 * Portal admin credentials use the User's REAL main email and decrypted password.
 * Both portal_users and users tables are synced seamlessly for instant portal access.
 */

import { Router } from 'express'
import Razorpay from 'razorpay'
import crypto from 'crypto'
import dotenv from 'dotenv'
import { Payment, Subscription, User } from '../db.js'
import bcrypt from 'bcryptjs'
import { encrypt, decrypt } from '../utils/encryption.js'
import { portalExecute, portalQuery } from '../config/portalDb.js'
import { authenticateToken } from './auth.js'
import {
  PLAN_PRICING,
  PLAN_FEATURES,
  PLAN_DISPLAY_NAMES,
  getUserSubscription,
} from '../middleware/subscription.js'

dotenv.config()

const router = Router()

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder',
})

// ── Helpers ───────────────────────────────────────────────────────────────────

// Map frontend plan name → canonical planType key
const resolvePlanType = (planName) => {
  const map = {
    'Free Trial': 'free_trial',
    'Starter':    'starter',
    'Pro':        'pro',
    'Enterprise': 'enterprise',
  };
  return map[planName] || null;
};

// Calculate exact expiry date server-side
const calculateExpiry = (billingCycle, planType) => {
  const now = new Date();
  if (planType === 'free_trial') {
    // Exactly 7 days for trial
    return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
  if (billingCycle === 'yearly') {
    const d = new Date(now);
    d.setFullYear(d.getFullYear() + 1);
    return d;
  }
  // Monthly
  const d = new Date(now);
  d.setMonth(d.getMonth() + 1);
  return d;
};

// Provision portal admin user in BOTH portal_users AND users tables
export const provisionPortalAdmin = async (credentials, tenantId) => {
  try {
    const hashed = bcrypt.hashSync(credentials.password, 10);
    const encPass = encrypt(credentials.password);
    const namePrefix = credentials.email.split('@')[0];
    const adminId = 'ADM_' + Math.random().toString(36).substring(2, 8).toUpperCase();

    // 1. Provision in portal_users table
    await portalExecute(
      `INSERT INTO portal_users (id, name, email, password, "plainPassword", role, status, "tenantId")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (email) DO UPDATE SET
         password = EXCLUDED.password,
         "plainPassword" = EXCLUDED."plainPassword",
         "tenantId" = EXCLUDED."tenantId",
         status = 'active'`,
      [adminId, namePrefix, credentials.email, hashed, encPass, 'admin', 'active', tenantId]
    );

    // 2. Provision in users table (used by portalOriginal.js /api/auth/admin-login)
    await portalExecute(
      `INSERT INTO users (id, name, email, password, "plainPassword", role, status, "tenantId")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (email) DO UPDATE SET
         password = EXCLUDED.password,
         "plainPassword" = EXCLUDED."plainPassword",
         "tenantId" = EXCLUDED."tenantId",
         status = 'active'`,
      [adminId, namePrefix, credentials.email, hashed, encPass, 'admin', 'active', tenantId]
    );

    console.log(`✅ Portal admin provisioned in both tables for: ${credentials.email}`);
  } catch (err) {
    console.error('❌ Portal provisioning error:', err.message);
  }
};

// Retrieve or sync Portal Credentials using User's real main account credentials
export const getOrProvisionPortalCredentials = async (userId, userEmail) => {
  const user = await User.findByPk(userId);
  const mainEmail = user?.email || userEmail || '';

  // Get user's actual password by decrypting user.encryptedPass
  let actualPassword = null;
  if (user?.encryptedPass) {
    try {
      actualPassword = decrypt(user.encryptedPass);
    } catch (e) {
      console.warn('⚠️ Could not decrypt encryptedPass:', e.message);
    }
  }

  // Fallback if encryptedPass is not present
  if (!actualPassword) {
    actualPassword = `Welcome@${Math.random().toString(36).substring(2, 6).toUpperCase()}2026`;
  }

  const credentials = {
    email: mainEmail.trim(),
    password: actualPassword,
  };

  // Sync into BOTH portal_users AND users tables
  await provisionPortalAdmin(credentials, userId);

  return {
    credentials,
    isExisting: true,
  };
};

// Helper to repair/auto-heal subscription portal credentials
export const healSubscriptionCredentials = async (userId) => {
  try {
    const sub = await Subscription.findOne({ where: { userId } });
    if (!sub) return null;

    const user = await User.findByPk(userId);
    if (!user) return sub;

    const { credentials } = await getOrProvisionPortalCredentials(userId, user.email);
    const encPass = encrypt(credentials.password);

    if (sub.portalEmail !== credentials.email || !sub.portalPassword) {
      await sub.update({
        portalEmail: credentials.email,
        portalPassword: encPass,
      });
      console.log(`🔧 Healed subscription portal credentials for ${user.email}`);
    }

    return sub;
  } catch (e) {
    console.error('❌ Heal subscription credentials error:', e.message);
    return null;
  }
};

// ── GET /api/payment/trial-status ─────────────────────────────────────────────
router.get('/trial-status', authenticateToken, async (req, res) => {
  try {
    let trialUsed = false;
    try {
      if (req.user?.email) {
        const u = await User.findOne({ where: { email: req.user.email }, attributes: ['trialUsed'] });
        if (u) trialUsed = u.trialUsed === true;
      } else if (req.user?.id) {
        const u = await User.findByPk(req.user.id, { attributes: ['trialUsed'] });
        if (u) trialUsed = u.trialUsed === true;
      }
    } catch (e) {}

    return res.json({
      success: true,
      trialUsed,
    });
  } catch (err) {
    console.error('❌ Trial status error:', err);
    return res.json({
      success: true,
      trialUsed: false,
    });
  }
});

// ── GET /api/payment/subscription-status ──────────────────────────────────────
router.get('/subscription-status', authenticateToken, async (req, res) => {
  try {
    try {
      if (req.user?.id) await healSubscriptionCredentials(req.user.id);
    } catch (e) {}

    const sub = await getUserSubscription(req.user?.id || req.user?.email);

    let trialUsed = false;
    try {
      if (req.user?.email) {
        const u = await User.findOne({ where: { email: req.user.email }, attributes: ['trialUsed'] });
        if (u) trialUsed = u.trialUsed === true;
      } else if (req.user?.id) {
        const u = await User.findByPk(req.user.id, { attributes: ['trialUsed'] });
        if (u) trialUsed = u.trialUsed === true;
      }
    } catch (e) {}

    if (!sub) {
      return res.json({
        success: true,
        subscription: {
          id: null,
          planType: null,
          planName: 'No Active Plan',
          billingCycle: null,
          status: 'none',
          employeeLimit: 0,
        },
        features: {
          aiRecognition: false,
          autoMarkAbsent: false,
          pdfReports: false,
          customBranding: false,
          scheduledReports: false,
          deviceBinding: false,
          unlimitedHistory: false
        },
        trialUsed,
      });
    }

    const features = PLAN_FEATURES[sub.planType] || PLAN_FEATURES.starter;

    return res.json({
      success: true,
      subscription: {
        id: sub.id,
        planType: sub.planType,
        planName: sub.planName,
        billingCycle: sub.billingCycle,
        status: sub.status,
        purchaseDate: sub.purchaseDate,
        activationDate: sub.activationDate,
        expiryDate: sub.expiryDate,
        lastPaymentDate: sub.lastPaymentDate,
        renewalDate: sub.renewalDate,
        employeeLimit: sub.employeeLimit,
        portalEmail: sub.portalEmail || req.user?.email || '',
        portalPassword: sub.portalPassword || '',
      },
      features,
      trialUsed,
    });
  } catch (err) {
    console.error('❌ Subscription status error:', err);
    return res.json({
      success: true,
      subscription: {
        id: null,
        planType: null,
        planName: 'No Active Plan',
        billingCycle: null,
        status: 'none',
        employeeLimit: 0,
      },
      features: {
        aiRecognition: false,
        autoMarkAbsent: false,
        pdfReports: false,
        customBranding: false,
        scheduledReports: false,
        deviceBinding: false,
        unlimitedHistory: false
      },
      trialUsed: false,
    });
  }
});

// ── POST /api/payment/create-subscription ────────────────────────────────────
router.post('/create-subscription', authenticateToken, async (req, res) => {
  const { planName, billingCycle } = req.body;

  try {
    const userId = req.user.id;
    const planType = resolvePlanType(planName);

    if (!planType) {
      return res.status(400).json({ success: false, message: 'Invalid plan selected.' });
    }

    // ── FREE TRIAL FLOW ────────────────────────────────────────────────────────
    if (planType === 'free_trial') {
      const user = await User.findByPk(userId);
      if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

      // Server-side trial-once enforcement — permanent flag
      if (user.trialUsed === true) {
        return res.status(403).json({
          success: false,
          code: 'TRIAL_ALREADY_USED',
          message: 'Free trial has already been used for this account. Each account can only claim one free trial.',
        });
      }

      return res.json({
        success: true,
        flow: 'trial',
        planType: 'free_trial',
        message: 'Trial ready to activate.',
      });
    }

    // ── PAID PLAN FLOW ─────────────────────────────────────────────────────────
    const cycle = billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const pricing = PLAN_PRICING[planType];

    if (!pricing) {
      return res.status(400).json({ success: false, message: 'Pricing not found for plan.' });
    }

    const amountINR = pricing[cycle];
    const amountPaise = amountINR * 100;

    const isDemo = !process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID.includes('xxxx') || process.env.RAZORPAY_KEY_ID.includes('placeholder');

    if (isDemo) {
      return res.json({
        success: true,
        isDemo: true,
        flow: 'order',
        planType,
        planName,
        billingCycle: cycle,
        amountINR,
      });
    }

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `receipt_${userId.substring(0, 8)}_${Date.now()}`,
      notes: {
        plan_name: planName,
        plan_type: planType,
        billing_cycle: cycle,
        user_id: userId,
      },
    });

    return res.json({
      success: true,
      flow: 'order',
      order_id: order.id,
      amount: order.amount,
      amountINR,
      key_id: process.env.RAZORPAY_KEY_ID,
      planType,
      planName,
      billingCycle: cycle,
    });

  } catch (err) {
    console.error('❌ Create subscription error:', err);
    res.status(500).json({ success: false, message: err.description || 'Failed to initiate payment.' });
  }
});

// ── POST /api/payment/verify-subscription ────────────────────────────────────
router.post('/verify-subscription', authenticateToken, async (req, res) => {
  const {
    razorpay_payment_id,
    razorpay_order_id,
    razorpay_signature,
    planName,
    billingCycle,
    isDemo,
    isTrial,
  } = req.body;

  const userId = req.user.id;

  try {
    const planType = resolvePlanType(planName);
    if (!planType) return res.status(400).json({ success: false, message: 'Invalid plan.' });

    // ── FREE TRIAL ACTIVATION ──────────────────────────────────────────────────
    if (planType === 'free_trial' || isTrial) {
      const user = await User.findByPk(userId);

      if (user.trialUsed === true) {
        return res.status(403).json({
          success: false,
          code: 'TRIAL_ALREADY_USED',
          message: 'Free trial has already been used for this account.',
        });
      }

      const now = new Date();
      const expiryDate = calculateExpiry('trial', 'free_trial');
      const features = PLAN_FEATURES.free_trial;

      // Sync credentials using User's real email and actual password
      const { credentials, isExisting } = await getOrProvisionPortalCredentials(userId, user.email);

      // Mark trial as permanently used
      await user.update({ trialUsed: true });

      // Create or update Subscription
      const [subscription, created] = await Subscription.findOrCreate({
        where: { userId },
        defaults: {
          planType: 'free_trial',
          planName: 'Free Trial',
          billingCycle: 'trial',
          status: 'trial',
          purchaseDate: now,
          activationDate: now,
          expiryDate,
          employeeLimit: features.employeeLimit,
          features,
          portalEmail: credentials.email,
          portalPassword: credentials.password,
        },
      });

      if (!created) {
        await subscription.update({
          planType: 'free_trial',
          planName: 'Free Trial',
          billingCycle: 'trial',
          status: 'trial',
          purchaseDate: now,
          activationDate: now,
          expiryDate,
          employeeLimit: features.employeeLimit,
          features,
          portalEmail: credentials.email,
          portalPassword: credentials.password,
        });
      }

      return res.json({
        success: true,
        isExistingUser: isExisting,
        credentials,
        subscription: {
          planType: 'free_trial',
          planName: 'Free Trial',
          status: 'trial',
          expiryDate,
        },
        message: 'Free trial activated successfully!',
      });
    }

    // ── PAID PLAN VERIFICATION ─────────────────────────────────────────────────
    const cycle = billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const pricing = PLAN_PRICING[planType];
    if (!pricing) return res.status(400).json({ success: false, message: 'Invalid plan pricing.' });

    const amountPaise = pricing[cycle] * 100;

    const isProd = process.env.NODE_ENV === 'production';
    const hasRazorpaySecret = !!process.env.RAZORPAY_KEY_SECRET;

    if (isDemo && (isProd || hasRazorpaySecret)) {
      return res.status(400).json({ success: false, message: 'Demo payment mode is disabled. Real payment signature required.' });
    }

    if (hasRazorpaySecret || !isDemo) {
      const secret = process.env.RAZORPAY_KEY_SECRET;
      if (!secret) return res.status(500).json({ success: false, message: 'Payment secret not configured.' });

      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ success: false, message: 'Missing Razorpay payment verification details.' });
      }

      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        console.error('❌ Razorpay signature mismatch!');
        return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
      }
    }

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const now = new Date();
    const expiryDate = calculateExpiry(cycle, planType);
    const features = PLAN_FEATURES[planType];

    // Sync credentials using User's real email and actual password
    const { credentials, isExisting } = await getOrProvisionPortalCredentials(userId, user.email);

    // Record payment
    await Payment.create({
      userId,
      amount: amountPaise,
      currency: 'INR',
      status: 'captured',
      planName: PLAN_DISPLAY_NAMES[planType],
      planType,
      billingCycle: cycle,
      expiryDate,
      razorpayOrderId: razorpay_order_id || null,
      razorpayPaymentId: razorpay_payment_id || null,
    });

    // Create or update Subscription
    const [subscription, created] = await Subscription.findOrCreate({
      where: { userId },
      defaults: {
        planType,
        planName: PLAN_DISPLAY_NAMES[planType],
        billingCycle: cycle,
        status: 'active',
        purchaseDate: now,
        activationDate: now,
        expiryDate,
        lastPaymentDate: now,
        renewalDate: expiryDate,
        employeeLimit: features.employeeLimit,
        features,
        razorpayOrderId: razorpay_order_id || null,
        portalEmail: credentials.email,
        portalPassword: credentials.password,
      },
    });

    if (!created) {
      await subscription.update({
        planType,
        planName: PLAN_DISPLAY_NAMES[planType],
        billingCycle: cycle,
        status: 'active',
        purchaseDate: now,
        activationDate: now,
        expiryDate,
        lastPaymentDate: now,
        renewalDate: expiryDate,
        employeeLimit: features.employeeLimit,
        features,
        razorpayOrderId: razorpay_order_id || null,
        portalEmail: credentials.email,
        portalPassword: credentials.password,
      });
    }

    return res.json({
      success: true,
      isExistingUser: isExisting,
      credentials,
      subscription: {
        planType,
        planName: PLAN_DISPLAY_NAMES[planType],
        billingCycle: cycle,
        status: 'active',
        expiryDate,
      },
      message: `${PLAN_DISPLAY_NAMES[planType]} plan activated successfully!`,
    });

  } catch (err) {
    console.error('❌ Verify subscription error:', err);
    res.status(500).json({ success: false, message: 'Subscription verification failed.' });
  }
});

export default router;
