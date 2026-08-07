import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import { User, Payment, Subscription, ScheduledReport } from '../db.js'
import { Op } from 'sequelize'
import { sendEmail } from '../utils/mailer.js'
import { healSubscriptionCredentials } from './payment.js'
import { calcNextRun } from '../utils/reportCron.js'
import { decrypt } from '../utils/encryption.js'

const router = Router()

// GET /api/user/stats - Get dashboard statistics
router.get('/stats', authMiddleware, async (req, res) => {
  const userId = req.user?.id
  const userEmail = req.user?.email

  try {
    // 0. Auto-heal any misaligned portal credentials on subscription
    try {
      if (userId) await healSubscriptionCredentials(userId)
    } catch (e) {
      console.warn('⚠️ Heal credentials skipped:', e.message)
    }


    // 1. Get current subscription — query by UUID id only (never by email as uuid)
    let subscription = null
    try {
      if (userId) {
        subscription = await Subscription.findOne({
          where: { userId: userId },
          order: [['updatedAt', 'DESC'], ['createdAt', 'DESC']]
        })
      }
      // Fallback: search by userEmail text column if no result found by uuid
      if (!subscription && userEmail) {
        subscription = await Subscription.findOne({
          where: { userEmail: userEmail },
          order: [['updatedAt', 'DESC'], ['createdAt', 'DESC']]
        })
      }
    } catch (e) {
      console.warn('⚠️ Subscription fetch warning:', e.message)
    }

    // 2. Get total spent (Sum of payments)
    let totalSpent = 0
    try {
      if (userId) {
        const totalSpentPaise = await Payment.sum('amount', {
          where: { userId: userId }
        }) || 0
        totalSpent = Math.round(totalSpentPaise / 100)
      }
    } catch (e) {
      console.warn('⚠️ Payment sum warning:', e.message)
    }

    // 3. Get monthly payments for chart (last 6 months)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const groupedData = {}
    for (let i = 0; i < 6; i++) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      groupedData[months[d.getMonth()]] = 0
    }

    try {
      if (userId) {
        const sixMonthsAgo = new Date()
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
        const payments = await Payment.findAll({
          where: { 
            userId: userId,
            createdAt: { [Op.gte]: sixMonthsAgo }
          },
          order: [['createdAt', 'ASC']]
        })
        payments.forEach(p => {
          const monthName = months[new Date(p.createdAt).getMonth()]
          if (groupedData[monthName] !== undefined) {
            groupedData[monthName] += Math.round((p.amount || 0) / 100)
          }
        })
      }
    } catch (e) {
      console.warn('⚠️ Payment chart warning:', e.message)
    }

    const chartData = Object.entries(groupedData)
      .map(([name, amount]) => ({ name, amount }))
      .reverse()

    // Auto-expire check
    let subData = null
    if (subscription) {
      if (['active', 'trial'].includes(subscription.status) && subscription.expiryDate && new Date(subscription.expiryDate) <= new Date()) {
        try {
          await subscription.update({ status: 'expired' })
        } catch (e) {}
        subscription.status = 'expired'
      }
      subData = {
        planName: subscription.planName || 'No Active Plan',
        planType: subscription.planType || null,
        billingCycle: subscription.billingCycle || 'monthly',
        status: subscription.status || 'none',
        expiryDate: subscription.expiryDate || null,
        activationDate: subscription.activationDate || null,
        employeeLimit: subscription.employeeLimit ?? -1,
        features: subscription.features || {},
      }
    }

    // Get trialUsed and faceDescriptor status for the user
    let userRecord = null
    try {
      if (req.user?.email) {
        userRecord = await User.findOne({ where: { email: req.user.email }, attributes: ['trialUsed', 'faceDescriptor'] })
      } else {
        userRecord = await User.findByPk(userId, { attributes: ['trialUsed', 'faceDescriptor'] })
      }
    } catch (e) {
      console.warn('⚠️ User faceDescriptor fetch warning:', e.message)
    }

    // Check for active scheduled report
    let activeSchedule = null
    try {
      if (ScheduledReport && userId) {
        activeSchedule = await ScheduledReport.findOne({
          where: { userId: userId, status: 'active' },
          order: [['createdAt', 'DESC']]
        })
      }
    } catch (e) {
      console.warn('⚠️ ScheduledReport lookup warning:', e.message)
    }

    let rawPortalPassword = ''
    if (subscription?.portalPassword) {
      try {
        rawPortalPassword = decrypt(subscription.portalPassword) || subscription.portalPassword
      } catch (e) {
        rawPortalPassword = subscription.portalPassword
      }
    }

    return res.json({
      success: true,
      data: {
        subscription: subData || { planName: 'No Active Plan', planType: null, status: 'none', expiryDate: null },
        totalSpent,
        chartData,
        trialUsed: userRecord?.trialUsed || false,
        hasFaceId: !!userRecord?.faceDescriptor,
        scheduledReport: activeSchedule ? {
          frequency: activeSchedule.frequency,
          format: activeSchedule.format,
          nextRunAt: activeSchedule.nextRunAt,
          lastSentAt: activeSchedule.lastSentAt
        } : null,
        portal: {
          url: '/portal',
          email: subscription?.portalEmail || req.user?.email || '',
          password: rawPortalPassword
        }
      }
    })
  } catch (error) {
    console.error('❌ Stats fetch error:', error)
    return res.json({
      success: true,
      data: {
        subscription: { planName: 'No Active Plan', planType: null, status: 'none', expiryDate: null },
        totalSpent: 0,
        chartData: [],
        trialUsed: false,
        hasFaceId: false,
        scheduledReport: null,
        portal: { url: '/portal', email: req.user?.email || '', password: '' }
      }
    })
  }
})

// POST /api/user/profile - Update user name, email, or password
router.post('/profile', authMiddleware, async (req, res) => {
  const { name, email, password } = req.body
  const user = req.user

  try {
    if (name) user.name = name
    if (email) user.email = email
    if (password) user.password = password

    await user.save()

    res.json({
      success: true,
      data: {
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      },
      message: 'Profile updated successfully.'
    })
  } catch (error) {
    console.error('❌ Profile update error:', error)
    res.status(500).json({ success: false, message: 'Server error during profile update.' })
  }
})

// PUT /api/user/face-descriptor - Save or update user face descriptor
router.put('/face-descriptor', authMiddleware, async (req, res) => {
  const { descriptor, password } = req.body
  const user = req.user

  if (!descriptor || !Array.isArray(descriptor) || descriptor.length !== 128) {
    return res.status(400).json({ success: false, message: 'Invalid face descriptor format.' })
  }

  try {
    // SECURITY RESTRICTION: Require current password if Face ID is already set
    if (user.faceDescriptor) {
      if (!password) {
        return res.status(400).json({ success: false, message: 'Password is required to update an existing Face ID.' })
      }
      const isValid = await user.validPassword(password)
      if (!isValid) {
        return res.status(401).json({ success: false, message: 'Incorrect password. Face ID update rejected.' })
      }
    }

    user.faceDescriptor = descriptor
    await user.save()

    res.json({
      success: true,
      message: 'Face ID enrolled successfully! You can now log in using Face AI.'
    })
  } catch (error) {
    console.error('❌ Face enrollment error:', error)
    res.status(500).json({ success: false, message: 'Failed to enroll Face ID.' })
  }
})

// GET /api/user/schedule - Get scheduled report status
router.get('/schedule', authMiddleware, async (req, res) => {
  try {
    const report = await ScheduledReport.findOne({
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']]
    })
    res.json({ success: true, data: report })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch scheduled report status.' })
  }
})

// POST /api/user/schedule - Create or update scheduled report
router.post('/schedule', authMiddleware, async (req, res) => {
  const { frequency = 'weekly', format = 'pdf' } = req.body
  const user = req.user

  try {
    const nextRun = calcNextRun(frequency)

    // Save or update ScheduledReport in PostgreSQL
    const [report, created] = await ScheduledReport.findOrCreate({
      where: { userId: user.id },
      defaults: {
        userId: user.id,
        frequency,
        format,
        status: 'active',
        nextRunAt: nextRun
      }
    })

    if (!created) {
      await report.update({
        frequency,
        format,
        status: 'active',
        nextRunAt: nextRun
      })
    }

    const reportHtml = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; background-color: #f8fafc; color: #1e293b;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
          <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 30px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Report Scheduled! 📊</h1>
          </div>
          <div style="padding: 40px 30px;">
            <p style="font-size: 16px; line-height: 1.6; margin-bottom: 24px; color: #1e293b;">
              Hello <strong>${user.name}</strong>,
            </p>
            <p style="font-size: 15px; line-height: 1.6; color: #475569; margin-bottom: 24px;">
              Your automated attendance report has been successfully scheduled.
            </p>
            <div style="background-color: #f1f5f9; padding: 20px; border-radius: 12px; margin-bottom: 24px;">
              <p style="margin: 6px 0; font-size: 14px;"><strong>Frequency:</strong> ${frequency.toUpperCase()}</p>
              <p style="margin: 6px 0; font-size: 14px;"><strong>Format:</strong> ${format.toUpperCase()}</p>
              <p style="margin: 6px 0; font-size: 14px;"><strong>Recipient:</strong> ${user.email}</p>
              <p style="margin: 6px 0; font-size: 14px;"><strong>First Delivery:</strong> ${nextRun.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} at 9:00 AM</p>
            </div>
            <div style="text-align: center; margin-top: 32px;">
              <a href="https://attendos.vercel.app/dashboard" style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: bold; font-size: 14px; display: inline-block;">Go to Dashboard</a>
            </div>
          </div>
        </div>
      </div>
    `

    // ✅ Respond immediately
    res.json({
      success: true,
      message: `Report scheduled! You will receive a ${format.toUpperCase()} report ${frequency} on ${user.email}. First report will arrive on ${nextRun.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} at 9:00 AM.`
    })

    // Fire-and-forget confirmation email
    sendEmail({
      to: user.email,
      subject: `[AttendOS] ${frequency.toUpperCase()} Report Scheduled`,
      html: reportHtml,
      text: `Hello ${user.name}, your ${frequency} report (${format}) has been scheduled successfully.`
    }).catch(err => console.error('⚠️ Schedule notification email failed:', err.message));

    const adminAlertEmail = process.env.ADMIN_ALERT_EMAIL;
    if (adminAlertEmail && user.email !== adminAlertEmail) {
      sendEmail({
        to: adminAlertEmail,
        subject: `[Admin Alert] Report Scheduled by ${user.name} (${user.email})`,
        html: reportHtml,
        text: `User ${user.name} (${user.email}) scheduled a ${frequency} report (${format}).`
      }).catch(err => console.error('⚠️ Admin schedule copy failed:', err.message));
    }

  } catch (error) {
    console.error('❌ Schedule route error:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Failed to schedule report. Please try again.' })
    }
  }
})

// GET /api/user/subscription-history - Get all past and current subscription records
router.get('/subscription-history', authMiddleware, async (req, res) => {
  const userId = req.user?.id
  const userEmail = req.user?.email
  try {
    const conditions = []
    if (userId) conditions.push({ userId: userId })
    if (userEmail) conditions.push({ userEmail: userEmail })

    const history = await Subscription.findAll({
      where: conditions.length > 1 ? { [Op.or]: conditions } : conditions[0] || {},
      order: [['updatedAt', 'DESC'], ['createdAt', 'DESC']],
      attributes: ['id', 'planName', 'planType', 'billingCycle', 'status', 'activationDate', 'expiryDate', 'createdAt', 'updatedAt']
    })

    res.json({ success: true, data: history })
  } catch (err) {
    console.warn('⚠️ Subscription history error:', err.message)
    res.json({ success: true, data: [] })
  }
})

export default router
