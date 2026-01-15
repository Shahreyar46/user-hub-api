// ============================================
// AUTHENTICATION ROUTES
// ============================================
const express = require("express");
const router = express.Router();
const { jwtAuth } = require("../middleware/jwtAuth");
const { logger } = require("../middleware/auth");
const {
  register,
  login,
  getProfile,
  updatePassword
} = require("../controllers/authController");

// Apply logger to all routes
router.use(logger);

// ============================================
// PUBLIC ROUTES (No authentication required)
// ============================================

// POST /api/auth/register - Register new user
router.post("/register", register);

// POST /api/auth/login - Login user
router.post("/login", login);

// ============================================
// PROTECTED ROUTES (Authentication required)
// ============================================

// GET /api/auth/profile - Get current user profile
router.get("/profile", jwtAuth, getProfile);

// PUT /api/auth/password - Update password
router.put("/password", jwtAuth, updatePassword);

module.exports = router;
