// ============================================
// USER ROUTES (routes/userRoutes.js)
// ============================================
// Routes define the API endpoints (URLs) and connect them to controllers
// This is where we map HTTP methods (GET, POST, PUT, DELETE) to functions

const express = require("express");
const router = express.Router(); // Create a router instance

// Import middleware
const { auth, logger } = require("../middleware/auth");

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

// GET /api/users - Get all users
// Middleware: auth (checks authorization)
// Controller: getAllUsers (handles the logic)
router.get("/", auth, getAllUsers);

// GET /api/users/:id - Get single user by ID
// :id is a URL parameter (e.g., /api/users/5)
// Access it in controller with req.params.id
router.get("/:id", auth, getUserById);

// POST /api/users - Create new user
// Expects JSON body: { "name": "John", "email": "john@example.com" }
router.post("/", auth, createUser);

// PUT /api/users/:id - Update user
// Expects JSON body: { "name": "New Name", "email": "new@example.com" }
router.put("/:id", auth, updateUser);

// DELETE /api/users/:id - Delete user
// No body needed, just the ID in URL
router.delete("/:id", auth, deleteUser);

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
