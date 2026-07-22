import { Router } from 'express'
import Razorpay from 'razorpay'
import crypto from 'crypto'
import dotenv from 'dotenv'
import { Payment, Subscription } from '../db.js'
import bcrypt from 'bcryptjs'
import { portalExecute } from '../config/portalDb.js'

dotenv.config()

const router = Router()

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder',
})

// Helper to generate temporary credentials
const generateTempCredentials = (email) => {
  const tempEmail = email || `user_${Math.random().toString(36).substring(2, 8)}@attendos.temp`
  const password = `Welcome@${Math.random().toString(36).substring(2, 6).toUpperCase()}2026`
  return { email: tempEmail, password }
}

// POST /api/payment/create-payment
router.post('/create-subscription', async (req, res) => {
  const { planName, billing, price } = req.body
  const isTrial = planName === 'Free Trial'

  try {
    if (!process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID.includes('xxxx')) {
      return res.json({
        success: true,
        isDemo: true,
        id: 'mock_id_' + Math.random().toString(36).substring(2, 12),
        key_id: 'rzp_test_demo',
        flow: isTrial ? 'subscription' : 'order'
      })
    }

    if (isTrial) {
      const planMap = {
        'Free Trial': billing === 'monthly' ? 'plan_KxS_Trial_M' : 'plan_KxS_Trial_Y',
      }
      const plan_id = planMap[planName] || 'plan_placeholder'

      const subscription = await razorpay.subscriptions.create({
        plan_id: plan_id,
        total_count: billing === 'monthly' ? 12 : 1,
        quantity: 1,
        customer_notify: 1,
        trial_period_days: 14,
        notes: { plan_name: planName }
      })

      return res.json({
        success: true,
        flow: 'subscription',
        subscription_id: subscription.id,
        key_id: process.env.RAZORPAY_KEY_ID
      })
    } else {
      const order = await razorpay.orders.create({
        amount: Math.round(price * 100),
        currency: 'INR',
        receipt: `receipt_${Date.now()}`,
        notes: { plan_name: planName }
      })

      return res.json({
        success: true,
        flow: 'order',
        order_id: order.id,
        amount: order.amount,
        key_id: process.env.RAZORPAY_KEY_ID
      })
    }
  } catch (error) {
    console.error('❌ Razorpay Payment Creation Error:', error)
    res.status(500).json({ 
      success: false, 
      message: error.description || 'Failed to initiate payment.' 
    })
  }
})

// POST /api/payment/verify-payment
router.post('/verify-subscription', async (req, res) => {
  const { 
    razorpay_payment_id, 
    razorpay_subscription_id, 
    razorpay_order_id,
    razorpay_signature,
    email,
    userId,
    planName,
    amount
  } = req.body

  try {
    const secret = process.env.RAZORPAY_KEY_SECRET
    let generated_signature = ''
    
    if (razorpay_payment_id && razorpay_payment_id.startsWith('pay_mock')) {
       // Mock success
    } else if (razorpay_subscription_id) {
      generated_signature = crypto.createHmac('sha256', secret).update(razorpay_payment_id + '|' + razorpay_subscription_id).digest('hex')
      if (generated_signature !== razorpay_signature) throw new Error('Invalid signature')
    } else if (razorpay_order_id) {
      generated_signature = crypto.createHmac('sha256', secret).update(razorpay_order_id + '|' + razorpay_payment_id).digest('hex')
      if (generated_signature !== razorpay_signature) throw new Error('Invalid signature')
    }

    const credentials = generateTempCredentials(email)

    if (userId) {
      await Payment.create({
        userId,
        amount: (amount || 0) / 100, // Convert from paise back to INR
        planName: planName || 'Unknown',
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id
      })

      const endDate = new Date()
      endDate.setMonth(endDate.getMonth() + 1)

      const [subscription, created] = await Subscription.findOrCreate({
        where: { userId },
        defaults: {
          planName: planName || 'Basic',
          endDate: endDate,
          status: planName === 'Free Trial' ? 'trial' : 'active',
          portalEmail: credentials.email,
          portalPassword: credentials.password
        }
      })

      if (!created) {
        let newEndDate = new Date(subscription.endDate)
        if (newEndDate < new Date()) newEndDate = new Date()
        newEndDate.setMonth(newEndDate.getMonth() + 1)
        await subscription.update({ 
          planName, 
          endDate: newEndDate, 
          status: 'active',
          portalEmail: credentials.email,
          portalPassword: credentials.password 
        })
      }

      // ─── PROVISION PORTAL ADMIN ───────────────────────────────────────────
      try {
        const hashed = bcrypt.hashSync(credentials.password, 10);
        const namePrefix = email ? email.split('@')[0] : 'Admin';
        const adminId = 'ADM_' + Math.random().toString(36).substring(2, 6).toUpperCase();
        
        await portalExecute(
          `INSERT INTO users (id, name, email, password, "plainPassword", role, status, "tenantId") 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
           ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password, "plainPassword" = EXCLUDED."plainPassword", "tenantId" = EXCLUDED."tenantId"`,
          [adminId, namePrefix, credentials.email, hashed, credentials.password, 'admin', 'active', userId]
        );
        console.log(`✅ Portal Admin provisioned in 'users' table for: ${credentials.email}`);
      } catch (pErr) {
        console.error('❌ Portal Admin Provisioning Failed:', pErr.message);
      }
      // ──────────────────────────────────────────────────────────────────────
    }
    res.json({
      success: true,
      credentials,
      message: 'Verified and saved to Database!'
    })
  } catch (error) {
    console.error('❌ Verification Error:', error)
    res.status(500).json({ success: false, message: 'Verification failed.' })
  }
})

export default router
