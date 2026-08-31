import nodemailer from 'nodemailer';

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailParams): Promise<void> {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || 'SmartOD <noreply@smartod.edu>';

  // Check if SMTP is configured. If not, log to console
  if (!host || !user || !pass) {
    console.log('\n===== EMAIL LOG (SIMULATED) =====');
    console.log(`From:    ${from}`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log('---------------------------------');
    console.log('Body HTML:\n', html);
    console.log('=================================\n');
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // true for 465, false for other ports
      auth: {
        user,
        pass,
      },
    });

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });

    console.log(`[Email] Message sent successfully to ${to}. Message ID: ${info.messageId}`);
  } catch (error) {
    console.error(`[Email Error] Failed to send email to ${to}:`, error);
  }
}
