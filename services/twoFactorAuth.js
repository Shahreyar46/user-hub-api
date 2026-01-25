// ============================================
// TWO-FACTOR AUTHENTICATION SERVICE
// ============================================
// TOTP-based 2FA using Google Authenticator

const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const sqlite3 = require('sqlite3').verbose();
const { logger } = require('../middleware/logger');

const DB_PATH = process.env.DB_PATH || './users.db';

class TwoFactorAuthService {
  // Generate 2FA secret for user
  async generateSecret(userId, userEmail) {
    try {
      const secret = speakeasy.generateSecret({
        name: `User Hub API (${userEmail})`,
        issuer: 'User Hub API',
        length: 32
      });

      // Store secret in database
      const db = new sqlite3.Database(DB_PATH);
      
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE users SET two_factor_secret = ?, two_factor_enabled = 0 WHERE id = ?',
          [secret.base32, userId],
          (err) => {
            db.close();
            if (err) reject(err);
            else resolve();
          }
        );
      });

      // Generate QR code
      const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

      logger.info('2FA secret generated', { userId });

      return {
        secret: secret.base32,
        qrCode: qrCodeUrl,
        manualEntryKey: secret.base32
      };

    } catch (error) {
      logger.error('Failed to generate 2FA secret', { userId, error: error.message });
      throw error;
    }
  }

  // Verify 2FA token and enable 2FA
  async enable2FA(userId, token) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      // Get user's secret
      const user = await new Promise((resolve, reject) => {
        db.get(
          'SELECT two_factor_secret FROM users WHERE id = ?',
          [userId],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });

      if (!user || !user.two_factor_secret) {
        throw new Error('2FA secret not found. Please generate a new secret.');
      }

      // Verify token
      const verified = speakeasy.totp.verify({
        secret: user.two_factor_secret,
        encoding: 'base32',
        token: token,
        window: 2 // Allow 2 time steps (60 seconds) tolerance
      });

      if (!verified) {
        throw new Error('Invalid 2FA token');
      }

      // Enable 2FA
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE users SET two_factor_enabled = 1 WHERE id = ?',
          [userId],
          (err) => {
            db.close();
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.info('2FA enabled for user', { userId });
      return true;

    } catch (error) {
      logger.error('Failed to enable 2FA', { userId, error: error.message });
      throw error;
    }
  }

  // Disable 2FA
  async disable2FA(userId, token) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      // Get user's secret
      const user = await new Promise((resolve, reject) => {
        db.get(
          'SELECT two_factor_secret, two_factor_enabled FROM users WHERE id = ?',
          [userId],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });

      if (!user || !user.two_factor_enabled) {
        throw new Error('2FA is not enabled for this user');
      }

      // Verify token
      const verified = speakeasy.totp.verify({
        secret: user.two_factor_secret,
        encoding: 'base32',
        token: token,
        window: 2
      });

      if (!verified) {
        throw new Error('Invalid 2FA token');
      }

      // Disable 2FA and remove secret
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE users SET two_factor_enabled = 0, two_factor_secret = NULL WHERE id = ?',
          [userId],
          (err) => {
            db.close();
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.info('2FA disabled for user', { userId });
      return true;

    } catch (error) {
      logger.error('Failed to disable 2FA', { userId, error: error.message });
      throw error;
    }
  }

  // Verify 2FA token during login
  async verify2FAToken(userId, token) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const user = await new Promise((resolve, reject) => {
        db.get(
          'SELECT two_factor_secret, two_factor_enabled FROM users WHERE id = ?',
          [userId],
          (err, row) => {
            db.close();
            if (err) reject(err);
            else resolve(row);
          }
        );
      });

      if (!user || !user.two_factor_enabled || !user.two_factor_secret) {
        return false;
      }

      const verified = speakeasy.totp.verify({
        secret: user.two_factor_secret,
        encoding: 'base32',
        token: token,
        window: 2
      });

      logger.info('2FA verification attempt', { userId, verified });
      return verified;

    } catch (error) {
      logger.error('2FA verification failed', { userId, error: error.message });
      return false;
    }
  }

  // Check if user has 2FA enabled
  async is2FAEnabled(userId) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const user = await new Promise((resolve, reject) => {
        db.get(
          'SELECT two_factor_enabled FROM users WHERE id = ?',
          [userId],
          (err, row) => {
            db.close();
            if (err) reject(err);
            else resolve(row);
          }
        );
      });

      return user ? Boolean(user.two_factor_enabled) : false;

    } catch (error) {
      logger.error('Failed to check 2FA status', { userId, error: error.message });
      return false;
    }
  }

  // Generate backup codes for 2FA
  async generateBackupCodes(userId) {
    try {
      const codes = [];
      for (let i = 0; i < 10; i++) {
        codes.push(Math.random().toString(36).substring(2, 10).toUpperCase());
      }

      const db = new sqlite3.Database(DB_PATH);
      
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE users SET two_factor_backup_codes = ? WHERE id = ?',
          [JSON.stringify(codes), userId],
          (err) => {
            db.close();
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.info('2FA backup codes generated', { userId });
      return codes;

    } catch (error) {
      logger.error('Failed to generate backup codes', { userId, error: error.message });
      throw error;
    }
  }

  // Verify backup code
  async verifyBackupCode(userId, code) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const user = await new Promise((resolve, reject) => {
        db.get(
          'SELECT two_factor_backup_codes FROM users WHERE id = ?',
          [userId],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });

      if (!user || !user.two_factor_backup_codes) {
        return false;
      }

      const backupCodes = JSON.parse(user.two_factor_backup_codes);
      const codeIndex = backupCodes.indexOf(code.toUpperCase());

      if (codeIndex === -1) {
        return false;
      }

      // Remove used backup code
      backupCodes.splice(codeIndex, 1);

      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE users SET two_factor_backup_codes = ? WHERE id = ?',
          [JSON.stringify(backupCodes), userId],
          (err) => {
            db.close();
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.info('2FA backup code used', { userId });
      return true;

    } catch (error) {
      logger.error('Failed to verify backup code', { userId, error: error.message });
      return false;
    }
  }
}

module.exports = new TwoFactorAuthService();