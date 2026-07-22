import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import { User, Payment, Subscription } from '../db.js'
import { Op } from 'sequelize'
import { sendEmail } from '../utils/mailer.js'

const router = Router()

// GET /api/user/stats - Get dashboard statistics
router.get('/stats', authMiddleware, async (req, res) => {
  const userId = req.user.id

  try {
    // 1. Get current subscription
    const subscription = await Subscription.findOne({
      where: { userId },
      order: [['createdAt', 'DESC']]
    })

    // 2. Get total spent (Sum of payments)
    const totalSpent = await Payment.sum('amount', { where: { userId } }) || 0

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
      // Note: In production you might want to use sequelize.fn('MONTH', ...) for better grouping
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
        groupedData[monthName] += p.amount
      }
    })

    // Convert to Recharts format
    const chartData = Object.entries(groupedData)
      .map(([name, amount]) => ({ name, amount }))
      .reverse()

    res.json({
      success: true,
      data: {
        subscription: subscription || { planName: 'No Active Plan', status: 'none', endDate: null },
        totalSpent,
        chartData,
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

// POST /api/user/schedule - Mock report scheduling
router.post('/schedule', authMiddleware, async (req, res) => {
  const { frequency, format } = req.body
  const user = req.user

  try {
    // Notify admin
    await sendEmail({
      to: 'shreymishra084@gmail.com',
      subject: `New Report Request: ${user.name}`,
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #6366f1;">Report Scheduled!</h2>
          <p><strong>User:</strong> ${user.name} (${user.email})</p>
          <p><strong>Frequency:</strong> ${frequency}</p>
          <p><strong>Format:</strong> ${format}</p>
          <hr />
          <p style="font-size: 12px; color: #666;">This is an automated notification from AttendOS.</p>
        </div>
      `
    });

    res.json({
      success: true,
      message: `Report scheduled! You will receive a ${format} file ${frequency} on your email.`
    })
  } catch (error) {
    console.error('❌ Schedule email error:', error);
    res.status(500).json({ success: false, message: 'Process started, but notification failed.' })
  }
})

export default router
