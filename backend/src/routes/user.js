import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import { User, Payment, Subscription } from '../db.js'
import { Op } from 'sequelize'
import { sendEmail } from '../utils/mailer.js'
import { healSubscriptionCredentials } from './payment.js'

const router = Router()

// GET /api/user/stats - Get dashboard statistics
router.get('/stats', authMiddleware, async (req, res) => {
  const userId = req.user.id

  try {
    // 0. Auto-heal any misaligned portal credentials on subscription
    await healSubscriptionCredentials(userId)

    // 1. Get current subscription
    const subscription = await Subscription.findOne({
      where: { userId },
      order: [['createdAt', 'DESC']]
    })

    // 2. Get total spent (Sum of payments) — amounts stored in paise, convert to INR
    const totalSpentPaise = await Payment.sum('amount', { where: { userId } }) || 0
    const totalSpent = Math.round(totalSpentPaise / 100)

    // 3. Get monthly payments for chart (last 6 months)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

    const payments = await Payment.findAll({
      where: { 
        userId,
        createdAt: {
          [Op.gte]: sixMonthsAgo
        }
      },
      order: [['createdAt', 'ASC']]
    })

    // Grouping by month for chart
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const groupedData = {}
    
    // Initialize last 6 months with 0 to ensure we have data points even for empty months
    for (let i = 0; i < 6; i++) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      groupedData[months[d.getMonth()]] = 0
    }

    payments.forEach(p => {
      const monthName = months[new Date(p.createdAt).getMonth()]
      if (groupedData[monthName] !== undefined) {
        // Convert from paise to INR for display
        groupedData[monthName] += Math.round((p.amount || 0) / 100)
      }
    })

    // Convert to Recharts format
    const chartData = Object.entries(groupedData)
      .map(([name, amount]) => ({ name, amount }))
      .reverse()

    // Auto-expire check
    let subData = null
    if (subscription) {
      if (['active', 'trial'].includes(subscription.status) && subscription.expiryDate && new Date(subscription.expiryDate) <= new Date()) {
        await subscription.update({ status: 'expired' })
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

    // Get trialUsed status for the user
    const user = await User.findByPk(userId, { attributes: ['trialUsed'] })

    res.json({
      success: true,
      data: {
        subscription: subData || { planName: 'No Active Plan', planType: null, status: 'none', expiryDate: null },
        totalSpent,
        chartData,
        trialUsed: user?.trialUsed || false,
        portal: {
          url: '/portal',
          email: subscription?.portalEmail || '',
          password: subscription?.portalPassword || ''
        }
      }
    })
  } catch (error) {
    console.error('❌ Stats fetch error:', error)
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard statistics.' })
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

// POST /api/user/schedule - Schedule report
router.post('/schedule', authMiddleware, async (req, res) => {
  const { frequency = 'weekly', format = 'pdf' } = req.body
  const user = req.user

  try {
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
            </div>
            <div style="text-align: center; margin-top: 32px;">
              <a href="https://attendos.vercel.app" style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: bold; font-size: 14px; display: inline-block;">Go to Dashboard</a>
            </div>
          </div>
        </div>
      </div>
    `

    // Attempt to send email to user
    try {
      await sendEmail({
        to: user.email,
        subject: `[AttendOS] ${frequency.toUpperCase()} Report Scheduled`,
        html: reportHtml,
        text: `Hello ${user.name}, your ${frequency} report (${format}) has been scheduled successfully.`
      });
    } catch (emailErr) {
      console.error('⚠️ Schedule notification email failed:', emailErr.message);
    }

    // Also send notification copy to Admin shreymishra084@gmail.com
    if (user.email !== 'shreymishra084@gmail.com') {
      try {
        await sendEmail({
          to: 'shreymishra084@gmail.com',
          subject: `[Admin Alert] Report Scheduled by ${user.name} (${user.email})`,
          html: reportHtml,
          text: `User ${user.name} (${user.email}) scheduled a ${frequency} report (${format}).`
        });
      } catch (adminErr) {
        console.error('⚠️ Admin schedule copy failed:', adminErr.message);
      }
    }


    res.json({
      success: true,
      message: `Report scheduled! You will receive a ${format.toUpperCase()} report ${frequency} on ${user.email}.`
    })
  } catch (error) {
    console.error('❌ Schedule route error:', error);
    res.status(500).json({ success: false, message: 'Failed to schedule report. Please try again.' })
  }
})

export default router

