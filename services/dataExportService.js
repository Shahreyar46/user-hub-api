// ============================================
// DATA EXPORT/IMPORT SERVICE
// ============================================
// Export and import data in various formats (CSV, JSON, Excel)

const sqlite3 = require('sqlite3').verbose();
const XLSX = require('xlsx');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const { logger } = require('../middleware/logger');
const auditService = require('./auditService');

const DB_PATH = process.env.DB_PATH || './users.db';

class DataExportService {
  constructor() {
    this.exportDir = path.join(__dirname, '../exports');
    this.importDir = path.join(__dirname, '../imports');
    
    // Ensure directories exist
    if (!fs.existsSync(this.exportDir)) {
      fs.mkdirSync(this.exportDir, { recursive: true });
    }
    if (!fs.existsSync(this.importDir)) {
      fs.mkdirSync(this.importDir, { recursive: true });
    }
  }

  // Export users data
  async exportUsers(format = 'json', options = {}) {
    try {
      const {
        includeInactive = false,
        includePasswords = false,
        dateRange = null
      } = options;

      const db = new sqlite3.Database(DB_PATH);
      
      let query = 'SELECT * FROM users';
      const params = [];

      if (!includeInactive) {
        query += ' WHERE is_active = 1';
      }

      if (dateRange) {
        const whereClause = includeInactive ? ' WHERE' : ' AND';
        query += `${whereClause} created_at BETWEEN ? AND ?`;
        params.push(dateRange.start, dateRange.end);
      }

      query += ' ORDER BY created_at DESC';

      const users = await new Promise((resolve, reject) => {
        db.all(query, params, (err, rows) => {
          db.close();
          if (err) reject(err);
          else resolve(rows.map(row => {
            const user = {
              id: row.id,
              name: row.name,
              email: row.email,
              role: row.role,
              phone: row.phone,
              bio: row.bio,
              avatar: row.avatar,
              isActive: Boolean(row.is_active),
              lastLogin: row.last_login,
              createdAt: row.created_at,
              updatedAt: row.updated_at
            };

            // Include password hash only if explicitly requested (for backup purposes)
            if (includePasswords) {
              user.passwordHash = row.password;
            }

            return user;
          }));
        });
      });

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `users_export_${timestamp}`;

      let filePath;
      let data;

      switch (format.toLowerCase()) {
        case 'json':
          filePath = path.join(this.exportDir, `${filename}.json`);
          data = JSON.stringify(users, null, 2);
          fs.writeFileSync(filePath, data);
          break;

        case 'csv':
          filePath = path.join(this.exportDir, `${filename}.csv`);
          const csvWriter = createCsvWriter({
            path: filePath,
            header: [
              { id: 'id', title: 'ID' },
              { id: 'name', title: 'Name' },
              { id: 'email', title: 'Email' },
              { id: 'role', title: 'Role' },
              { id: 'phone', title: 'Phone' },
              { id: 'bio', title: 'Bio' },
              { id: 'isActive', title: 'Active' },
              { id: 'lastLogin', title: 'Last Login' },
              { id: 'createdAt', title: 'Created At' },
              { id: 'updatedAt', title: 'Updated At' }
            ]
          });
          await csvWriter.writeRecords(users);
          break;

        case 'excel':
          filePath = path.join(this.exportDir, `${filename}.xlsx`);
          const worksheet = XLSX.utils.json_to_sheet(users);
          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, 'Users');
          XLSX.writeFile(workbook, filePath);
          break;

        default:
          throw new Error(`Unsupported export format: ${format}`);
      }

      logger.info('Users data exported', {
        format,
        count: users.length,
        filePath
      });

      return {
        success: true,
        filename: path.basename(filePath),
        filePath,
        recordCount: users.length,
        format
      };

    } catch (error) {
      logger.error('Failed to export users data', { error: error.message });
      throw error;
    }
  }

  // Export user files metadata
  async exportUserFiles(format = 'json', options = {}) {
    try {
      const { userId = null, dateRange = null } = options;

      const db = new sqlite3.Database(DB_PATH);
      
      let query = `
        SELECT uf.*, u.name as user_name, u.email as user_email 
        FROM user_files uf 
        JOIN users u ON uf.user_id = u.id
      `;
      const params = [];

      if (userId) {
        query += ' WHERE uf.user_id = ?';
        params.push(userId);
      }

      if (dateRange) {
        const whereClause = userId ? ' AND' : ' WHERE';
        query += `${whereClause} uf.created_at BETWEEN ? AND ?`;
        params.push(dateRange.start, dateRange.end);
      }

      query += ' ORDER BY uf.created_at DESC';

      const files = await new Promise((resolve, reject) => {
        db.all(query, params, (err, rows) => {
          db.close();
          if (err) reject(err);
          else resolve(rows.map(row => ({
            id: row.id,
            userId: row.user_id,
            userName: row.user_name,
            userEmail: row.user_email,
            filename: row.filename,
            originalName: row.original_name,
            filePath: row.file_path,
            fileSize: row.file_size,
            mimeType: row.mime_type,
            createdAt: row.created_at
          })));
        });
      });

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `files_export_${timestamp}`;

      let filePath;

      switch (format.toLowerCase()) {
        case 'json':
          filePath = path.join(this.exportDir, `${filename}.json`);
          fs.writeFileSync(filePath, JSON.stringify(files, null, 2));
          break;

        case 'csv':
          filePath = path.join(this.exportDir, `${filename}.csv`);
          const csvWriter = createCsvWriter({
            path: filePath,
            header: [
              { id: 'id', title: 'ID' },
              { id: 'userId', title: 'User ID' },
              { id: 'userName', title: 'User Name' },
              { id: 'userEmail', title: 'User Email' },
              { id: 'filename', title: 'Filename' },
              { id: 'originalName', title: 'Original Name' },
              { id: 'fileSize', title: 'File Size' },
              { id: 'mimeType', title: 'MIME Type' },
              { id: 'createdAt', title: 'Created At' }
            ]
          });
          await csvWriter.writeRecords(files);
          break;

        case 'excel':
          filePath = path.join(this.exportDir, `${filename}.xlsx`);
          const worksheet = XLSX.utils.json_to_sheet(files);
          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, 'Files');
          XLSX.writeFile(workbook, filePath);
          break;

        default:
          throw new Error(`Unsupported export format: ${format}`);
      }

      logger.info('Files data exported', {
        format,
        count: files.length,
        filePath
      });

      return {
        success: true,
        filename: path.basename(filePath),
        filePath,
        recordCount: files.length,
        format
      };

    } catch (error) {
      logger.error('Failed to export files data', { error: error.message });
      throw error;
    }
  }

  // Export audit logs
  async exportAuditLogs(format = 'json', options = {}) {
    try {
      const logs = await auditService.getAuditLogs({
        ...options,
        limit: 10000
      });

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `audit_logs_export_${timestamp}`;

      let filePath;

      switch (format.toLowerCase()) {
        case 'json':
          filePath = path.join(this.exportDir, `${filename}.json`);
          fs.writeFileSync(filePath, JSON.stringify(logs, null, 2));
          break;

        case 'csv':
          filePath = path.join(this.exportDir, `${filename}.csv`);
          const csvWriter = createCsvWriter({
            path: filePath,
            header: [
              { id: 'id', title: 'ID' },
              { id: 'userId', title: 'User ID' },
              { id: 'userName', title: 'User Name' },
              { id: 'action', title: 'Action' },
              { id: 'resource', title: 'Resource' },
              { id: 'resourceId', title: 'Resource ID' },
              { id: 'ipAddress', title: 'IP Address' },
              { id: 'createdAt', title: 'Created At' }
            ]
          });
          await csvWriter.writeRecords(logs);
          break;

        case 'excel':
          filePath = path.join(this.exportDir, `${filename}.xlsx`);
          const worksheet = XLSX.utils.json_to_sheet(logs);
          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, 'Audit Logs');
          XLSX.writeFile(workbook, filePath);
          break;

        default:
          throw new Error(`Unsupported export format: ${format}`);
      }

      logger.info('Audit logs exported', {
        format,
        count: logs.length,
        filePath
      });

      return {
        success: true,
        filename: path.basename(filePath),
        filePath,
        recordCount: logs.length,
        format
      };

    } catch (error) {
      logger.error('Failed to export audit logs', { error: error.message });
      throw error;
    }
  }

  // Import users from CSV
  async importUsersFromCSV(filePath, options = {}) {
    try {
      const { 
        skipDuplicates = true, 
        updateExisting = false,
        validateEmails = true 
      } = options;

      const users = [];
      const errors = [];
      let processed = 0;
      let imported = 0;
      let skipped = 0;

      return new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
          .pipe(csv())
          .on('data', (row) => {
            users.push(row);
          })
          .on('end', async () => {
            try {
              const db = new sqlite3.Database(DB_PATH);

              for (const userData of users) {
                processed++;

                try {
                  // Validate required fields
                  if (!userData.name || !userData.email) {
                    errors.push({
                      row: processed,
                      error: 'Missing required fields (name, email)'
                    });
                    skipped++;
                    continue;
                  }

                  // Validate email format
                  if (validateEmails && !/\S+@\S+\.\S+/.test(userData.email)) {
                    errors.push({
                      row: processed,
                      error: 'Invalid email format'
                    });
                    skipped++;
                    continue;
                  }

                  // Check if user exists
                  const existingUser = await new Promise((resolve, reject) => {
                    db.get(
                      'SELECT id FROM users WHERE email = ?',
                      [userData.email],
                      (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                      }
                    );
                  });

                  if (existingUser) {
                    if (skipDuplicates && !updateExisting) {
                      skipped++;
                      continue;
                    }

                    if (updateExisting) {
                      // Update existing user
                      await new Promise((resolve, reject) => {
                        db.run(
                          'UPDATE users SET name = ?, phone = ?, bio = ?, updated_at = CURRENT_TIMESTAMP WHERE email = ?',
                          [userData.name, userData.phone || null, userData.bio || null, userData.email],
                          (err) => {
                            if (err) reject(err);
                            else resolve();
                          }
                        );
                      });
                      imported++;
                    }
                  } else {
                    // Insert new user
                    const defaultPassword = userData.password || 'changeme123';
                    const bcrypt = require('bcryptjs');
                    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

                    await new Promise((resolve, reject) => {
                      db.run(
                        'INSERT INTO users (name, email, password, phone, bio, role) VALUES (?, ?, ?, ?, ?, ?)',
                        [
                          userData.name,
                          userData.email,
                          hashedPassword,
                          userData.phone || null,
                          userData.bio || null,
                          userData.role || 'user'
                        ],
                        (err) => {
                          if (err) reject(err);
                          else resolve();
                        }
                      );
                    });
                    imported++;
                  }

                } catch (error) {
                  errors.push({
                    row: processed,
                    error: error.message
                  });
                  skipped++;
                }
              }

              db.close();

              logger.info('Users import completed', {
                processed,
                imported,
                skipped,
                errors: errors.length
              });

              resolve({
                success: true,
                processed,
                imported,
                skipped,
                errors
              });

            } catch (error) {
              reject(error);
            }
          })
          .on('error', reject);
      });

    } catch (error) {
      logger.error('Failed to import users from CSV', { error: error.message });
      throw error;
    }
  }

  // Get list of export files
  async getExportFiles() {
    try {
      const files = fs.readdirSync(this.exportDir);
      
      const exportFiles = files.map(filename => {
        const filePath = path.join(this.exportDir, filename);
        const stats = fs.statSync(filePath);
        
        return {
          filename,
          filePath,
          size: stats.size,
          createdAt: stats.birthtime,
          modifiedAt: stats.mtime
        };
      }).sort((a, b) => b.createdAt - a.createdAt);

      return exportFiles;

    } catch (error) {
      logger.error('Failed to get export files', { error: error.message });
      throw error;
    }
  }

  // Delete export file
  async deleteExportFile(filename) {
    try {
      const filePath = path.join(this.exportDir, filename);
      
      if (!fs.existsSync(filePath)) {
        throw new Error('File not found');
      }

      fs.unlinkSync(filePath);
      
      logger.info('Export file deleted', { filename });
      return true;

    } catch (error) {
      logger.error('Failed to delete export file', { filename, error: error.message });
      throw error;
    }
  }

  // Clean old export files
  async cleanOldExports(daysOld = 7) {
    try {
      const files = await this.getExportFiles();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      let deletedCount = 0;

      for (const file of files) {
        if (file.createdAt < cutoffDate) {
          await this.deleteExportFile(file.filename);
          deletedCount++;
        }
      }

      logger.info('Old export files cleaned', { daysOld, deletedCount });
      return deletedCount;

    } catch (error) {
      logger.error('Failed to clean old exports', { error: error.message });
      throw error;
    }
  }
}

module.exports = new DataExportService();