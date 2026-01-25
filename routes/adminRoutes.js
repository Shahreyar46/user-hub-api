// ============================================
// ADMIN ROUTES
// ============================================
// Advanced admin-only routes with system monitoring

const express = require('express');
const router = express.Router();
const { authenticateToken, requireAdmin } = require('../middleware/jwtAuth');
const { cache, clearCache } = require('../middleware/cache');
const jobQueue = require('../services/jobQueue');
const socketService = require('../services/socketService');
const { logger } = require('../middleware/logger');

// Apply authentication and admin check to all routes
router.use(authenticateToken);
router.use(requireAdmin);

/**
 * @swagger
 * /api/admin/stats:
 *   get:
 *     summary: Get system statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: System statistics
 */
router.get('/stats', cache(60), async (req, res) => {
  try {
    const sqlite3 = require('sqlite3').verbose();
    const db = new sqlite3.Database(process.env.DB_PATH || './users.db');

    // Get user statistics
    const userStats = await new Promise((resolve, reject) => {
      db.all(`
        SELECT 
          COUNT(*) as total_users,
          COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_users,
          COUNT(CASE WHEN role = 'user' THEN 1 END) as regular_users,
          COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_users,
          COUNT(CASE WHEN last_login > datetime('now', '-7 days') THEN 1 END) as recent_logins
        FROM users
      `, (err, rows) => {
        if (err) reject(err);
        else resolve(rows[0]);
      });
    });

    // Get file statistics
    const fileStats = await new Promise((resolve, reject) => {
      db.all(`
        SELECT 
          COUNT(*) as total_files,
          SUM(file_size) as total_size,
          AVG(file_size) as avg_size
        FROM user_files
      `, (err, rows) => {
        if (err) reject(err);
        else resolve(rows[0]);
      });
    });

    db.close();

    // Get queue statistics
    const queueStats = await jobQueue.getQueueStats();

    // Get WebSocket statistics
    const socketStats = {
      online_users: socketService.getOnlineUsersCount(),
      online_user_ids: socketService.getOnlineUserIds()
    };

    res.json({
      success: true,
      stats: {
        users: userStats,
        files: fileStats,
        queues: queueStats,
        websockets: socketStats,
        system: {
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          node_version: process.version,
          platform: process.platform
        }
      }
    });

  } catch (error) {
    logger.error('Admin stats error', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics'
    });
  }
});

/**
 * @swagger
 * /api/admin/users/online:
 *   get:
 *     summary: Get online users
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/users/online', (req, res) => {
  try {
    const onlineUsers = socketService.getOnlineUserIds();
    
    res.json({
      success: true,
      online_users: onlineUsers,
      count: onlineUsers.length
    });
  } catch (error) {
    logger.error('Get online users error', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to fetch online users'
    });
  }
});

/**
 * @swagger
 * /api/admin/broadcast:
 *   post:
 *     summary: Send system announcement to all users
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.post('/broadcast', (req, res) => {
  try {
    const { message, type = 'info' } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    socketService.broadcastSystemAnnouncement({
      type: type,
      message: message,
      from: 'System Administrator'
    });

    logger.info('System announcement sent', {
      adminId: req.user.id,
      message: message,
      type: type
    });

    res.json({
      success: true,
      message: 'Announcement sent to all users'
    });

  } catch (error) {
    logger.error('Broadcast error', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to send announcement'
    });
  }
});

/**
 * @swagger
 * /api/admin/cache/clear:
 *   post:
 *     summary: Clear application cache
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.post('/cache/clear', async (req, res) => {
  try {
    const { pattern = '*' } = req.body;
    
    await clearCache(pattern);
    
    logger.info('Cache cleared by admin', {
      adminId: req.user.id,
      pattern: pattern
    });

    res.json({
      success: true,
      message: `Cache cleared for pattern: ${pattern}`
    });

  } catch (error) {
    logger.error('Cache clear error', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to clear cache'
    });
  }
});

/**
 * @swagger
 * /api/admin/jobs/stats:
 *   get:
 *     summary: Get job queue statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/jobs/stats', async (req, res) => {
  try {
    const stats = await jobQueue.getQueueStats();
    
    res.json({
      success: true,
      queue_stats: stats
    });

  } catch (error) {
    logger.error('Job stats error', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to fetch job statistics'
    });
  }
});

/**
 * @swagger
 * /api/admin/jobs/clean:
 *   post:
 *     summary: Clean completed jobs from queues
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.post('/jobs/clean', async (req, res) => {
  try {
    await jobQueue.cleanCompletedJobs();
    
    logger.info('Jobs cleaned by admin', { adminId: req.user.id });

    res.json({
      success: true,
      message: 'Completed jobs cleaned successfully'
    });

  } catch (error) {
    logger.error('Job clean error', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to clean jobs'
    });
  }
});

/**
 * @swagger
 * /api/admin/logs:
 *   get:
 *     summary: Get recent application logs
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/logs', (req, res) => {
  try {
    const fs = require('fs');
    const path = require('path');
    
    const logFile = path.join(__dirname, '../logs/combined.log');
    const lines = parseInt(req.query.lines) || 100;
    
    if (!fs.existsSync(logFile)) {
      return res.json({
        success: true,
        logs: [],
        message: 'No log file found'
      });
    }

    // Read last N lines from log file
    const data = fs.readFileSync(logFile, 'utf8');
    const logLines = data.split('\n').filter(line => line.trim()).slice(-lines);
    
    const logs = logLines.map(line => {
      try {
        return JSON.parse(line);
      } catch {
        return { message: line, timestamp: new Date().toISOString() };
      }
    });

    res.json({
      success: true,
      logs: logs,
      count: logs.length
    });

  } catch (error) {
    logger.error('Get logs error', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to fetch logs'
    });
  }
});

module.exports = router;