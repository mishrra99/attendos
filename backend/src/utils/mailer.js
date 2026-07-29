import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const isProduction = process.env.NODE_ENV === 'production' || RESEND_API_KEY;

// ── RESEND (Production - HTTPS API, works on Render free tier) ──────────────
const sendViaResend = async ({ to, subject, html, text }) => {
  const resend = new Resend(RESEND_API_KEY);

  // Use onboarding@resend.dev until a custom domain is verified on Resend
  // After verifying attendos.io on Resend dashboard, change to: noreply@attendos.io
  const FROM = process.env.RESEND_FROM || 'AttendOS <onboarding@resend.dev>';

  console.log(`📧 [Resend] Sending to: ${to} | Subject: ${subject}`);

  const { data, error } = await resend.emails.send({
    from: FROM,
    to: [to],
    subject,
    html,
    text,
  });

  if (error) {
    console.error('❌ [Resend] Email failed:', error);
    return { success: false, error: error.message };
  }

  console.log(`✅ [Resend] Email sent | ID: ${data?.id}`);
  return { success: true, messageId: data?.id };
};

// ── NODEMAILER (Local development fallback) ──────────────────────────────────
const sendViaNodemailer = async ({ to, subject, html, text }) => {
  const cleanUser = (process.env.EMAIL_USER || 'shreymishra084@gmail.com').trim();
  const cleanPass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');

  console.log(`📧 [Nodemailer] Sending to: ${to} | Subject: ${subject}`);

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      requireTLS: true,
      auth: { user: cleanUser, pass: cleanPass },
      connectionTimeout: 10000,
      socketTimeout: 10000,
    });

    const info = await transporter.sendMail({
      from: `AttendOS <${cleanUser}>`,
      to,
      subject,
      text,
      html,
    });

    console.log(`✅ [Nodemailer] Email sent | MessageID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error('❌ [Nodemailer] Email failed:', err.message);
    return { success: false, error: err.message };
  }
};

// ── PUBLIC SEND FUNCTION ─────────────────────────────────────────────────────
export const sendEmail = async ({ to, subject, text, html }) => {
  if (isProduction && RESEND_API_KEY) {
    return sendViaResend({ to, subject, html, text });
  }
  // Local dev: try nodemailer
  return sendViaNodemailer({ to, subject, html, text });
};
