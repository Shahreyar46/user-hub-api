// ============================================
// USER ROUTES (routes/userRoutes.js)
// ============================================
// Routes define the API endpoints (URLs) and connect them to controllers
// This is where we map HTTP methods (GET, POST, PUT, DELETE) to functions

const express = require("express");
const router = express.Router(); // Create a router instance

// Import middleware
const { logger } = require("../middleware/auth");
const { jwtAuth, requireAdmin } = require("../middleware/jwtAuth");

// Import controller functions
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
} = require("../controllers/userController");

// ============================================
// WHAT ARE ROUTES?
// ============================================
// Routes map URLs to functions:
// GET /api/users → getAllUsers()
// POST /api/users → createUser()
// etc.

// ============================================
// HTTP METHODS EXPLAINED:
// ============================================
// GET    - Retrieve data (read)
// POST   - Create new data
// PUT    - Update existing data (replace entire resource)
// PATCH  - Update existing data (partial update)
// DELETE - Remove data

// ============================================
// APPLY LOGGER TO ALL ROUTES
// ============================================
// This runs for every request to /api/users/*
router.use(logger);

// ============================================
// ROUTE DEFINITIONS
// ============================================

// GET /api/users - Get all users (Protected - requires authentication)
router.get("/", jwtAuth, getAllUsers);

// GET /api/users/:id - Get single user by ID (Protected)
router.get("/:id", jwtAuth, getUserById);

// POST /api/users - Create new user (Admin only)
router.post("/", jwtAuth, requireAdmin, createUser);

// PUT /api/users/:id - Update user (Admin only)
router.put("/:id", jwtAuth, requireAdmin, updateUser);

// DELETE /api/users/:id - Delete user (Admin only)
router.delete("/:id", jwtAuth, requireAdmin, deleteUser);

// ============================================
// ROUTE STRUCTURE EXPLAINED:
// ============================================
// router.METHOD(PATH, MIDDLEWARE, CONTROLLER)
//        ↓       ↓         ↓           ↓
//      HTTP    URL      Optional    Function
//      verb    path     checks      to run

// ============================================
// TESTING ROUTES WITH CURL OR POSTMAN:
// ============================================
// Get all users:
//   curl -H "Authorization: 12345" http://localhost:3000/api/users
//
// Create user:
//   curl -X POST -H "Authorization: 12345" -H "Content-Type: application/json" \
//   -d '{"name":"John","email":"john@example.com"}' http://localhost:3000/api/users
//
// Update user:
//   curl -X PUT -H "Authorization: 12345" -H "Content-Type: application/json" \
//   -d '{"name":"Jane","email":"jane@example.com"}' http://localhost:3000/api/users/1
//
// Delete user:
//   curl -X DELETE -H "Authorization: 12345" http://localhost:3000/api/users/1

// Export router so index.js can use it
module.exports = router;
