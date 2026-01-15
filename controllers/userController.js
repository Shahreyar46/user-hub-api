// ============================================
// USER CONTROLLER (controllers/userController.js)
// ============================================
// Controllers contain the LOGIC for handling requests
// They interact with the database and send responses

// Import database connection
const db = require("../database");

// ============================================
// GET ALL USERS
// ============================================
// Purpose: Retrieve all users from database
// Route: GET /api/users
// Returns: Array of user objects (without passwords)
const getAllUsers = (req, res) => {
  // SQL query to get all users (exclude password field)
  const sql = "SELECT id, name, email, role, created_at, updated_at FROM users ORDER BY created_at DESC";
  
  // db.all() gets multiple rows from database
  db.all(sql, [], (err, rows) => {
    // If database error occurs
    if (err) {
      console.error("Error fetching users:", err.message);
      return res.status(500).json({ 
        success: false,
        error: "Failed to fetch users",
        details: err.message 
      });
    }
    
    // Send users array as JSON response
    res.json({
      success: true,
      count: rows.length,
      data: rows
    });
  });
};

// ============================================
// GET SINGLE USER BY ID
// ============================================
// Purpose: Get one specific user
// Route: GET /api/users/:id
// Returns: Single user object (without password)
const getUserById = (req, res) => {
  // Extract id from URL parameter (e.g., /api/users/5)
  const { id } = req.params;
  
  const sql = "SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?";
  
  // db.get() retrieves single row
  db.get(sql, [id], (err, row) => {
    if (err) {
      return res.status(500).json({ 
        success: false,
        error: err.message 
      });
    }
    
    // If no user found with that ID
    if (!row) {
      return res.status(404).json({ 
        success: false,
        error: "User not found" 
      });
    }
    
    res.json({
      success: true,
      data: row
    });
  });
};

// ============================================
// CREATE NEW USER
// ============================================
// Purpose: Add a new user to database (Admin only - use /auth/register for public signup)
// Route: POST /api/users
// Body: { name: "John", email: "john@example.com", password: "secret", role: "user" }
// Returns: Created user with ID
const createUser = async (req, res) => {
  try {
    const bcrypt = require("bcryptjs");
    // Extract data from request body (sent from frontend)
    const { name, email, password, role } = req.body;
    
    // Validation: Check if required fields are provided
    if (!name || !email || !password) {
      return res.status(400).json({ 
        success: false,
        error: "Name, email, and password are required fields" 
      });
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        success: false,
        error: "Invalid email format" 
      });
    }

    // Password validation
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: "Password must be at least 6 characters long"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role || "user";
    
    // SQL query to insert new user
    const sql = "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)";
    
    // db.run() executes INSERT, UPDATE, or DELETE queries
    db.run(sql, [name, email, hashedPassword, userRole], function(err) {
      if (err) {
        // Check if email already exists (UNIQUE constraint)
        if (err.message.includes("UNIQUE")) {
          return res.status(409).json({ 
            success: false,
            error: "Email already exists" 
          });
        }
        return res.status(500).json({ 
          success: false,
          error: err.message 
        });
      }
      
      // this.lastID gives us the ID of newly created user
      res.status(201).json({
        success: true,
        message: "User created successfully",
        data: {
          id: this.lastID,
          name,
          email,
          role: userRole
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
// UPDATE USER
// ============================================
// Purpose: Modify existing user data
// Route: PUT /api/users/:id
// Body: { name: "New Name", email: "new@example.com", role: "admin" }
// Returns: Success message
const updateUser = (req, res) => {
  // Get user ID from URL
  const { id } = req.params;
  // Get new data from request body
  const { name, email, role } = req.body;
  
  // Validation
  if (!name || !email) {
    return res.status(400).json({ 
      success: false,
      error: "Name and Email are required" 
    });
  }
  
  const sql = "UPDATE users SET name = ?, email = ?, role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?";
  const userRole = role || "user";
  
  db.run(sql, [name, email, userRole, id], function(err) {
    if (err) {
      if (err.message.includes("UNIQUE")) {
        return res.status(409).json({ 
          success: false,
          error: "Email already exists" 
        });
      }
      return res.status(500).json({ 
        success: false,
        error: err.message 
      });
    }
    
    // this.changes tells us how many rows were affected
    if (this.changes === 0) {
      return res.status(404).json({ 
        success: false,
        error: "User not found" 
      });
    }
    
    res.json({
      success: true,
      message: `User ${id} updated successfully`,
      data: { id, name, email, role: userRole }
    });
  });
};

// ============================================
// DELETE USER
// ============================================
// Purpose: Remove user from database
// Route: DELETE /api/users/:id
// Returns: Success message
const deleteUser = (req, res) => {
  const { id } = req.params;
  
  // Prevent users from deleting themselves
  if (req.user && req.user.id === parseInt(id)) {
    return res.status(400).json({
      success: false,
      error: "You cannot delete your own account"
    });
  }
  
  const sql = "DELETE FROM users WHERE id = ?";
  
  db.run(sql, [id], function(err) {
    if (err) {
      return res.status(500).json({ 
        success: false,
        error: err.message 
      });
    }
    
    // Check if any row was deleted
    if (this.changes === 0) {
      return res.status(404).json({ 
        success: false,
        error: "User not found" 
      });
    }
    
    res.json({
      success: true,
      message: `User ${id} deleted successfully`
    });
  });
};

// ============================================
// EXPORT FUNCTIONS
// ============================================
// Make these functions available to other files (routes)
module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
};
