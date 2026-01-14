// ============================================
// DATABASE CONFIGURATION (database.js)
// ============================================
// This file sets up SQLite database connection
// SQLite is a lightweight database stored in a single file

// Import sqlite3 library
// .verbose() gives us detailed error messages (helpful for learning)
const sqlite3 = require("sqlite3").verbose();

// ============================================
// CREATE/CONNECT TO DATABASE
// ============================================
// This creates a file called "users.db" in your project folder
// If file exists, it connects to it. If not, it creates a new one.
const db = new sqlite3.Database("users.db", (err) => {
  if (err) {
    console.error("❌ Database Error:", err.message);
  } else {
    console.log("✓ Connected to SQLite database (users.db)");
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
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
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
// created_at: Timestamp when user was created (automatic)

// Export database connection so other files can use it
module.exports = db;
