// ============================================
// MAIN SERVER FILE (index.js)
// ============================================
// This is the entry point of our application
// It sets up the Express server and connects all parts together

// Import Express framework - helps us create web server easily
const express = require("express");
const path = require("path"); // Built-in Node.js module for file paths

// Create an Express application instance
const app = express();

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
// We import our user routes and mount them at /api/users

const userRoutes = require("./routes/userRoutes");

// All user-related API endpoints will start with /api/users
// Example: GET /api/users, POST /api/users, etc.
app.use("/api/users", userRoutes);

// ============================================
// ROOT ROUTE
// ============================================
// When someone visits http://localhost:3000/
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ============================================
// START SERVER
// ============================================
// Define port number (3000 is common for development)
const PORT = 3000;

// Start listening for requests
app.listen(PORT, () => {
  console.log("=================================");
  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ Open browser and visit: http://localhost:${PORT}`);
  console.log("=================================");
});
