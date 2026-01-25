// ============================================
// JWT AUTHENTICATION MIDDLEWARE
// ============================================
const jwt = require("jsonwebtoken");
require("dotenv").config();

// ============================================
// JWT AUTH MIDDLEWARE
// ============================================
const jwtAuth = (req, res, next) => {
  try {
    // Get token from Authorization header
    // Expected format: "Bearer <token>"
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "No token provided. Please login first."
      });
    }

    // Extract token (remove "Bearer " prefix)
    const token = authHeader.split(" ")[1];

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Attach user info to request object
    // Now all route handlers can access req.user
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role
    };

    console.log(`✓ Auth successful - User: ${decoded.email}`);
    next();
    
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "Invalid token"
      });
    }
    
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "Token expired. Please login again."
      });
    }

    return res.status(500).json({
      success: false,
      error: "Server error",
      message: error.message
    });
  }
};

// ============================================
// ADMIN ROLE MIDDLEWARE
// ============================================
const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      error: "Forbidden",
      message: "Admin access required"
    });
  }
  next();
};

// ============================================
// OPTIONAL AUTH MIDDLEWARE
// ============================================
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role
      };
    }
  } catch (error) {
    // Silently fail - auth is optional
  }
  next();
};

module.exports = { 
  jwtAuth, 
  requireAdmin, 
  optionalAuth,
  authenticateToken: jwtAuth  // Alias for consistency
};
