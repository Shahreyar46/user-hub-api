// ============================================
// FILE CONTROLLER
// ============================================
// Handle file upload and management operations

const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const { logger } = require('../middleware/logger');
const { deleteFile } = require('../middleware/upload');

const DB_PATH = process.env.DB_PATH || './users.db';

class FileController {
  // Upload single file
  static async uploadFile(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded'
        });
      }

      const db = new sqlite3.Database(DB_PATH);
      
      // Save file info to database
      const fileData = {
        user_id: req.user.id,
        filename: req.file.filename,
        original_name: req.file.originalname,
        file_path: req.file.path,
        file_size: req.file.size,
        mime_type: req.file.mimetype
      };

      const sql = `
        INSERT INTO user_files (user_id, filename, original_name, file_path, file_size, mime_type)
        VALUES (?, ?, ?, ?, ?, ?)
      `;

      db.run(sql, Object.values(fileData), function(err) {
        db.close();
        
        if (err) {
          logger.error('Database error saving file info', { error: err.message });
          return res.status(500).json({
            success: false,
            error: 'Failed to save file information'
          });
        }

        logger.info('File uploaded successfully', {
          userId: req.user.id,
          filename: req.file.filename,
          size: req.file.size
        });

        res.json({
          success: true,
          message: 'File uploaded successfully',
          file: {
            id: this.lastID,
            filename: req.file.filename,
            originalName: req.file.originalname,
            size: req.file.size,
            mimeType: req.file.mimetype,
            uploadedAt: new Date().toISOString()
          }
        });
      });

    } catch (error) {
      logger.error('File upload error', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'File upload failed'
      });
    }
  }

  // Upload multiple files
  static async uploadMultipleFiles(req, res) {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No files uploaded'
        });
      }

      const db = new sqlite3.Database(DB_PATH);
      const uploadedFiles = [];

      // Process each file
      for (const file of req.files) {
        const fileData = {
          user_id: req.user.id,
          filename: file.filename,
          original_name: file.originalname,
          file_path: file.path,
          file_size: file.size,
          mime_type: file.mimetype
        };

        const sql = `
          INSERT INTO user_files (user_id, filename, original_name, file_path, file_size, mime_type)
          VALUES (?, ?, ?, ?, ?, ?)
        `;

        await new Promise((resolve, reject) => {
          db.run(sql, Object.values(fileData), function(err) {
            if (err) {
              reject(err);
            } else {
              uploadedFiles.push({
                id: this.lastID,
                filename: file.filename,
                originalName: file.originalname,
                size: file.size,
                mimeType: file.mimetype
              });
              resolve();
            }
          });
        });
      }

      db.close();

      logger.info('Multiple files uploaded successfully', {
        userId: req.user.id,
        count: req.files.length
      });

      res.json({
        success: true,
        message: `${req.files.length} files uploaded successfully`,
        files: uploadedFiles
      });

    } catch (error) {
      logger.error('Multiple file upload error', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'File upload failed'
      });
    }
  }

  // Get user's files
  static async getUserFiles(req, res) {
    try {
      const db = new sqlite3.Database(DB_PATH);
      const userId = req.user.id;

      const sql = `
        SELECT id, filename, original_name, file_size, mime_type, created_at
        FROM user_files 
        WHERE user_id = ?
        ORDER BY created_at DESC
      `;

      db.all(sql, [userId], (err, rows) => {
        db.close();
        
        if (err) {
          logger.error('Database error fetching user files', { error: err.message });
          return res.status(500).json({
            success: false,
            error: 'Failed to fetch files'
          });
        }

        const files = rows.map(row => ({
          id: row.id,
          filename: row.filename,
          originalName: row.original_name,
          size: row.file_size,
          mimeType: row.mime_type,
          uploadedAt: row.created_at
        }));

        res.json({
          success: true,
          files: files,
          count: files.length
        });
      });

    } catch (error) {
      logger.error('Get user files error', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'Failed to fetch files'
      });
    }
  }

  // Download file
  static async downloadFile(req, res) {
    try {
      const fileId = req.params.id;
      const userId = req.user.id;
      const db = new sqlite3.Database(DB_PATH);

      const sql = `
        SELECT * FROM user_files 
        WHERE id = ? AND user_id = ?
      `;

      db.get(sql, [fileId, userId], (err, row) => {
        db.close();
        
        if (err) {
          logger.error('Database error fetching file', { error: err.message });
          return res.status(500).json({
            success: false,
            error: 'Database error'
          });
        }

        if (!row) {
          return res.status(404).json({
            success: false,
            error: 'File not found'
          });
        }

        // Check if file exists on disk
        if (!fs.existsSync(row.file_path)) {
          return res.status(404).json({
            success: false,
            error: 'File not found on disk'
          });
        }

        // Set appropriate headers
        res.setHeader('Content-Disposition', `attachment; filename="${row.original_name}"`);
        res.setHeader('Content-Type', row.mime_type);
        res.setHeader('Content-Length', row.file_size);

        // Stream file to response
        const fileStream = fs.createReadStream(row.file_path);
        fileStream.pipe(res);

        logger.info('File downloaded', {
          userId: userId,
          fileId: fileId,
          filename: row.filename
        });
      });

    } catch (error) {
      logger.error('File download error', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'File download failed'
      });
    }
  }

  // Delete file
  static async deleteUserFile(req, res) {
    try {
      const fileId = req.params.id;
      const userId = req.user.id;
      const db = new sqlite3.Database(DB_PATH);

      // First get file info
      const selectSql = `
        SELECT * FROM user_files 
        WHERE id = ? AND user_id = ?
      `;

      db.get(selectSql, [fileId, userId], (err, row) => {
        if (err) {
          db.close();
          logger.error('Database error fetching file for deletion', { error: err.message });
          return res.status(500).json({
            success: false,
            error: 'Database error'
          });
        }

        if (!row) {
          db.close();
          return res.status(404).json({
            success: false,
            error: 'File not found'
          });
        }

        // Delete from database
        const deleteSql = 'DELETE FROM user_files WHERE id = ?';
        
        db.run(deleteSql, [fileId], (err) => {
          db.close();
          
          if (err) {
            logger.error('Database error deleting file record', { error: err.message });
            return res.status(500).json({
              success: false,
              error: 'Failed to delete file record'
            });
          }

          // Delete physical file
          deleteFile(row.file_path);

          logger.info('File deleted successfully', {
            userId: userId,
            fileId: fileId,
            filename: row.filename
          });

          res.json({
            success: true,
            message: 'File deleted successfully'
          });
        });
      });

    } catch (error) {
      logger.error('File deletion error', { error: error.message });
      res.status(500).json({
        success: false,
        error: 'File deletion failed'
      });
    }
  }
}

module.exports = FileController;