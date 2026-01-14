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
// Returns: Array of user objects
const getAllUsers = (req, res) => {
  // SQL query to get all users
  const sql = "SELECT * FROM users ORDER BY created_at DESC";
  
  // db.all() gets multiple rows from database
  db.all(sql, [], (err, rows) => {
    // If database error occurs
    if (err) {
      console.error("Error fetching users:", err.message);
      return res.status(500).json({ 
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
// Returns: Single user object
const getUserById = (req, res) => {
  // Extract id from URL parameter (e.g., /api/users/5)
  const { id } = req.params;
  
  const sql = "SELECT * FROM users WHERE id = ?";
  
  // db.get() retrieves single row
  db.get(sql, [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    // If no user found with that ID
    if (!row) {
      return res.status(404).json({ 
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
// Purpose: Add a new user to database
// Route: POST /api/users
// Body: { name: "John", email: "john@example.com" }
// Returns: Created user with ID
const createUser = (req, res) => {
  // Extract data from request body (sent from frontend)
  const { name, email } = req.body;
  
  // Validation: Check if required fields are provided
  if (!name || !email) {
    return res.status(400).json({ 
      error: "Name and Email are required fields" 
    });
  }
  
  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ 
      error: "Invalid email format" 
    });
  }
  
  // SQL query to insert new user
  // ? are placeholders (prevents SQL injection attacks)
  const sql = "INSERT INTO users (name, email) VALUES (?, ?)";
  
  // db.run() executes INSERT, UPDATE, or DELETE queries
  db.run(sql, [name, email], function(err) {
    if (err) {
      // Check if email already exists (UNIQUE constraint)
      if (err.message.includes("UNIQUE")) {
        return res.status(409).json({ 
          error: "Email already exists" 
        });
      }
      return res.status(500).json({ error: err.message });
    }
    
    // this.lastID gives us the ID of newly created user
    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: {
        id: this.lastID,
        name,
        email
      }
    });
  });
};

// ============================================
// UPDATE USER
// ============================================
// Purpose: Modify existing user data
// Route: PUT /api/users/:id
// Body: { name: "New Name", email: "new@example.com" }
// Returns: Success message
const updateUser = (req, res) => {
  // Get user ID from URL
  const { id } = req.params;
  // Get new data from request body
  const { name, email } = req.body;
  
  // Validation
  if (!name || !email) {
    return res.status(400).json({ 
      error: "Name and Email are required" 
    });
  }
  
  const sql = "UPDATE users SET name = ?, email = ? WHERE id = ?";
  
  db.run(sql, [name, email, id], function(err) {
    if (err) {
      if (err.message.includes("UNIQUE")) {
        return res.status(409).json({ 
          error: "Email already exists" 
        });
      }
      return res.status(500).json({ error: err.message });
    }
    
    // this.changes tells us how many rows were affected
    if (this.changes === 0) {
      return res.status(404).json({ 
        error: "User not found" 
      });
    }
    
    res.json({
      success: true,
      message: `User ${id} updated successfully`,
      data: { id, name, email }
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
  
  const sql = "DELETE FROM users WHERE id = ?";
  
  db.run(sql, [id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    // Check if any row was deleted
    if (this.changes === 0) {
      return res.status(404).json({ 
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
