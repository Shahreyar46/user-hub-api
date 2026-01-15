// ============================================
// DATABASE CONFIGURATION (database.js)
// ============================================
// This file sets up SQLite database connection
// SQLite is a lightweight database stored in a single file

// Import sqlite3 library
// .verbose() gives us detailed error messages (helpful for learning)
const sqlite3 = require("sqlite3").verbose();
require("dotenv").config();

// ============================================
// CREATE/CONNECT TO DATABASE
// ============================================
// This creates a file called "users.db" in your project folder
// If file exists, it connects to it. If not, it creates a new one.
const dbPath = process.env.DB_PATH || "users.db";
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("❌ Database Error:", err.message);
  } else {
    console.log(`✓ Connected to SQLite database (${dbPath})`);
  }
});

// ============================================
// CREATE TABLE
// ============================================
// Create a "users" table if it doesn't exist yet
// This runs every time server starts, but only creates table once

db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) {
    console.error("❌ Table creation error:", err.message);
  } else {
    console.log("✓ Users table ready");
  }
});

// ============================================
// TABLE STRUCTURE EXPLANATION:
// ============================================
// id: Unique number for each user (auto-increments: 1, 2, 3...)
// name: User's name (TEXT type, required)
// email: User's email (TEXT type, required, must be unique)
// password: Hashed password (TEXT type, required)
// role: User role - 'user' or 'admin' (defaults to 'user')
// created_at: Timestamp when user was created (automatic)
// updated_at: Timestamp when user was last updated (automatic)

// Export database connection so other files can use it
module.exports = db;
