import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  family: 4, // Force IPv4 to prevent ENETUNREACH on Render.com
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS ? process.env.EMAIL_PASS.replace(/\s+/g, '') : '',
  },
  connectionTimeout: 15000,
  socketTimeout: 15000,
  greetingTimeout: 15000,
});


export const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const isConfigured = 
      process.env.EMAIL_USER && 
      process.env.EMAIL_USER !== 'your-email@gmail.com' &&
      process.env.EMAIL_PASS;

    if (!isConfigured) {
      console.warn('⚠️ Email credentials not configured. Simulation mode.');
      console.log(`📧 Simulation Email to: ${to} | Subject: ${subject}`);
      return { success: true, simulated: true };
    }

    const info = await transporter.sendMail({
      from: `"AttendOS System" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html,
    });

    console.log('✅ Email sent: %s', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending email (SMTP failed):', error.message || error);
    return { success: false, error: error.message };
  }
}

