// ============================================
// AUTHENTICATION MIDDLEWARE (middleware/auth.js)
// ============================================
// Middleware is code that runs BEFORE your route handlers
// This checks if user is authorized to access the API

// ============================================
// WHAT IS MIDDLEWARE?
// ============================================
// Think of middleware as a security guard at a building entrance
// Request → Middleware (checks) → Route Handler (if allowed)
// 
// Middleware has access to:
// - req (request object)
// - res (response object)  
// - next (function to pass control to next middleware/route)

// ============================================
// SIMPLE AUTH MIDDLEWARE
// ============================================
// This is a BASIC example for learning
// In production, use JWT tokens or OAuth
const auth = (req, res, next) => {
  // Get authorization token from request headers
  // Frontend sends this in headers: { "Authorization": "12345" }
  const token = req.headers["authorization"];
  
  console.log("🔐 Auth check - Token received:", token);
  
  // Check if token matches our secret (hardcoded for learning)
  // In real apps, verify JWT tokens or session cookies
  if (token === "12345") {
    console.log("✓ Auth successful - Access granted");
    // next() passes control to the route handler
    next();
  } else {
    console.log("❌ Auth failed - Access denied");
    // Stop here and send error response
    res.status(401).json({ 
      error: "Unauthorized",
      message: "Invalid or missing authorization token",
      hint: "Add header: Authorization: 12345"
    });
  }
};

// ============================================
// HOW TO USE THIS MIDDLEWARE:
// ============================================
// In routes file:
// router.get("/users", auth, getAllUsers);
//                      ↑
//                   middleware runs first
//
// Request flow:
// 1. Request comes in
// 2. auth() middleware checks token
// 3. If valid: calls next() → getAllUsers() runs
// 4. If invalid: sends 401 error, getAllUsers() never runs

// ============================================
// LOGGING MIDDLEWARE (BONUS)
// ============================================
// This logs every request - useful for debugging
const logger = (req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
};

// Export both middleware functions
module.exports = { auth, logger };
