// ============================================
// DATABASE VIEWER ROUTES
// ============================================
// Web-based database viewer for development

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const { authenticateToken, requireAdmin } = require('../middleware/jwtAuth');
const { logger } = require('../middleware/logger');

const router = express.Router();
const DB_PATH = process.env.DB_PATH || './users.db';

// Apply authentication to all database routes
router.use(authenticateToken);
router.use(requireAdmin); // Only admins can view database

/**
 * @swagger
 * /api/database/tables:
 *   get:
 *     summary: Get all database tables
 *     tags: [Database]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of database tables
 */
router.get('/tables', async (req, res) => {
  try {
    const db = new sqlite3.Database(DB_PATH);
    
    const tables = await new Promise((resolve, reject) => {
      db.all(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
        (err, rows) => {
          db.close();
          if (err) reject(err);
          else resolve(rows.map(row => row.name));
        }
      );
    });

    res.json({
      success: true,
      tables: tables
    });

  } catch (error) {
    logger.error('Failed to get database tables', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to get database tables'
    });
  }
});

/**
 * @swagger
 * /api/database/table/{tableName}:
 *   get:
 *     summary: Get table data and schema
 *     tags: [Database]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: tableName
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Table data and schema
 */
router.get('/table/:tableName', async (req, res) => {
  try {
    const { tableName } = req.params;
    const { limit = 100, offset = 0 } = req.query;
    
    const db = new sqlite3.Database(DB_PATH);

    // Get table schema
    const schema = await new Promise((resolve, reject) => {
      db.all(`PRAGMA table_info(${tableName})`, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    // Get table count
    const count = await new Promise((resolve, reject) => {
      db.get(`SELECT COUNT(*) as count FROM ${tableName}`, (err, row) => {
        if (err) reject(err);
        else resolve(row.count);
      });
    });

    // Get table data
    const data = await new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM ${tableName} LIMIT ? OFFSET ?`,
        [parseInt(limit), parseInt(offset)],
        (err, rows) => {
          db.close();
          if (err) reject(err);
          else {
            // Hide password fields
            const sanitizedRows = rows.map(row => {
              const sanitized = { ...row };
              if (sanitized.password) {
                sanitized.password = '[HIDDEN]';
              }
              if (sanitized.two_factor_secret) {
                sanitized.two_factor_secret = '[HIDDEN]';
              }
              return sanitized;
            });
            resolve(sanitizedRows);
          }
        }
      );
    });

    res.json({
      success: true,
      tableName,
      schema,
      data,
      totalCount: count,
      currentPage: Math.floor(offset / limit) + 1,
      limit: parseInt(limit),
      hasMore: offset + limit < count
    });

  } catch (error) {
    logger.error('Failed to get table data', { 
      tableName: req.params.tableName, 
      error: error.message 
    });
    res.status(500).json({
      success: false,
      error: 'Failed to get table data'
    });
  }
});

/**
 * @swagger
 * /api/database/search:
 *   post:
 *     summary: Search in database table
 *     tags: [Database]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               tableName:
 *                 type: string
 *               column:
 *                 type: string
 *               searchTerm:
 *                 type: string
 *     responses:
 *       200:
 *         description: Search results
 */
router.post('/search', async (req, res) => {
  try {
    const { tableName, column, searchTerm } = req.body;
    
    if (!tableName || !column || !searchTerm) {
      return res.status(400).json({
        success: false,
        error: 'tableName, column, and searchTerm are required'
      });
    }

    const db = new sqlite3.Database(DB_PATH);

    const data = await new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM ${tableName} WHERE ${column} LIKE ? LIMIT 50`,
        [`%${searchTerm}%`],
        (err, rows) => {
          db.close();
          if (err) reject(err);
          else {
            // Hide password fields
            const sanitizedRows = rows.map(row => {
              const sanitized = { ...row };
              if (sanitized.password) {
                sanitized.password = '[HIDDEN]';
              }
              if (sanitized.two_factor_secret) {
                sanitized.two_factor_secret = '[HIDDEN]';
              }
              return sanitized;
            });
            resolve(sanitizedRows);
          }
        }
      );
    });

    res.json({
      success: true,
      tableName,
      column,
      searchTerm,
      results: data,
      count: data.length
    });

  } catch (error) {
    logger.error('Database search failed', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Database search failed'
    });
  }
});

/**
 * @swagger
 * /api/database/stats:
 *   get:
 *     summary: Get database statistics
 *     tags: [Database]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Database statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const db = new sqlite3.Database(DB_PATH);

    // Get all tables
    const tables = await new Promise((resolve, reject) => {
      db.all(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(row => row.name));
        }
      );
    });

    // Get count for each table
    const tableStats = {};
    for (const tableName of tables) {
      const count = await new Promise((resolve, reject) => {
        db.get(`SELECT COUNT(*) as count FROM ${tableName}`, (err, row) => {
          if (err) reject(err);
          else resolve(row.count);
        });
      });
      tableStats[tableName] = count;
    }

    // Get database file size
    const fs = require('fs');
    const stats = fs.statSync(DB_PATH);
    const fileSizeInBytes = stats.size;
    const fileSizeInMB = (fileSizeInBytes / (1024 * 1024)).toFixed(2);

    db.close();

    res.json({
      success: true,
      database: {
        path: DB_PATH,
        size: `${fileSizeInMB} MB`,
        sizeBytes: fileSizeInBytes,
        tables: tables.length,
        lastModified: stats.mtime
      },
      tableStats
    });

  } catch (error) {
    logger.error('Failed to get database stats', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to get database stats'
    });
  }
});

module.exports = router;