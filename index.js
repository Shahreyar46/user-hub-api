// ============================================
// MAIN SERVER FILE (index.js) - ENHANCED VERSION
// ============================================
// Advanced Node.js server with WebSockets, caching, file uploads, and more

// Load environment variables first
require("dotenv").config();

// Import Express framework and core modules
const express = require("express");
const http = require("http");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const compression = require("compression");

// Import custom services and middleware
const { logger, requestLogger } = require("./middleware/logger");
const { initRedis } = require("./middleware/cache");
const socketService = require("./services/socketService");
const scheduler = require("./services/scheduler");
const { specs, swaggerUi, swaggerOptions } = require("./config/swagger");

// Create Express application and HTTP server
const app = express();
const server = http.createServer(app);

// ============================================
// INITIALIZE SERVICES
// ============================================

// Initialize Redis cache (optional - graceful fallback)
initRedis().catch(err => {
  logger.warn('Redis initialization failed, continuing without cache', { error: err.message });
});

// Initialize WebSocket service
socketService.initialize(server);

// Initialize scheduled tasks (optional - graceful fallback)
try {
  scheduler.initialize();
} catch (err) {
  logger.warn('Scheduler initialization failed, continuing without scheduled tasks', { error: err.message });
}

// ============================================
// SECURITY MIDDLEWARE
// ============================================

// Helmet - Sets various HTTP headers for security
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// Compression middleware
app.use(compression());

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
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting to all API routes
app.use("/api/", limiter);

// ============================================
// MIDDLEWARE SETUP
// ============================================

// Request logging
app.use(requestLogger);

// Parse JSON data from request body
app.use(express.json({ limit: '10mb' }));

// Parse URL-encoded data (from HTML forms)
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files from 'public' folder
app.use(express.static(path.join(__dirname, "public")));

// Serve uploaded files (with authentication check)
const { authenticateToken } = require('./middleware/jwtAuth');
app.use('/uploads', authenticateToken, express.static(path.join(__dirname, "uploads")));

// ============================================
// API DOCUMENTATION
// ============================================

// Swagger API documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, swaggerOptions));

// ============================================
// ROUTES SETUP
// ============================================

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const fileRoutes = require("./routes/fileRoutes");
const adminRoutes = require("./routes/adminRoutes");
const databaseRoutes = require("./routes/databaseRoutes");

// Authentication routes
app.use("/api/auth", authRoutes);

// User management routes (protected)
app.use("/api/users", userRoutes);

// File management routes (protected)
app.use("/api/files", fileRoutes);

// Admin routes (admin only)
app.use("/api/admin", adminRoutes);

// Database viewer routes (admin only)
app.use("/api/database", databaseRoutes);

// ============================================
// SYSTEM ROUTES
// ============================================

// Root route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// API health check with detailed system info
app.get("/api/health", (req, res) => {
  const healthInfo = {
    success: true,
    message: "API is running",
    timestamp: new Date().toISOString(),
    version: "2.0.0",
    environment: process.env.NODE_ENV || "development",
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    services: {
      database: "SQLite - Connected",
      redis: "Redis - " + (require("./middleware/cache").redisClient() ? "Connected" : "Disconnected"),
      websockets: `Socket.IO - ${socketService.getOnlineUsersCount()} users online`,
      scheduler: `${scheduler.getTasksInfo().length} scheduled tasks`
    }
  };

  res.json(healthInfo);
});

// API information endpoint
app.get("/api/info", (req, res) => {
  res.json({
    success: true,
    api: {
      name: "User Hub API",
      version: "2.0.0",
      description: "Advanced Node.js REST API with real-time features",
      documentation: "/api-docs",
      features: [
        "JWT Authentication",
        "Role-based Access Control",
        "File Upload & Management",
        "Real-time WebSocket Communication",
        "Redis Caching",
        "Background Job Processing",
        "Email Notifications",
        "API Rate Limiting",
        "Comprehensive Logging",
        "Scheduled Tasks",
        "Database Migrations",
        "OpenAPI Documentation"
      ]
    },
    endpoints: {
      auth: "/api/auth/*",
      users: "/api/users/*",
      files: "/api/files/*",
      admin: "/api/admin/*",
      health: "/api/health",
      docs: "/api-docs"
    }
  });
});

// ============================================
// ERROR HANDLING MIDDLEWARE
// ============================================

// 404 handler - Route not found
app.use((req, res) => {
  logger.warn('Route not found', { 
    method: req.method, 
    url: req.originalUrl,
    ip: req.ip 
  });
  
  res.status(404).json({
    success: false,
    error: "Route not found",
    path: req.originalUrl,
    suggestion: "Check the API documentation at /api-docs"
  });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error', { 
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip
  });

  res.status(err.status || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
});

// ============================================
// GRACEFUL SHUTDOWN
// ============================================

const gracefulShutdown = (signal) => {
  logger.info(`Received ${signal}, shutting down gracefully`);
  
  server.close(() => {
    logger.info('HTTP server closed');
    
    // Stop scheduled tasks
    scheduler.stopAll();
    
    // Close database connections, Redis, etc.
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ============================================
// START SERVER
// ============================================

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  logger.info('Server started successfully', {
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
    platform: process.platform
  });

  console.log("=================================");
  console.log(`✓ User Hub API v2.0 - Advanced Edition`);
  console.log(`✓ Server: http://localhost:${PORT}`);
  console.log(`✓ Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`✓ Documentation: http://localhost:${PORT}/api-docs`);
  console.log("=================================");
  console.log("🚀 NEW FEATURES:");
  console.log(`  📡 WebSocket Server - Real-time communication`);
  console.log(`  📁 File Upload System - Multi-file support`);
  console.log(`  ⚡ Redis Caching - Performance optimization`);
  console.log(`  📧 Email Service - Automated notifications`);
  console.log(`  🔄 Background Jobs - Queue processing`);
  console.log(`  📊 Admin Dashboard - System monitoring`);
  console.log(`  ⏰ Scheduled Tasks - Automated maintenance`);
  console.log(`  📚 API Documentation - Interactive Swagger UI`);
  console.log("=================================");
  console.log("📋 API ENDPOINTS:");
  console.log(`  Authentication: /api/auth/*`);
  console.log(`  User Management: /api/users/*`);
  console.log(`  File Operations: /api/files/*`);
  console.log(`  Admin Panel: /api/admin/*`);
  console.log(`  System Health: /api/health`);
  console.log(`  API Info: /api/info`);
  console.log("=================================");
});
