import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

export const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const rawUser = process.env.EMAIL_USER || '';
    const rawPass = process.env.EMAIL_PASS || '';

    const cleanUser = rawUser.trim();
    const cleanPass = rawPass.replace(/\s+/g, '');

    const isConfigured = 
      cleanUser && 
      cleanUser !== 'your-email@gmail.com' &&
      cleanPass;

    if (!isConfigured) {
      console.warn('⚠️ Email credentials not configured. Simulation mode.');
      console.log(`📧 Simulation Email to: ${to} | Subject: ${subject}`);
      return { success: true, simulated: true };
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      family: 4, // Force IPv4 for Render
      auth: {
        user: cleanUser,
        pass: cleanPass,
      },
      connectionTimeout: 15000,
      socketTimeout: 15000,
      greetingTimeout: 15000,
    });

    const info = await transporter.sendMail({
      from: `AttendOS <${cleanUser}>`,
      to,
      subject,
      text,
      html,
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'high'
      }
    });

    console.log('✅ Email successfully sent to %s | ID: %s | Response: %s', to, info.messageId, info.response);
    return { success: true, messageId: info.messageId, response: info.response };
  } catch (error) {
    console.error('❌ Error sending email (SMTP failed):', error.message || error);
    return { success: false, error: error.message };
  }
};


