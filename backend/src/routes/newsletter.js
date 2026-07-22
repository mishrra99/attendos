import { Router } from 'express'
import nodemailer from 'nodemailer'
import dotenv from 'dotenv'

dotenv.config()

import { sendEmail } from '../utils/mailer.js'

const router = Router()

// Recipient email as requested by user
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
    const mailOptions = {
      from: process.env.EMAIL_USER || 'noreply@attendos.com',
      to: RECIPIENT_EMAIL,
      subject: 'New Newsletter Subscription - AttendOS',
      text: `Hello,\n\nA new user has subscribed to the AttendOS newsletter.\n\nSubscriber Email: ${email}\n\nStay in the loop with them!`,
      html: `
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
              <p style="font-size: 14px; color: #64748b; text-align: center;">
                This email was sent from your AttendOS Portal.
            </div>
          </div>
        </div>
      `,
    }

    // Attempt to send email
    await sendEmail({
      to: RECIPIENT_EMAIL,
      subject: 'New Newsletter Subscription - AttendOS',
      html: mailOptions.html,
      text: mailOptions.text
    });

    res.status(200).json({
      success: true,
      message: 'Thank you for subscribing! You have been added to our list.',
    })
  } catch (error) {
    console.error('❌ Error sending subscription email:', error)

    // Even if email fails, we might want to return success if we store it in a database
    // But since this is purely for notification, we'll return an error if it fails and credentials were set
    res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again later.',
    })
  }
})

export default router
