// ============================================
// MAIN SERVER FILE (index.js)
// ============================================
// This is the entry point of our application
// It sets up the Express server and connects all parts together

// Load environment variables first
require("dotenv").config();

// Import Express framework - helps us create web server easily
const express = require("express");
const path = require("path"); // Built-in Node.js module for file paths
const cors = require("cors"); // Enable Cross-Origin Resource Sharing
const helmet = require("helmet"); // Security headers
const rateLimit = require("express-rate-limit"); // Rate limiting

// Create an Express application instance
const app = express();

// ============================================
// SECURITY MIDDLEWARE
// ============================================

// Helmet - Sets various HTTP headers for security
app.use(helmet());

// CORS - Allow cross-origin requests
app.use(cors({
  origin: process.env.CORS_ORIGIN || "*",
  credentials: true
}));

// Rate limiting - Prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: "Too many requests, please try again later."
  }
});

// Apply rate limiting to all API routes
app.use("/api/", limiter);

// ============================================
// MIDDLEWARE SETUP
// ============================================
// Middleware runs BEFORE your routes handle requests
// Think of it as a "checkpoint" that processes requests

// 1. Parse JSON data from request body
// When frontend sends JSON data, this converts it to JavaScript object
app.use(express.json());

// 2. Parse URL-encoded data (from HTML forms)
// This handles data from traditional HTML form submissions
app.use(express.urlencoded({ extended: true }));

// 3. Serve static files (HTML, CSS, JS) from 'public' folder
// This makes our frontend accessible at http://localhost:3000
app.use(express.static(path.join(__dirname, "public")));

// ============================================
// ROUTES SETUP
// ============================================
// Routes define what happens when someone visits a URL

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");

// Authentication routes
app.use("/api/auth", authRoutes);

// User management routes (protected)
app.use("/api/users", userRoutes);

// ============================================
// ROOT ROUTE
// ============================================
// When someone visits http://localhost:3000/
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// API health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "API is running",
    timestamp: new Date().toISOString()
  });
});

// ============================================
// ERROR HANDLING MIDDLEWARE
// ============================================
// 404 handler - Route not found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
    path: req.originalUrl
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || "Internal server error"
  });
});

// ============================================
// START SERVER
// ============================================
// Define port number from environment or default to 3000
const PORT = process.env.PORT || 3000;

// Start listening for requests
app.listen(PORT, () => {
  console.log("=================================");
  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`✓ Open browser and visit: http://localhost:${PORT}`);
  console.log("=================================");
  console.log("API Endpoints:");
  console.log(`  POST   /api/auth/register - Register new user`);
  console.log(`  POST   /api/auth/login - Login user`);
  console.log(`  GET    /api/auth/profile - Get user profile`);
  console.log(`  PUT    /api/auth/password - Update password`);
  console.log(`  GET    /api/users - Get all users`);
  console.log(`  GET    /api/users/:id - Get user by ID`);
  console.log(`  POST   /api/users - Create user (Admin)`);
  console.log(`  PUT    /api/users/:id - Update user (Admin)`);
  console.log(`  DELETE /api/users/:id - Delete user (Admin)`);
  console.log("=================================");
});
