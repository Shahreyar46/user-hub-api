// ============================================
// EMAIL SERVICE
// ============================================
// Nodemailer service for sending emails

const nodemailer = require('nodemailer');
const { logger } = require('../middleware/logger');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initTransporter();
  }

  async initTransporter() {
    try {
      // Configure transporter based on environment
      if (process.env.NODE_ENV === 'production') {
        // Production email service (e.g., SendGrid, AWS SES)
        this.transporter = nodemailer.createTransport({
          service: process.env.EMAIL_SERVICE || 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        });
      } else {
        // Development - use Ethereal Email for testing
        const testAccount = await nodemailer.createTestAccount();
        
        this.transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass
          }
        });
        
        logger.info('Test email account created', {
          user: testAccount.user,
          pass: testAccount.pass
        });
      }

      // Verify connection
      await this.transporter.verify();
      logger.info('Email service initialized successfully');
    } catch (error) {
      logger.error('Email service initialization failed', { error: error.message });
    }
  }

  async sendEmail(options) {
    if (!this.transporter) {
      throw new Error('Email service not initialized');
    }

    const mailOptions = {
      from: process.env.EMAIL_FROM || 'noreply@userhub.com',
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      
      logger.info('Email sent successfully', {
        to: options.to,
        subject: options.subject,
        messageId: info.messageId
      });

      // In development, log the preview URL
      if (process.env.NODE_ENV !== 'production') {
        logger.info('Preview URL: ' + nodemailer.getTestMessageUrl(info));
      }

      return {
        success: true,
        messageId: info.messageId,
        previewUrl: process.env.NODE_ENV !== 'production' ? 
          nodemailer.getTestMessageUrl(info) : null
      };
    } catch (error) {
      logger.error('Email send failed', { 
        error: error.message,
        to: options.to,
        subject: options.subject
      });
      throw error;
    }
  }

  // Welcome email template
  async sendWelcomeEmail(user) {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Welcome to User Hub!</h2>
        <p>Hi ${user.name},</p>
        <p>Thank you for joining User Hub. Your account has been created successfully.</p>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3>Account Details:</h3>
          <p><strong>Name:</strong> ${user.name}</p>
          <p><strong>Email:</strong> ${user.email}</p>
          <p><strong>Role:</strong> ${user.role}</p>
        </div>
        <p>You can now log in and start using our services.</p>
        <p>Best regards,<br>The User Hub Team</p>
      </div>
    `;

    return this.sendEmail({
      to: user.email,
      subject: 'Welcome to User Hub!',
      html: html,
      text: `Welcome to User Hub! Hi ${user.name}, thank you for joining us.`
    });
  }

  // Password reset email
  async sendPasswordResetEmail(user, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Password Reset Request</h2>
        <p>Hi ${user.name},</p>
        <p>You requested a password reset for your User Hub account.</p>
        <p>Click the button below to reset your password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" 
             style="background: #007bff; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 5px; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p>Or copy and paste this link in your browser:</p>
        <p style="word-break: break-all; color: #666;">${resetUrl}</p>
        <p><strong>This link will expire in 1 hour.</strong></p>
        <p>If you didn't request this reset, please ignore this email.</p>
        <p>Best regards,<br>The User Hub Team</p>
      </div>
    `;

    return this.sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      html: html,
      text: `Password reset requested. Visit: ${resetUrl}`
    });
  }
}

// Export singleton instance
module.exports = new EmailService();