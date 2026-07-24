import { Router } from 'express'
import dotenv from 'dotenv'

dotenv.config()

import { sendEmail } from '../utils/mailer.js'

const router = Router()

// Admin notification email
const RECIPIENT_EMAIL = 'shreymishra084@gmail.com'

// POST /api/subscribe
router.post('/subscribe', async (req, res) => {
  const { email } = req.body

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email address is required.'
    })
  }

  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid email address.'
    })
  }

  try {
    // 1. Welcome Email for Subscriber
    const subscriberHtml = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; background-color: #f8fafc; color: #1e293b;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
          <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 30px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Welcome to AttendOS! 🎉</h1>
          </div>
          <div style="padding: 40px 30px;">
            <p style="font-size: 16px; line-height: 1.6; margin-bottom: 16px; color: #1e293b;">
              Thank you for subscribing to the AttendOS newsletter!
            </p>
            <p style="font-size: 15px; line-height: 1.6; color: #475569; margin-bottom: 24px;">
              You are all set to receive product updates, news, and insights on modern workforce and attendance management.
            </p>
            <div style="text-align: center; margin-top: 32px;">
              <a href="https://attendos.vercel.app" style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: bold; font-size: 14px; display: inline-block;">Visit AttendOS</a>
            </div>
          </div>
        </div>
      </div>
    `

    // 2. Notification Email for Admin
    const adminHtml = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; background-color: #f8fafc; color: #1e293b;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
          <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 30px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">New Subscriber!</h1>
          </div>
          <div style="padding: 40px 30px;">
            <p style="font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
              You have a new subscriber for the AttendOS newsletter.
            </p>
            <div style="background-color: #f1f5f9; padding: 20px; border-radius: 12px; margin-bottom: 24px; text-align: center;">
              <span style="font-size: 18px; color: #6366f1; font-weight: bold;">${email}</span>
            </div>
          </div>
        </div>
      </div>
    `

    // Send Welcome Email to Subscriber
    try {
      await sendEmail({
        to: email,
        subject: 'Welcome to AttendOS Newsletter!',
        html: subscriberHtml,
        text: `Thank you for subscribing to AttendOS! Visit: https://attendos.vercel.app`,
      });
    } catch (subErr) {
      console.error('⚠️ Subscriber email failed:', subErr.message);
    }

    // Send Notification Email to Admin
    try {
      await sendEmail({
        to: RECIPIENT_EMAIL,
        subject: 'New Newsletter Subscription - AttendOS',
        html: adminHtml,
        text: `New subscriber: ${email}`,
      });
    } catch (adminErr) {
      console.error('⚠️ Admin notification email failed:', adminErr.message);
    }

    // Always return success to the user
    res.status(200).json({
      success: true,
      message: 'Thank you for subscribing! Check your inbox for confirmation.',
    })
  } catch (error) {
    console.error('❌ Subscribe route error:', error)
    res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again later.',
    })
  }
})

export default router

