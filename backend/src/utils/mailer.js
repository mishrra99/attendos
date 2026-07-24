import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

export const sendEmail = async ({ to, subject, text, html }) => {
  const cleanUser = (process.env.EMAIL_USER || 'shreymishra084@gmail.com').trim();
  const cleanPass = (process.env.EMAIL_PASS || 'yhqyubzzycetyygv').replace(/\s+/g, '');

  console.log(`📧 Attempting real email dispatch to: ${to} | Subject: ${subject}`);

  // 1. Try Primary Transporter (Port 465 SSL)
  try {
    const primaryTransporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      family: 4, // Force IPv4 for Render
      auth: {
        user: cleanUser,
        pass: cleanPass,
      },
      connectionTimeout: 8000,
      socketTimeout: 8000,
      greetingTimeout: 8000,
    });

    const info = await primaryTransporter.sendMail({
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

    console.log('✅ Email successfully sent via SSL Port 465 to %s | MessageID: %s', to, info.messageId);
    return { success: true, messageId: info.messageId, response: info.response };
  } catch (sslErr) {
    console.warn('⚠️ Port 465 SSL failed/timed out. Switching to Fallback Port 587 STARTTLS:', sslErr.message);

    // 2. Retry with Secondary Transporter (Port 587 STARTTLS)
    try {
      const fallbackTransporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false, // STARTTLS
        requireTLS: true,
        family: 4,
        auth: {
          user: cleanUser,
          pass: cleanPass,
        },
        connectionTimeout: 10000,
        socketTimeout: 10000,
        greetingTimeout: 10000,
      });

      const info = await fallbackTransporter.sendMail({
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

      console.log('✅ Email successfully sent via STARTTLS Port 587 to %s | MessageID: %s', to, info.messageId);
      return { success: true, messageId: info.messageId, response: info.response };
    } catch (fallbackErr) {
      console.error('❌ Both SMTP Port 465 and Port 587 failed:', fallbackErr.message || fallbackErr);
      return { success: false, error: fallbackErr.message };
    }
  }
};
