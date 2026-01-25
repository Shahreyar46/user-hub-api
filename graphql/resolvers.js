// ============================================
// GRAPHQL RESOLVERS
// ============================================
// GraphQL query and mutation resolvers

const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { logger } = require('../middleware/logger');
const { AuthenticationError, ForbiddenError, UserInputError } = require('apollo-server-express');

const DB_PATH = process.env.DB_PATH || './users.db';

const resolvers = {
  Query: {
    // Get current user
    me: async (parent, args, context) => {
      if (!context.user) {
        throw new AuthenticationError('Not authenticated');
      }
      
      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        db.get(
          'SELECT * FROM users WHERE id = ?',
          [context.user.id],
          (err, row) => {
            db.close();
            if (err) reject(err);
            else resolve(row ? {
              ...row,
              isActive: Boolean(row.is_active),
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              lastLogin: row.last_login
            } : null);
          }
        );
      });
    },

    // Get all users with pagination and search
    users: async (parent, { page, limit, search }, context) => {
      if (!context.user || context.user.role !== 'admin') {
        throw new ForbiddenError('Admin access required');
      }

      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        const offset = (page - 1) * limit;
        
        let query = 'SELECT * FROM users';
        let countQuery = 'SELECT COUNT(*) as total FROM users';
        let params = [];
        
        if (search) {
          query += ' WHERE name LIKE ? OR email LIKE ?';
          countQuery += ' WHERE name LIKE ? OR email LIKE ?';
          params = [`%${search}%`, `%${search}%`];
        }
        
        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        // Get total count
        db.get(countQuery, search ? [`%${search}%`, `%${search}%`] : [], (err, countRow) => {
          if (err) {
            db.close();
            reject(err);
            return;
          }

          // Get users
          db.all(query, params, (err, rows) => {
            db.close();
            if (err) reject(err);
            else resolve({
              users: rows.map(row => ({
                ...row,
                isActive: Boolean(row.is_active),
                createdAt: row.created_at,
                updatedAt: row.updated_at,
                lastLogin: row.last_login
              })),
              total: countRow.total,
              page,
              limit
            });
          });
        });
      });
    },

    // Get user by ID
    user: async (parent, { id }, context) => {
      if (!context.user) {
        throw new AuthenticationError('Not authenticated');
      }

      // Users can only see their own profile unless they're admin
      if (context.user.id !== parseInt(id) && context.user.role !== 'admin') {
        throw new ForbiddenError('Access denied');
      }

      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        db.get(
          'SELECT * FROM users WHERE id = ?',
          [id],
          (err, row) => {
            db.close();
            if (err) reject(err);
            else resolve(row ? {
              ...row,
              isActive: Boolean(row.is_active),
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              lastLogin: row.last_login
            } : null);
          }
        );
      });
    },

    // Get user's files
    myFiles: async (parent, args, context) => {
      if (!context.user) {
        throw new AuthenticationError('Not authenticated');
      }

      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        db.all(
          'SELECT * FROM user_files WHERE user_id = ? ORDER BY created_at DESC',
          [context.user.id],
          (err, rows) => {
            db.close();
            if (err) reject(err);
            else resolve(rows.map(row => ({
              ...row,
              filePath: row.file_path,
              fileSize: row.file_size,
              mimeType: row.mime_type,
              originalName: row.original_name,
              createdAt: row.created_at
            })));
          }
        );
      });
    },

    // Get user's notifications
    myNotifications: async (parent, { unreadOnly }, context) => {
      if (!context.user) {
        throw new AuthenticationError('Not authenticated');
      }

      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        let query = 'SELECT * FROM notifications WHERE user_id = ?';
        const params = [context.user.id];
        
        if (unreadOnly) {
          query += ' AND is_read = 0';
        }
        
        query += ' ORDER BY created_at DESC';

        db.all(query, params, (err, rows) => {
          db.close();
          if (err) reject(err);
          else resolve(rows.map(row => ({
            ...row,
            userId: row.user_id,
            isRead: Boolean(row.is_read),
            createdAt: row.created_at
          })));
        });
      });
    },

    // Search users
    searchUsers: async (parent, { query, limit }, context) => {
      if (!context.user) {
        throw new AuthenticationError('Not authenticated');
      }

      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        db.all(
          'SELECT id, name, email, role FROM users WHERE name LIKE ? OR email LIKE ? LIMIT ?',
          [`%${query}%`, `%${query}%`, limit],
          (err, rows) => {
            db.close();
            if (err) reject(err);
            else resolve(rows.map(row => ({
              ...row,
              isActive: Boolean(row.is_active),
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              lastLogin: row.last_login
            })));
          }
        );
      });
    }
  },

  Mutation: {
    // Register new user
    register: async (parent, { input }) => {
      const { name, email, password, phone, bio } = input;

      // Validate input
      if (!name || !email || !password) {
        throw new UserInputError('Name, email, and password are required');
      }

      if (password.length < 6) {
        throw new UserInputError('Password must be at least 6 characters');
      }

      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        
        // Check if user exists
        db.get('SELECT id FROM users WHERE email = ?', [email], async (err, row) => {
          if (err) {
            db.close();
            reject(err);
            return;
          }

          if (row) {
            db.close();
            reject(new UserInputError('User already exists'));
            return;
          }

          // Hash password
          const hashedPassword = await bcrypt.hash(password, 10);

          // Insert user
          db.run(
            'INSERT INTO users (name, email, password, phone, bio) VALUES (?, ?, ?, ?, ?)',
            [name, email, hashedPassword, phone || null, bio || null],
            function(err) {
              if (err) {
                db.close();
                reject(err);
                return;
              }

              const userId = this.lastID;

              // Get created user
              db.get('SELECT * FROM users WHERE id = ?', [userId], (err, user) => {
                db.close();
                
                if (err) {
                  reject(err);
                  return;
                }

                // Generate JWT token
                const token = jwt.sign(
                  { id: user.id, email: user.email, role: user.role },
                  process.env.JWT_SECRET,
                  { expiresIn: process.env.JWT_EXPIRE || '7d' }
                );

                logger.info('User registered via GraphQL', { userId: user.id, email: user.email });

                resolve({
                  success: true,
                  message: 'User registered successfully',
                  token,
                  user: {
                    ...user,
                    isActive: Boolean(user.is_active),
                    createdAt: user.created_at,
                    updatedAt: user.updated_at,
                    lastLogin: user.last_login
                  }
                });
              });
            }
          );
        });
      });
    },

    // Login user
    login: async (parent, { email, password }) => {
      if (!email || !password) {
        throw new UserInputError('Email and password are required');
      }

      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        
        db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
          if (err) {
            db.close();
            reject(err);
            return;
          }

          if (!user) {
            db.close();
            reject(new AuthenticationError('Invalid credentials'));
            return;
          }

          // Check password
          const isValidPassword = await bcrypt.compare(password, user.password);
          if (!isValidPassword) {
            db.close();
            reject(new AuthenticationError('Invalid credentials'));
            return;
          }

          // Update last login
          db.run(
            'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
            [user.id],
            (err) => {
              db.close();
              
              if (err) {
                logger.error('Failed to update last login', { error: err.message });
              }

              // Generate JWT token
              const token = jwt.sign(
                { id: user.id, email: user.email, role: user.role },
                process.env.JWT_SECRET,
                { expiresIn: process.env.JWT_EXPIRE || '7d' }
              );

              logger.info('User logged in via GraphQL', { userId: user.id, email: user.email });

              resolve({
                success: true,
                message: 'Login successful',
                token,
                user: {
                  ...user,
                  isActive: Boolean(user.is_active),
                  createdAt: user.created_at,
                  updatedAt: user.updated_at,
                  lastLogin: user.last_login
                }
              });
            }
          );
        });
      });
    },

    // Update user profile
    updateProfile: async (parent, { input }, context) => {
      if (!context.user) {
        throw new AuthenticationError('Not authenticated');
      }

      const { name, phone, bio } = input;
      const updates = [];
      const params = [];

      if (name) {
        updates.push('name = ?');
        params.push(name);
      }
      if (phone !== undefined) {
        updates.push('phone = ?');
        params.push(phone);
      }
      if (bio !== undefined) {
        updates.push('bio = ?');
        params.push(bio);
      }

      if (updates.length === 0) {
        throw new UserInputError('No fields to update');
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(context.user.id);

      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        
        db.run(
          `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
          params,
          (err) => {
            db.close();
            
            if (err) {
              reject(err);
              return;
            }

            logger.info('User profile updated via GraphQL', { userId: context.user.id });

            resolve({
              success: true,
              message: 'Profile updated successfully'
            });
          }
        );
      });
    }
  },

  // Field resolvers for nested data
  User: {
    files: async (parent) => {
      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        db.all(
          'SELECT * FROM user_files WHERE user_id = ?',
          [parent.id],
          (err, rows) => {
            db.close();
            if (err) reject(err);
            else resolve(rows.map(row => ({
              ...row,
              filePath: row.file_path,
              fileSize: row.file_size,
              mimeType: row.mime_type,
              originalName: row.original_name,
              createdAt: row.created_at
            })));
          }
        );
      });
    },

    notifications: async (parent) => {
      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        db.all(
          'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC',
          [parent.id],
          (err, rows) => {
            db.close();
            if (err) reject(err);
            else resolve(rows.map(row => ({
              ...row,
              userId: row.user_id,
              isRead: Boolean(row.is_read),
              createdAt: row.created_at
            })));
          }
        );
      });
    }
  },

  UserFile: {
    user: async (parent) => {
      return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH);
        db.get(
          'SELECT * FROM users WHERE id = ?',
          [parent.user_id],
          (err, row) => {
            db.close();
            if (err) reject(err);
            else resolve(row ? {
              ...row,
              isActive: Boolean(row.is_active),
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              lastLogin: row.last_login
            } : null);
          }
        );
      });
    }
  }
};

module.exports = resolvers;