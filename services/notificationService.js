// ============================================
// NOTIFICATION SERVICE
// ============================================
// In-app notification system with real-time delivery

const sqlite3 = require('sqlite3').verbose();
const { logger } = require('../middleware/logger');
const socketService = require('./socketService');

const DB_PATH = process.env.DB_PATH || './users.db';

class NotificationService {
  // Create a new notification
  async createNotification(userId, title, message, type = 'INFO', metadata = {}) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const notification = await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO notifications (user_id, title, message, type, metadata) VALUES (?, ?, ?, ?, ?)',
          [userId, title, message, type, JSON.stringify(metadata)],
          function(err) {
            if (err) {
              reject(err);
              return;
            }

            // Get the created notification
            db.get(
              'SELECT * FROM notifications WHERE id = ?',
              [this.lastID],
              (err, row) => {
                db.close();
                if (err) reject(err);
                else resolve({
                  ...row,
                  userId: row.user_id,
                  isRead: Boolean(row.is_read),
                  createdAt: row.created_at,
                  metadata: JSON.parse(row.metadata || '{}')
                });
              }
            );
          }
        );
      });

      // Send real-time notification via WebSocket
      socketService.sendNotificationToUser(userId, {
        id: notification.id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        metadata: notification.metadata
      });

      logger.info('Notification created', { 
        notificationId: notification.id, 
        userId, 
        type 
      });

      return notification;

    } catch (error) {
      logger.error('Failed to create notification', { 
        userId, 
        error: error.message 
      });
      throw error;
    }
  }

  // Get user's notifications
  async getUserNotifications(userId, options = {}) {
    try {
      const { 
        unreadOnly = false, 
        limit = 50, 
        offset = 0,
        type = null 
      } = options;

      const db = new sqlite3.Database(DB_PATH);
      
      let query = 'SELECT * FROM notifications WHERE user_id = ?';
      const params = [userId];

      if (unreadOnly) {
        query += ' AND is_read = 0';
      }

      if (type) {
        query += ' AND type = ?';
        params.push(type);
      }

      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const notifications = await new Promise((resolve, reject) => {
        db.all(query, params, (err, rows) => {
          db.close();
          if (err) reject(err);
          else resolve(rows.map(row => ({
            ...row,
            userId: row.user_id,
            isRead: Boolean(row.is_read),
            createdAt: row.created_at,
            metadata: JSON.parse(row.metadata || '{}')
          })));
        });
      });

      return notifications;

    } catch (error) {
      logger.error('Failed to get user notifications', { 
        userId, 
        error: error.message 
      });
      throw error;
    }
  }

  // Mark notification as read
  async markAsRead(notificationId, userId) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
          [notificationId, userId],
          (err) => {
            db.close();
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.info('Notification marked as read', { notificationId, userId });
      return true;

    } catch (error) {
      logger.error('Failed to mark notification as read', { 
        notificationId, 
        userId, 
        error: error.message 
      });
      throw error;
    }
  }

  // Mark all notifications as read for user
  async markAllAsRead(userId) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const result = await new Promise((resolve, reject) => {
        db.run(
          'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
          [userId],
          function(err) {
            db.close();
            if (err) reject(err);
            else resolve(this.changes);
          }
        );
      });

      logger.info('All notifications marked as read', { userId, count: result });
      return result;

    } catch (error) {
      logger.error('Failed to mark all notifications as read', { 
        userId, 
        error: error.message 
      });
      throw error;
    }
  }

  // Get unread notification count
  async getUnreadCount(userId) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const count = await new Promise((resolve, reject) => {
        db.get(
          'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
          [userId],
          (err, row) => {
            db.close();
            if (err) reject(err);
            else resolve(row.count);
          }
        );
      });

      return count;

    } catch (error) {
      logger.error('Failed to get unread count', { 
        userId, 
        error: error.message 
      });
      return 0;
    }
  }

  // Delete notification
  async deleteNotification(notificationId, userId) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      await new Promise((resolve, reject) => {
        db.run(
          'DELETE FROM notifications WHERE id = ? AND user_id = ?',
          [notificationId, userId],
          (err) => {
            db.close();
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.info('Notification deleted', { notificationId, userId });
      return true;

    } catch (error) {
      logger.error('Failed to delete notification', { 
        notificationId, 
        userId, 
        error: error.message 
      });
      throw error;
    }
  }

  // Send notification to multiple users
  async sendBulkNotification(userIds, title, message, type = 'INFO', metadata = {}) {
    try {
      const notifications = [];
      
      for (const userId of userIds) {
        const notification = await this.createNotification(
          userId, 
          title, 
          message, 
          type, 
          metadata
        );
        notifications.push(notification);
      }

      logger.info('Bulk notifications sent', { 
        userCount: userIds.length, 
        type 
      });

      return notifications;

    } catch (error) {
      logger.error('Failed to send bulk notifications', { 
        userIds, 
        error: error.message 
      });
      throw error;
    }
  }

  // Send notification to all users
  async sendGlobalNotification(title, message, type = 'INFO', metadata = {}) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      // Get all active user IDs
      const userIds = await new Promise((resolve, reject) => {
        db.all(
          'SELECT id FROM users WHERE is_active = 1',
          (err, rows) => {
            db.close();
            if (err) reject(err);
            else resolve(rows.map(row => row.id));
          }
        );
      });

      return await this.sendBulkNotification(userIds, title, message, type, metadata);

    } catch (error) {
      logger.error('Failed to send global notification', { 
        error: error.message 
      });
      throw error;
    }
  }

  // Clean old notifications
  async cleanOldNotifications(daysOld = 30) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const result = await new Promise((resolve, reject) => {
        db.run(
          'DELETE FROM notifications WHERE created_at < datetime("now", "-" || ? || " days")',
          [daysOld],
          function(err) {
            db.close();
            if (err) reject(err);
            else resolve(this.changes);
          }
        );
      });

      logger.info('Old notifications cleaned', { 
        daysOld, 
        deletedCount: result 
      });

      return result;

    } catch (error) {
      logger.error('Failed to clean old notifications', { 
        error: error.message 
      });
      throw error;
    }
  }

  // Notification templates
  templates = {
    WELCOME: (userName) => ({
      title: 'Welcome to User Hub!',
      message: `Hi ${userName}, welcome to our platform! We're excited to have you on board.`,
      type: 'SUCCESS'
    }),

    PASSWORD_CHANGED: () => ({
      title: 'Password Changed',
      message: 'Your password has been successfully changed.',
      type: 'INFO'
    }),

    LOGIN_ALERT: (ipAddress, userAgent) => ({
      title: 'New Login Detected',
      message: `A new login was detected from ${ipAddress}`,
      type: 'WARNING',
      metadata: { ipAddress, userAgent }
    }),

    FILE_UPLOADED: (fileName) => ({
      title: 'File Uploaded',
      message: `Your file "${fileName}" has been uploaded successfully.`,
      type: 'SUCCESS'
    }),

    SYSTEM_MAINTENANCE: (maintenanceTime) => ({
      title: 'Scheduled Maintenance',
      message: `System maintenance is scheduled for ${maintenanceTime}. Please save your work.`,
      type: 'WARNING',
      metadata: { maintenanceTime }
    }),

    ACCOUNT_LOCKED: () => ({
      title: 'Account Security Alert',
      message: 'Your account has been temporarily locked due to suspicious activity.',
      type: 'ERROR'
    })
  };

  // Send templated notification
  async sendTemplatedNotification(userId, templateName, ...args) {
    try {
      const template = this.templates[templateName];
      if (!template) {
        throw new Error(`Unknown notification template: ${templateName}`);
      }

      const { title, message, type, metadata } = template(...args);
      return await this.createNotification(userId, title, message, type, metadata);

    } catch (error) {
      logger.error('Failed to send templated notification', { 
        userId, 
        templateName, 
        error: error.message 
      });
      throw error;
    }
  }
}

module.exports = new NotificationService();