// ============================================
// DATABASE VIEWER SCRIPT
// ============================================
// View all data in your SQLite database

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.DB_PATH || './users.db';

class DatabaseViewer {
  constructor() {
    this.db = new sqlite3.Database(DB_PATH);
  }

  // Get all tables in the database
  async getTables() {
    return new Promise((resolve, reject) => {
      this.db.all(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(row => row.name));
        }
      );
    });
  }

  // Get table schema
  async getTableSchema(tableName) {
    return new Promise((resolve, reject) => {
      this.db.all(`PRAGMA table_info(${tableName})`, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  // Get all data from a table
  async getTableData(tableName, limit = 100) {
    return new Promise((resolve, reject) => {
      this.db.all(`SELECT * FROM ${tableName} LIMIT ${limit}`, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  // Get table row count
  async getTableCount(tableName) {
    return new Promise((resolve, reject) => {
      this.db.get(`SELECT COUNT(*) as count FROM ${tableName}`, (err, row) => {
        if (err) reject(err);
        else resolve(row.count);
      });
    });
  }

  // Display table data in a formatted way
  displayTable(tableName, data, schema) {
    console.log(`\n${'='.repeat(80)}`);
    console.log(`📋 TABLE: ${tableName.toUpperCase()}`);
    console.log(`${'='.repeat(80)}`);

    if (data.length === 0) {
      console.log('❌ No data found in this table');
      return;
    }

    // Display schema
    console.log('\n📊 SCHEMA:');
    schema.forEach(col => {
      const pk = col.pk ? ' (PRIMARY KEY)' : '';
      const notNull = col.notnull ? ' NOT NULL' : '';
      const defaultVal = col.dflt_value ? ` DEFAULT ${col.dflt_value}` : '';
      console.log(`  • ${col.name}: ${col.type}${pk}${notNull}${defaultVal}`);
    });

    console.log(`\n📈 DATA (${data.length} rows):`);
    console.log('-'.repeat(80));

    // Display data
    data.forEach((row, index) => {
      console.log(`\n🔸 Row ${index + 1}:`);
      Object.entries(row).forEach(([key, value]) => {
        let displayValue = value;
        
        // Format different data types
        if (value === null) {
          displayValue = '(null)';
        } else if (typeof value === 'boolean') {
          displayValue = value ? '✅ true' : '❌ false';
        } else if (key.includes('password')) {
          displayValue = '🔒 [HIDDEN]';
        } else if (key.includes('created_at') || key.includes('updated_at') || key.includes('last_login')) {
          displayValue = value ? new Date(value).toLocaleString() : '(null)';
        }
        
        console.log(`  ${key}: ${displayValue}`);
      });
    });
  }

  // Main function to display all database content
  async viewAll() {
    try {
      console.log('🗄️  DATABASE VIEWER');
      console.log(`📁 Database: ${DB_PATH}`);
      
      const tables = await this.getTables();
      console.log(`📊 Found ${tables.length} tables: ${tables.join(', ')}`);

      for (const tableName of tables) {
        const schema = await this.getTableSchema(tableName);
        const count = await this.getTableCount(tableName);
        const data = await this.getTableData(tableName, 50); // Limit to 50 rows

        console.log(`\n📋 ${tableName}: ${count} total rows`);
        this.displayTable(tableName, data, schema);
      }

    } catch (error) {
      console.error('❌ Error viewing database:', error.message);
    } finally {
      this.db.close();
    }
  }

  // View specific table
  async viewTable(tableName) {
    try {
      console.log('🗄️  DATABASE VIEWER');
      console.log(`📁 Database: ${DB_PATH}`);
      console.log(`📋 Table: ${tableName}`);

      const schema = await this.getTableSchema(tableName);
      const count = await this.getTableCount(tableName);
      const data = await this.getTableData(tableName, 100);

      console.log(`📊 Total rows: ${count}`);
      this.displayTable(tableName, data, schema);

    } catch (error) {
      console.error('❌ Error viewing table:', error.message);
    } finally {
      this.db.close();
    }
  }

  // Search in table
  async searchTable(tableName, column, searchTerm) {
    try {
      console.log('🔍 DATABASE SEARCH');
      console.log(`📁 Database: ${DB_PATH}`);
      console.log(`📋 Table: ${tableName}`);
      console.log(`🔎 Searching: ${column} LIKE '%${searchTerm}%'`);

      const data = await new Promise((resolve, reject) => {
        this.db.all(
          `SELECT * FROM ${tableName} WHERE ${column} LIKE ?`,
          [`%${searchTerm}%`],
          (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
          }
        );
      });

      const schema = await this.getTableSchema(tableName);
      this.displayTable(tableName, data, schema);

    } catch (error) {
      console.error('❌ Error searching table:', error.message);
    } finally {
      this.db.close();
    }
  }
}

// CLI interface
if (require.main === module) {
  const viewer = new DatabaseViewer();
  const command = process.argv[2];
  const tableName = process.argv[3];
  const column = process.argv[4];
  const searchTerm = process.argv[5];

  switch (command) {
    case 'all':
      viewer.viewAll();
      break;
    case 'table':
      if (!tableName) {
        console.log('❌ Please specify table name: node viewDatabase.js table users');
        process.exit(1);
      }
      viewer.viewTable(tableName);
      break;
    case 'search':
      if (!tableName || !column || !searchTerm) {
        console.log('❌ Usage: node viewDatabase.js search users email john');
        process.exit(1);
      }
      viewer.searchTable(tableName, column, searchTerm);
      break;
    default:
      console.log('🗄️  DATABASE VIEWER COMMANDS:');
      console.log('');
      console.log('📊 View all tables and data:');
      console.log('   node scripts/viewDatabase.js all');
      console.log('');
      console.log('📋 View specific table:');
      console.log('   node scripts/viewDatabase.js table users');
      console.log('   node scripts/viewDatabase.js table user_files');
      console.log('');
      console.log('🔍 Search in table:');
      console.log('   node scripts/viewDatabase.js search users email john');
      console.log('   node scripts/viewDatabase.js search users name admin');
      console.log('');
      console.log('📋 Available tables:');
      console.log('   • users - User accounts');
      console.log('   • user_files - Uploaded files');
      console.log('   • notifications - User notifications');
      console.log('   • audit_logs - System audit logs');
      console.log('   • migrations - Database migrations');
      break;
  }
}

module.exports = DatabaseViewer;