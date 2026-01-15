// ============================================
// AUTHENTICATION CONTROLLER
// ============================================
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../database");
require("dotenv").config();

// ============================================
// GENERATE JWT TOKEN
// ============================================
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email,
      role: user.role 
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || "7d" }
  );
};

// ============================================
// REGISTER NEW USER
// ============================================
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: "Please provide name, email, and password"
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: "Invalid email format"
      });
    }

    // Password strength validation
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: "Password must be at least 6 characters long"
      });
    }

    // Check if user already exists
    db.get("SELECT id FROM users WHERE email = ?", [email], async (err, row) => {
      if (err) {
        return res.status(500).json({
          success: false,
          error: "Database error",
          message: err.message
        });
      }

      if (row) {
        return res.status(409).json({
          success: false,
          error: "Email already registered"
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(
        password, 
        parseInt(process.env.BCRYPT_ROUNDS) || 10
      );

      // Insert new user
      const sql = "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)";
      db.run(sql, [name, email, hashedPassword, "user"], function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            error: "Failed to create user",
            message: err.message
          });
        }

        const user = {
          id: this.lastID,
          name,
          email,
          role: "user"
        };

        // Generate JWT token
        const token = generateToken(user);

        res.status(201).json({
          success: true,
          message: "User registered successfully",
          data: {
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role
            },
            token
          }
        });
      });
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Server error",
      message: error.message
    });
  }
};

// ============================================
// LOGIN USER
// ============================================
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: "Please provide email and password"
      });
    }

    // Find user by email
    db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
      if (err) {
        return res.status(500).json({
          success: false,
          error: "Database error",
          message: err.message
        });
      }

      if (!user) {
        return res.status(401).json({
          success: false,
          error: "Invalid credentials"
        });
      }

      // Check password
      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: "Invalid credentials"
        });
      }

      // Generate JWT token
      const token = generateToken(user);

      res.json({
        success: true,
        message: "Login successful",
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
          },
          token
        }
      });
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Server error",
      message: error.message
    });
  }
};

// ============================================
// GET CURRENT USER PROFILE
// ============================================
const getProfile = (req, res) => {
  const userId = req.user.id;

  db.get(
    "SELECT id, name, email, role, created_at FROM users WHERE id = ?",
    [userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({
          success: false,
          error: "Database error",
          message: err.message
        });
      }

      if (!user) {
        return res.status(404).json({
          success: false,
          error: "User not found"
        });
      }

      res.json({
        success: true,
        data: user
      });
    }
  );
};

// ============================================
// UPDATE PASSWORD
// ============================================
const updatePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: "Please provide current and new password"
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: "New password must be at least 6 characters long"
      });
    }

    // Get user with password
    db.get("SELECT * FROM users WHERE id = ?", [userId], async (err, user) => {
      if (err || !user) {
        return res.status(500).json({
          success: false,
          error: "Database error"
        });
      }

      // Verify current password
      const isPasswordValid = await bcrypt.compare(currentPassword, user.password);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: "Current password is incorrect"
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(
        newPassword,
        parseInt(process.env.BCRYPT_ROUNDS) || 10
      );

      // Update password
      db.run(
        "UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [hashedPassword, userId],
        (err) => {
          if (err) {
            return res.status(500).json({
              success: false,
              error: "Failed to update password"
            });
          }

          res.json({
            success: true,
            message: "Password updated successfully"
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Server error",
      message: error.message
    });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updatePassword
};
