// ============================================
// CREATE TEST ADMIN ACCOUNT
// ============================================
// Creates a test admin account with known credentials

const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || './users.db';

async function createTestAdmin() {
  try {
    const db = new sqlite3.Database(DB_PATH);
    
    const adminData = {
      name: 'Test Admin',
      email: 'testadmin@example.com',
      password: 'admin123456', // Plain text password
      role: 'admin'
    };

    console.log('🔐 Creating test admin account...');
    console.log(`📧 Email: ${adminData.email}`);
    console.log(`🔑 Password: ${adminData.password}`);

    // Check if admin already exists
    const existingAdmin = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id FROM users WHERE email = ?',
        [adminData.email],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (existingAdmin) {
      console.log('✅ Test admin already exists!');
      console.log(`📧 Email: ${adminData.email}`);
      console.log(`🔑 Password: ${adminData.password}`);
      db.close();
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(adminData.password, 10);

    // Insert admin user
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO users (name, email, password, role, is_active) VALUES (?, ?, ?, ?, 1)',
        [adminData.name, adminData.email, hashedPassword, adminData.role],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    db.close();

    console.log('✅ Test admin created successfully!');
    console.log('');
    console.log('🎯 LOGIN CREDENTIALS:');
    console.log('========================');
    console.log(`📧 Email: ${adminData.email}`);
    console.log(`🔑 Password: ${adminData.password}`);
    console.log('========================');
    console.log('');
    console.log('🌐 You can now login at:');
    console.log('• API: POST http://localhost:3000/api/auth/login');
    console.log('• Swagger UI: http://localhost:3000/api-docs');
    console.log('• Frontend: http://localhost:3000');

  } catch (error) {
    console.error('❌ Error creating test admin:', error.message);
  }
}

createTestAdmin();