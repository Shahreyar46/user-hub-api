// ============================================
// DATABASE MIGRATION SYSTEM
// ============================================
// Simple migration system for SQLite database

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './users.db';

// Migration files directory
const MIGRATIONS_DIR = path.join(__dirname, '../migrations');

// Ensure migrations directory exists
if (!fs.existsSync(MIGRATIONS_DIR)) {
  fs.mkdirSync(MIGRATIONS_DIR, { recursive: true });
}

class MigrationRunner {
  constructor() {
    this.db = new sqlite3.Database(DB_PATH);
  }

  // Initialize migrations table
  async initMigrationsTable() {
    return new Promise((resolve, reject) => {
      const sql = `
        CREATE TABLE IF NOT EXISTS migrations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          filename TEXT NOT NULL UNIQUE,
          executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `;
      
      this.db.run(sql, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  // Get executed migrations
  async getExecutedMigrations() {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT filename FROM migrations ORDER BY id',
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(row => row.filename));
        }
      );
    });
  }

  // Mark migration as executed
  async markMigrationExecuted(filename) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO migrations (filename) VALUES (?)',
        [filename],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  // Execute SQL from migration file
  async executeMigration(filename, sql) {
    return new Promise((resolve, reject) => {
      this.db.exec(sql, (err) => {
        if (err) {
          console.error(`Migration ${filename} failed:`, err.message);
          reject(err);
        } else {
          console.log(`✓ Migration ${filename} executed successfully`);
          resolve();
        }
      });
    });
  }

  // Run all pending migrations
  async runMigrations() {
    try {
      console.log('Starting database migrations...');
      
      // Initialize migrations table
      await this.initMigrationsTable();
      
      // Get executed migrations
      const executedMigrations = await this.getExecutedMigrations();
      
      // Get all migration files
      const migrationFiles = fs.readdirSync(MIGRATIONS_DIR)
        .filter(file => file.endsWith('.sql'))
        .sort();
      
      if (migrationFiles.length === 0) {
        console.log('No migration files found');
        return;
      }
      
      // Execute pending migrations
      let executedCount = 0;
      
      for (const filename of migrationFiles) {
        if (!executedMigrations.includes(filename)) {
          const filePath = path.join(MIGRATIONS_DIR, filename);
          const sql = fs.readFileSync(filePath, 'utf8');
          
          await this.executeMigration(filename, sql);
          await this.markMigrationExecuted(filename);
          executedCount++;
        }
      }
      
      if (executedCount === 0) {
        console.log('All migrations are up to date');
      } else {
        console.log(`✓ Executed ${executedCount} migration(s)`);
      }
      
    } catch (error) {
      console.error('Migration failed:', error.message);
      process.exit(1);
    } finally {
      this.db.close();
    }
  }

  // Create a new migration file
  static createMigration(name) {
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '');
    const filename = `${timestamp}_${name.replace(/\s+/g, '_').toLowerCase()}.sql`;
    const filePath = path.join(MIGRATIONS_DIR, filename);
    
    const template = `-- Migration: ${name}
-- Created: ${new Date().toISOString()}

-- Add your SQL statements here
-- Example:
-- ALTER TABLE users ADD COLUMN phone TEXT;
-- CREATE INDEX idx_users_phone ON users(phone);

`;
    
    fs.writeFileSync(filePath, template);
    console.log(`✓ Created migration file: ${filename}`);
    return filename;
  }
}

// CLI interface
if (require.main === module) {
  const command = process.argv[2];
  const name = process.argv[3];
  
  if (command === 'create' && name) {
    MigrationRunner.createMigration(name);
  } else if (command === 'run' || !command) {
    const runner = new MigrationRunner();
    runner.runMigrations();
  } else {
    console.log('Usage:');
    console.log('  node migrate.js run          - Run pending migrations');
    console.log('  node migrate.js create <name> - Create new migration file');
  }
}

module.exports = MigrationRunner;