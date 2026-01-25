// ============================================
// TASK SCHEDULER SERVICE
// ============================================
// Cron jobs for automated tasks

const cron = require('node-cron');
const { logger } = require('../middleware/logger');
const jobQueue = require('./jobQueue');
const { clearCache } = require('../middleware/cache');

class SchedulerService {
  constructor() {
    this.tasks = new Map();
  }

  // Initialize all scheduled tasks
  initialize() {
    logger.info('Initializing scheduled tasks...');

    // Clean completed jobs every hour
    this.scheduleTask('clean-jobs', '0 * * * *', async () => {
      logger.info('Running scheduled job cleanup');
      await jobQueue.cleanCompletedJobs();
    });

    // Clear cache every 6 hours
    this.scheduleTask('clear-cache', '0 */6 * * *', async () => {
      logger.info('Running scheduled cache cleanup');
      await clearCache('*');
    });

    // Database maintenance every day at 2 AM
    this.scheduleTask('db-maintenance', '0 2 * * *', async () => {
      logger.info('Running database maintenance');
      await this.performDatabaseMaintenance();
    });

    // Generate daily reports every day at 6 AM
    this.scheduleTask('daily-reports', '0 6 * * *', async () => {
      logger.info('Generating daily reports');
      await this.generateDailyReports();
    });

    // Clean old log files every week
    this.scheduleTask('clean-logs', '0 3 * * 0', async () => {
      logger.info('Cleaning old log files');
      await this.cleanOldLogs();
    });

    // User activity summary every Sunday at 8 AM
    this.scheduleTask('user-activity', '0 8 * * 0', async () => {
      logger.info('Generating user activity summary');
      await this.generateUserActivitySummary();
    });

    logger.info(`Scheduled ${this.tasks.size} tasks successfully`);
  }

  // Schedule a new task
  scheduleTask(name, cronExpression, taskFunction) {
    try {
      const task = cron.schedule(cronExpression, async () => {
        const startTime = Date.now();
        
        try {
          await taskFunction();
          const duration = Date.now() - startTime;
          logger.info('Scheduled task completed', { 
            task: name, 
            duration: `${duration}ms` 
          });
        } catch (error) {
          logger.error('Scheduled task failed', { 
            task: name, 
            error: error.message 
          });
        }
      }, {
        scheduled: false,
        timezone: process.env.TIMEZONE || 'UTC'
      });

      this.tasks.set(name, {
        task: task,
        cronExpression: cronExpression,
        lastRun: null,
        nextRun: null
      });

      // Start the task
      task.start();
      
      logger.info('Scheduled task registered', { 
        name: name, 
        cron: cronExpression 
      });

    } catch (error) {
      logger.error('Failed to schedule task', { 
        name: name, 
        error: error.message 
      });
    }
  }

  // Stop a scheduled task
  stopTask(name) {
    const taskInfo = this.tasks.get(name);
    if (taskInfo) {
      taskInfo.task.stop();
      this.tasks.delete(name);
      logger.info('Scheduled task stopped', { name: name });
      return true;
    }
    return false;
  }

  // Get all scheduled tasks info
  getTasksInfo() {
    const tasksInfo = [];
    
    for (const [name, info] of this.tasks.entries()) {
      tasksInfo.push({
        name: name,
        cronExpression: info.cronExpression,
        isRunning: info.task.running,
        lastRun: info.lastRun,
        nextRun: info.nextRun
      });
    }
    
    return tasksInfo;
  }

  // Database maintenance task
  async performDatabaseMaintenance() {
    const sqlite3 = require('sqlite3').verbose();
    const db = new sqlite3.Database(process.env.DB_PATH || './users.db');

    try {
      // Vacuum database to reclaim space
      await new Promise((resolve, reject) => {
        db.run('VACUUM', (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      // Analyze database for query optimization
      await new Promise((resolve, reject) => {
        db.run('ANALYZE', (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      // Clean up old file records for deleted files
      await new Promise((resolve, reject) => {
        const fs = require('fs');
        
        db.all('SELECT id, file_path FROM user_files', (err, rows) => {
          if (err) {
            reject(err);
            return;
          }

          const deletePromises = rows
            .filter(row => !fs.existsSync(row.file_path))
            .map(row => new Promise((resolve, reject) => {
              db.run('DELETE FROM user_files WHERE id = ?', [row.id], (err) => {
                if (err) reject(err);
                else resolve();
              });
            }));

          Promise.all(deletePromises)
            .then(() => resolve())
            .catch(reject);
        });
      });

      logger.info('Database maintenance completed successfully');
    } catch (error) {
      logger.error('Database maintenance failed', { error: error.message });
    } finally {
      db.close();
    }
  }

  // Generate daily reports
  async generateDailyReports() {
    const sqlite3 = require('sqlite3').verbose();
    const db = new sqlite3.Database(process.env.DB_PATH || './users.db');

    try {
      // Get daily statistics
      const stats = await new Promise((resolve, reject) => {
        db.get(`
          SELECT 
            COUNT(*) as total_users,
            COUNT(CASE WHEN created_at >= date('now', '-1 day') THEN 1 END) as new_users_today,
            COUNT(CASE WHEN last_login >= date('now', '-1 day') THEN 1 END) as active_users_today
          FROM users
        `, (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });

      const fileStats = await new Promise((resolve, reject) => {
        db.get(`
          SELECT 
            COUNT(*) as total_files,
            COUNT(CASE WHEN created_at >= date('now', '-1 day') THEN 1 END) as new_files_today,
            SUM(CASE WHEN created_at >= date('now', '-1 day') THEN file_size ELSE 0 END) as bytes_uploaded_today
          FROM user_files
        `, (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });

      // Log daily report
      logger.info('Daily Report Generated', {
        date: new Date().toISOString().split('T')[0],
        users: stats,
        files: fileStats
      });

      // Here you could send this report via email to admins
      // await emailService.sendDailyReport(stats, fileStats);

    } catch (error) {
      logger.error('Daily report generation failed', { error: error.message });
    } finally {
      db.close();
    }
  }

  // Clean old log files
  async cleanOldLogs() {
    const fs = require('fs');
    const path = require('path');
    
    try {
      const logsDir = path.join(__dirname, '../logs');
      
      if (!fs.existsSync(logsDir)) {
        return;
      }

      const files = fs.readdirSync(logsDir);
      const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      
      let cleanedCount = 0;
      
      for (const file of files) {
        const filePath = path.join(logsDir, file);
        const stats = fs.statSync(filePath);
        
        if (stats.mtime.getTime() < oneWeekAgo) {
          fs.unlinkSync(filePath);
          cleanedCount++;
        }
      }
      
      logger.info('Old log files cleaned', { count: cleanedCount });
    } catch (error) {
      logger.error('Log cleanup failed', { error: error.message });
    }
  }

  // Generate user activity summary
  async generateUserActivitySummary() {
    const sqlite3 = require('sqlite3').verbose();
    const db = new sqlite3.Database(process.env.DB_PATH || './users.db');

    try {
      const summary = await new Promise((resolve, reject) => {
        db.get(`
          SELECT 
            COUNT(*) as total_users,
            COUNT(CASE WHEN last_login >= date('now', '-7 days') THEN 1 END) as active_last_week,
            COUNT(CASE WHEN last_login >= date('now', '-30 days') THEN 1 END) as active_last_month,
            COUNT(CASE WHEN last_login IS NULL OR last_login < date('now', '-30 days') THEN 1 END) as inactive_users
          FROM users
        `, (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });

      logger.info('Weekly User Activity Summary', {
        week: new Date().toISOString().split('T')[0],
        summary: summary
      });

    } catch (error) {
      logger.error('User activity summary failed', { error: error.message });
    } finally {
      db.close();
    }
  }

  // Stop all scheduled tasks
  stopAll() {
    for (const [name, info] of this.tasks.entries()) {
      info.task.stop();
    }
    this.tasks.clear();
    logger.info('All scheduled tasks stopped');
  }
}

// Export singleton instance
module.exports = new SchedulerService();