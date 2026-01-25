// ============================================
// AUDIT LOGGING SERVICE
// ============================================
// Track all user actions and system events for security and compliance

const sqlite3 = require('sqlite3').verbose();
const { logger } = require('../middleware/logger');

const DB_PATH = process.env.DB_PATH || './users.db';

class AuditService {
  // Log user action
  async logAction(userId, action, resource, resourceId = null, details = null, req = null) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const auditLog = {
        user_id: userId,
        action: action,
        resource: resource,
        resource_id: resourceId,
        details: details ? JSON.stringify(details) : null,
        ip_address: req ? (req.ip || req.connection.remoteAddress) : null,
        user_agent: req ? req.get('User-Agent') : null,
        timestamp: new Date().toISOString()
      };

      const logId = await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO audit_logs 
           (user_id, action, resource, resource_id, details, ip_address, user_agent, created_at) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            auditLog.user_id,
            auditLog.action,
            auditLog.resource,
            auditLog.resource_id,
            auditLog.details,
            auditLog.ip_address,
            auditLog.user_agent,
            auditLog.timestamp
          ],
          function(err) {
            db.close();
            if (err) reject(err);
            else resolve(this.lastID);
          }
        );
      });

      logger.info('Audit log created', {
        auditId: logId,
        userId,
        action,
        resource,
        resourceId
      });

      return logId;

    } catch (error) {
      logger.error('Failed to create audit log', {
        userId,
        action,
        resource,
        error: error.message
      });
      // Don't throw error to avoid breaking the main operation
    }
  }

  // Get audit logs with filtering
  async getAuditLogs(options = {}) {
    try {
      const {
        userId = null,
        action = null,
        resource = null,
        startDate = null,
        endDate = null,
        limit = 100,
        offset = 0
      } = options;

      const db = new sqlite3.Database(DB_PATH);
      
      let query = `
        SELECT al.*, u.name as user_name, u.email as user_email 
        FROM audit_logs al 
        LEFT JOIN users u ON al.user_id = u.id 
        WHERE 1=1
      `;
      const params = [];

      if (userId) {
        query += ' AND al.user_id = ?';
        params.push(userId);
      }

      if (action) {
        query += ' AND al.action = ?';
        params.push(action);
      }

      if (resource) {
        query += ' AND al.resource = ?';
        params.push(resource);
      }

      if (startDate) {
        query += ' AND al.created_at >= ?';
        params.push(startDate);
      }

      if (endDate) {
        query += ' AND al.created_at <= ?';
        params.push(endDate);
      }

      query += ' ORDER BY al.created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const logs = await new Promise((resolve, reject) => {
        db.all(query, params, (err, rows) => {
          db.close();
          if (err) reject(err);
          else resolve(rows.map(row => ({
            id: row.id,
            userId: row.user_id,
            userName: row.user_name,
            userEmail: row.user_email,
            action: row.action,
            resource: row.resource,
            resourceId: row.resource_id,
            details: row.details ? JSON.parse(row.details) : null,
            ipAddress: row.ip_address,
            userAgent: row.user_agent,
            createdAt: row.created_at
          })));
        });
      });

      return logs;

    } catch (error) {
      logger.error('Failed to get audit logs', { error: error.message });
      throw error;
    }
  }

  // Get audit statistics
  async getAuditStats(days = 30) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const stats = await new Promise((resolve, reject) => {
        db.all(`
          SELECT 
            action,
            resource,
            COUNT(*) as count,
            COUNT(DISTINCT user_id) as unique_users
          FROM audit_logs 
          WHERE created_at >= datetime('now', '-${days} days')
          GROUP BY action, resource
          ORDER BY count DESC
        `, (err, rows) => {
          db.close();
          if (err) reject(err);
          else resolve(rows);
        });
      });

      return stats;

    } catch (error) {
      logger.error('Failed to get audit stats', { error: error.message });
      throw error;
    }
  }

  // Clean old audit logs
  async cleanOldLogs(daysToKeep = 90) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      
      const result = await new Promise((resolve, reject) => {
        db.run(
          'DELETE FROM audit_logs WHERE created_at < datetime("now", "-" || ? || " days")',
          [daysToKeep],
          function(err) {
            db.close();
            if (err) reject(err);
            else resolve(this.changes);
          }
        );
      });

      logger.info('Old audit logs cleaned', { 
        daysToKeep, 
        deletedCount: result 
      });

      return result;

    } catch (error) {
      logger.error('Failed to clean old audit logs', { error: error.message });
      throw error;
    }
  }

  // Predefined audit actions
  actions = {
    // Authentication
    LOGIN: 'LOGIN',
    LOGOUT: 'LOGOUT',
    LOGIN_FAILED: 'LOGIN_FAILED',
    PASSWORD_CHANGED: 'PASSWORD_CHANGED',
    TWO_FA_ENABLED: 'TWO_FA_ENABLED',
    TWO_FA_DISABLED: 'TWO_FA_DISABLED',

    // User Management
    USER_CREATED: 'USER_CREATED',
    USER_UPDATED: 'USER_UPDATED',
    USER_DELETED: 'USER_DELETED',
    USER_ACTIVATED: 'USER_ACTIVATED',
    USER_DEACTIVATED: 'USER_DEACTIVATED',
    ROLE_CHANGED: 'ROLE_CHANGED',

    // File Operations
    FILE_UPLOADED: 'FILE_UPLOADED',
    FILE_DOWNLOADED: 'FILE_DOWNLOADED',
    FILE_DELETED: 'FILE_DELETED',

    // System Operations
    CACHE_CLEARED: 'CACHE_CLEARED',
    SYSTEM_BACKUP: 'SYSTEM_BACKUP',
    SYSTEM_RESTORE: 'SYSTEM_RESTORE',
    CONFIG_CHANGED: 'CONFIG_CHANGED',

    // Security Events
    SUSPICIOUS_ACTIVITY: 'SUSPICIOUS_ACTIVITY',
    RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
    UNAUTHORIZED_ACCESS: 'UNAUTHORIZED_ACCESS',
    DATA_EXPORT: 'DATA_EXPORT',
    DATA_IMPORT: 'DATA_IMPORT'
  };

  // Resource types
  resources = {
    USER: 'USER',
    FILE: 'FILE',
    NOTIFICATION: 'NOTIFICATION',
    SYSTEM: 'SYSTEM',
    AUTH: 'AUTH',
    ADMIN: 'ADMIN'
  };

  // Convenience methods for common audit actions
  async logLogin(userId, req, success = true) {
    return this.logAction(
      userId,
      success ? this.actions.LOGIN : this.actions.LOGIN_FAILED,
      this.resources.AUTH,
      null,
      { success, timestamp: new Date().toISOString() },
      req
    );
  }

  async logUserAction(userId, action, targetUserId, details, req) {
    return this.logAction(
      userId,
      action,
      this.resources.USER,
      targetUserId,
      details,
      req
    );
  }

  async logFileAction(userId, action, fileId, details, req) {
    return this.logAction(
      userId,
      action,
      this.resources.FILE,
      fileId,
      details,
      req
    );
  }

  async logSystemAction(userId, action, details, req) {
    return this.logAction(
      userId,
      action,
      this.resources.SYSTEM,
      null,
      details,
      req
    );
  }

  async logSecurityEvent(userId, action, details, req) {
    return this.logAction(
      userId,
      action,
      this.resources.AUTH,
      null,
      { ...details, severity: 'HIGH' },
      req
    );
  }

  // Generate audit report
  async generateReport(startDate, endDate, format = 'json') {
    try {
      const logs = await this.getAuditLogs({
        startDate,
        endDate,
        limit: 10000
      });

      const stats = await this.getAuditStats();

      const report = {
        period: { startDate, endDate },
        summary: {
          totalEvents: logs.length,
          uniqueUsers: [...new Set(logs.map(log => log.userId))].length,
          topActions: stats.slice(0, 10)
        },
        events: logs
      };

      if (format === 'csv') {
        // Convert to CSV format
        const csvHeader = 'Date,User,Action,Resource,IP Address,Details\n';
        const csvRows = logs.map(log => 
          `${log.createdAt},${log.userEmail || 'System'},${log.action},${log.resource},${log.ipAddress || 'N/A'},"${JSON.stringify(log.details || {})}"`
        ).join('\n');
        
        return csvHeader + csvRows;
      }

      return report;

    } catch (error) {
      logger.error('Failed to generate audit report', { error: error.message });
      throw error;
    }
  }
}

module.exports = new AuditService();