const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT),
    secure: process.env.EMAIL_PORT === '465',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = createTransporter();
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  };
  return transporter.sendMail(mailOptions);
};

const emailTemplates = {
  welcome: (name, verificationUrl) => ({
    subject: 'Welcome to Snappshoot! Verify your email',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; text-align: center;">
          <h1 style="color: white; margin: 0;">📸 Snappshoot</h1>
        </div>
        <div style="padding: 40px; background: #f9f9f9;">
          <h2>Welcome, ${name}!</h2>
          <p>Thank you for joining Snappshoot. Please verify your email address to get started.</p>
          <a href="${verificationUrl}" style="display: inline-block; background: #667eea; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; font-weight: bold; margin: 20px 0;">
            Verify Email Address
          </a>
          <p style="color: #888; font-size: 14px;">This link expires in 24 hours.</p>
        </div>
      </div>
    `,
  }),

  bookingConfirmation: (clientName, booking) => ({
    subject: `Booking Confirmed - ${booking.bookingId}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; text-align: center;">
          <h1 style="color: white; margin: 0;">📸 Snappshoot</h1>
        </div>
        <div style="padding: 40px; background: #f9f9f9;">
          <h2>Booking Confirmed! 🎉</h2>
          <p>Hi ${clientName}, your booking has been confirmed.</p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
            <p><strong>Package:</strong> ${booking.package.name}</p>
            <p><strong>Date:</strong> ${new Date(booking.date).toLocaleDateString()}</p>
            <p><strong>Time:</strong> ${booking.startTime}</p>
            <p><strong>Amount:</strong> $${booking.payment.amount}</p>
          </div>
        </div>
      </div>
    `,
  }),

  resetPassword: (name, resetUrl) => ({
    subject: 'Password Reset Request - Snappshoot',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; text-align: center;">
          <h1 style="color: white; margin: 0;">📸 Snappshoot</h1>
        </div>
        <div style="padding: 40px; background: #f9f9f9;">
          <h2>Password Reset</h2>
          <p>Hi ${name}, you requested a password reset.</p>
          <a href="${resetUrl}" style="display: inline-block; background: #667eea; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; font-weight: bold; margin: 20px 0;">
            Reset Password
          </a>
          <p style="color: #888; font-size: 14px;">This link expires in 1 hour. If you did not request this, ignore this email.</p>
        </div>
      </div>
    `,
  }),

  bookingRequest: (photographerName, clientName, booking) => ({
    subject: `New Booking Request - ${booking.bookingId}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; text-align: center;">
          <h1 style="color: white; margin: 0;">📸 Snappshoot</h1>
        </div>
        <div style="padding: 40px; background: #f9f9f9;">
          <h2>New Booking Request!</h2>
          <p>Hi ${photographerName}, you have a new booking request from ${clientName}.</p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
            <p><strong>Package:</strong> ${booking.package.name}</p>
            <p><strong>Date:</strong> ${new Date(booking.date).toLocaleDateString()}</p>
            <p><strong>Time:</strong> ${booking.startTime}</p>
          </div>
          <p>Please log in to confirm or reject this booking within 24 hours.</p>
        </div>
      </div>
    `,
  }),
};

module.exports = { sendEmail, emailTemplates };
