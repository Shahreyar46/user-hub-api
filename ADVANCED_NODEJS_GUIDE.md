# 🚀 Advanced Node.js Learning Guide

Welcome to your comprehensive guide for mastering advanced Node.js concepts! This guide covers the new features we've added to your User Hub API and explains the advanced topics you'll encounter in professional Node.js development.

## 📚 Table of Contents

1. [WebSocket Real-time Communication](#websocket-real-time-communication)
2. [File Upload & Management](#file-upload--management)
3. [Caching with Redis](#caching-with-redis)
4. [Background Job Processing](#background-job-processing)
5. [Email Services](#email-services)
6. [Advanced Logging](#advanced-logging)
7. [Database Migrations](#database-migrations)
8. [Scheduled Tasks](#scheduled-tasks)
9. [API Documentation with Swagger](#api-documentation-with-swagger)
10. [Security Best Practices](#security-best-practices)
11. [Performance Optimization](#performance-optimization)
12. [Testing Strategies](#testing-strategies)

---

## 🔌 WebSocket Real-time Communication

### What are WebSockets?

WebSockets provide full-duplex communication between client and server, enabling real-time features like:
- Live chat systems
- Real-time notifications
- Live data updates
- Collaborative editing

### Implementation in Your Project

**Server Side (`services/socketService.js`):**
```javascript
// Initialize Socket.IO server
const { Server } = require('socket.io');
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

// Authentication middleware for sockets
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  // Verify JWT token
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  socket.userId = decoded.id;
  next();
});
```

**Client Side Example:**
```javascript
// Connect to WebSocket server
const socket = io('http://localhost:3000', {
  auth: { token: 'your-jwt-token' }
});

// Listen for real-time notifications
socket.on('notification', (data) => {
  console.log('New notification:', data);
});

// Send private message
socket.emit('private_message', {
  recipientId: 123,
  message: 'Hello there!'
});
```

### Key Concepts:

1. **Rooms**: Group users for targeted messaging
2. **Namespaces**: Separate communication channels
3. **Authentication**: Secure WebSocket connections
4. **Event Handling**: Custom events for different actions

### Learning Exercise:
Try building a simple chat feature using the WebSocket service!

---

## 📁 File Upload & Management

### Understanding File Uploads

File uploads in Node.js require special handling because:
- Files are binary data
- Need validation for security
- Require storage management
- Should track metadata

### Multer Configuration

**Storage Configuration:**
```javascript
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Create user-specific folders
    const userDir = path.join(uploadsDir, req.user.id.toString());
    cb(null, userDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filenames
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
```

**File Validation:**
```javascript
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('File type not allowed'), false);
  }
};
```

### Security Considerations:

1. **File Type Validation**: Check MIME types and extensions
2. **Size Limits**: Prevent large file uploads
3. **Virus Scanning**: In production, scan uploaded files
4. **Access Control**: Ensure users can only access their files

### Database Integration:

Store file metadata in database:
```sql
CREATE TABLE user_files (
  id INTEGER PRIMARY KEY,
  user_id INTEGER,
  filename TEXT,
  original_name TEXT,
  file_path TEXT,
  file_size INTEGER,
  mime_type TEXT,
  created_at DATETIME
);
```

---

## ⚡ Caching with Redis

### Why Caching?

Caching improves performance by:
- Reducing database queries
- Storing frequently accessed data
- Decreasing response times
- Handling high traffic loads

### Redis Implementation

**Connection Setup:**
```javascript
const redis = require('redis');
const client = redis.createClient({
  host: 'localhost',
  port: 6379,
  retry_strategy: (options) => {
    return Math.min(options.attempt * 100, 3000);
  }
});
```

**Cache Middleware:**
```javascript
const cache = (duration = 300) => {
  return async (req, res, next) => {
    const key = `cache:${req.originalUrl}`;
    const cached = await redisClient.get(key);
    
    if (cached) {
      return res.json(JSON.parse(cached));
    }
    
    // Override res.json to cache response
    const originalJson = res.json;
    res.json = function(data) {
      redisClient.setEx(key, duration, JSON.stringify(data));
      return originalJson.call(this, data);
    };
    
    next();
  };
};
```

### Caching Strategies:

1. **Cache-Aside**: Application manages cache
2. **Write-Through**: Write to cache and database simultaneously
3. **Write-Behind**: Write to cache first, database later
4. **Refresh-Ahead**: Proactively refresh cache before expiration

### Best Practices:

- Use appropriate TTL (Time To Live)
- Handle cache misses gracefully
- Implement cache invalidation
- Monitor cache hit rates

---

## 🔄 Background Job Processing

### Why Background Jobs?

Some tasks should run asynchronously:
- Sending emails
- Processing images
- Generating reports
- Data cleanup

### Bull Queue Implementation

**Job Queue Setup:**
```javascript
const Queue = require('bull');
const emailQueue = new Queue('email processing', {
  redis: { host: 'localhost', port: 6379 }
});

// Process jobs
emailQueue.process('welcome-email', async (job) => {
  const { user } = job.data;
  await emailService.sendWelcomeEmail(user);
});
```

**Adding Jobs:**
```javascript
// Add job to queue
await emailQueue.add('welcome-email', { user }, {
  delay: 5000,        // Delay 5 seconds
  attempts: 3,        // Retry 3 times
  backoff: 'exponential'
});
```

### Job Types in Your Project:

1. **Email Jobs**: Welcome emails, password resets
2. **Cleanup Jobs**: Remove old files, clean database
3. **Report Jobs**: Generate daily/weekly reports

### Monitoring Jobs:

- Track job status (waiting, active, completed, failed)
- Implement retry logic
- Set up job failure notifications
- Monitor queue health

---

## 📧 Email Services

### Nodemailer Configuration

**SMTP Setup:**
```javascript
const transporter = nodemailer.createTransporter({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS  // Use app password
  }
});
```

**Email Templates:**
```javascript
const welcomeEmailTemplate = (user) => `
  <div style="font-family: Arial, sans-serif;">
    <h2>Welcome ${user.name}!</h2>
    <p>Thank you for joining our platform.</p>
    <a href="${process.env.FRONTEND_URL}/dashboard">
      Get Started
    </a>
  </div>
`;
```

### Email Best Practices:

1. **HTML Templates**: Use responsive design
2. **Plain Text**: Always include text version
3. **Unsubscribe Links**: Legal requirement
4. **Rate Limiting**: Don't spam users
5. **Error Handling**: Handle bounces and failures

### Production Considerations:

- Use dedicated email services (SendGrid, AWS SES)
- Implement email verification
- Track email metrics (open rates, clicks)
- Handle spam complaints

---

## 📊 Advanced Logging

### Winston Logger Configuration

**Log Levels:**
```javascript
const levels = {
  error: 0,    // System errors
  warn: 1,     // Warning conditions
  info: 2,     // Informational messages
  debug: 3     // Debug information
};
```

**Multiple Transports:**
```javascript
const logger = winston.createLogger({
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({ format: winston.format.simple() })
  ]
});
```

### Structured Logging:

```javascript
logger.info('User login', {
  userId: user.id,
  ip: req.ip,
  userAgent: req.get('User-Agent'),
  timestamp: new Date().toISOString()
});
```

### Log Analysis:

- Use log aggregation tools (ELK Stack, Splunk)
- Set up alerts for errors
- Monitor application metrics
- Track user behavior

---

## 🗄️ Database Migrations

### Migration System

**Migration File Structure:**
```
migrations/
├── 20260125000001_add_user_profile_fields.sql
├── 20260125000002_create_user_files_table.sql
└── 20260125000003_add_indexes.sql
```

**Migration Runner:**
```javascript
class MigrationRunner {
  async runMigrations() {
    const executedMigrations = await this.getExecutedMigrations();
    const migrationFiles = fs.readdirSync(MIGRATIONS_DIR)
      .filter(file => file.endsWith('.sql'))
      .sort();
    
    for (const filename of migrationFiles) {
      if (!executedMigrations.includes(filename)) {
        await this.executeMigration(filename);
        await this.markMigrationExecuted(filename);
      }
    }
  }
}
```

### Migration Best Practices:

1. **Reversible**: Always plan rollback strategy
2. **Incremental**: Small, focused changes
3. **Tested**: Test migrations on copy of production data
4. **Documented**: Clear naming and comments

---

## ⏰ Scheduled Tasks

### Cron Jobs with node-cron

**Task Scheduling:**
```javascript
const cron = require('node-cron');

// Run every hour
cron.schedule('0 * * * *', async () => {
  await cleanupExpiredSessions();
});

// Run daily at 2 AM
cron.schedule('0 2 * * *', async () => {
  await generateDailyReports();
});
```

### Common Scheduled Tasks:

1. **Database Cleanup**: Remove old records
2. **Cache Warming**: Pre-populate cache
3. **Report Generation**: Daily/weekly reports
4. **Health Checks**: Monitor system health
5. **Backup Operations**: Database backups

### Cron Expression Guide:
```
* * * * * *
│ │ │ │ │ │
│ │ │ │ │ └─ Day of Week   (0-7, 0 or 7 = Sunday)
│ │ │ │ └─── Month         (1-12)
│ │ │ └───── Day of Month  (1-31)
│ │ └─────── Hour          (0-23)
│ └───────── Minute        (0-59)
└─────────── Second        (0-59, optional)
```

---

## 📖 API Documentation with Swagger

### OpenAPI Specification

**Swagger Configuration:**
```javascript
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'User Hub API',
      version: '2.0.0',
      description: 'Advanced Node.js REST API'
    },
    servers: [{ url: 'http://localhost:3000' }]
  },
  apis: ['./routes/*.js']
};
```

**Route Documentation:**
```javascript
/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Get all users
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of users
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 */
```

### Documentation Benefits:

1. **Interactive Testing**: Try APIs directly
2. **Code Generation**: Generate client SDKs
3. **Team Collaboration**: Shared API contract
4. **Validation**: Ensure API consistency

---

## 🔒 Security Best Practices

### Authentication & Authorization

**JWT Security:**
```javascript
// Strong secret key
const JWT_SECRET = crypto.randomBytes(64).toString('hex');

// Short expiration times
const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });

// Refresh token strategy
const refreshToken = jwt.sign(payload, REFRESH_SECRET, { expiresIn: '7d' });
```

### Input Validation:

```javascript
const { body, validationResult } = require('express-validator');

const validateUser = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];
```

### Security Headers:

```javascript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"]
    }
  },
  hsts: { maxAge: 31536000 }
}));
```

### Rate Limiting:

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP'
});
```

---

## ⚡ Performance Optimization

### Database Optimization

**Indexing:**
```sql
-- Index frequently queried columns
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Composite indexes for complex queries
CREATE INDEX idx_users_role_active ON users(role, is_active);
```

**Query Optimization:**
```javascript
// Use prepared statements
const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
const user = stmt.get(email);

// Limit results
const users = db.prepare('SELECT * FROM users LIMIT ? OFFSET ?').all(limit, offset);
```

### Memory Management:

```javascript
// Stream large files instead of loading into memory
const stream = fs.createReadStream(filePath);
stream.pipe(res);

// Use object pooling for frequently created objects
const objectPool = {
  objects: [],
  get() {
    return this.objects.pop() || this.create();
  },
  release(obj) {
    this.reset(obj);
    this.objects.push(obj);
  }
};
```

### Compression:

```javascript
const compression = require('compression');
app.use(compression({
  level: 6,
  threshold: 1024,
  filter: (req, res) => {
    return compression.filter(req, res);
  }
}));
```

---

## 🧪 Testing Strategies

### Unit Testing with Jest

**Test Structure:**
```javascript
describe('UserController', () => {
  describe('createUser', () => {
    it('should create a new user', async () => {
      const userData = { name: 'John', email: 'john@test.com' };
      const result = await UserController.createUser(userData);
      
      expect(result.success).toBe(true);
      expect(result.user.email).toBe(userData.email);
    });
    
    it('should reject invalid email', async () => {
      const userData = { name: 'John', email: 'invalid-email' };
      
      await expect(UserController.createUser(userData))
        .rejects.toThrow('Invalid email format');
    });
  });
});
```

### Integration Testing:

```javascript
const request = require('supertest');
const app = require('../index');

describe('Auth API', () => {
  it('should register a new user', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      });
    
    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });
});
```

### Testing Best Practices:

1. **Test Pyramid**: More unit tests, fewer integration tests
2. **Mocking**: Mock external dependencies
3. **Test Data**: Use factories for test data
4. **Coverage**: Aim for 80%+ code coverage
5. **CI/CD**: Run tests automatically

---

## 🎯 Next Steps & Advanced Topics

### Microservices Architecture

As your application grows, consider:
- Service decomposition
- API gateways
- Service discovery
- Inter-service communication

### Container Deployment

**Dockerfile Example:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "index.js"]
```

### Monitoring & Observability

- Application Performance Monitoring (APM)
- Distributed tracing
- Metrics collection
- Health checks

### Advanced Database Topics

- Connection pooling
- Read replicas
- Database sharding
- ACID transactions

---

## 🛠️ Hands-on Exercises

### Exercise 1: WebSocket Chat
Build a real-time chat feature using the WebSocket service.

### Exercise 2: File Processing
Create a background job that processes uploaded images (resize, compress).

### Exercise 3: API Rate Limiting
Implement different rate limits for different user roles.

### Exercise 4: Email Templates
Create a template system for different email types.

### Exercise 5: Performance Testing
Use tools like Artillery or k6 to load test your API.

---

## 📚 Recommended Resources

### Books:
- "Node.js Design Patterns" by Mario Casciaro
- "You Don't Know JS" series by Kyle Simpson
- "Clean Code" by Robert C. Martin

### Online Resources:
- Node.js Official Documentation
- Express.js Guide
- Socket.IO Documentation
- Redis Documentation

### Tools:
- Postman (API testing)
- Redis CLI (Cache management)
- PM2 (Process management)
- Docker (Containerization)

---

## 🎉 Congratulations!

You now have a solid foundation in advanced Node.js concepts! Your enhanced User Hub API includes:

✅ Real-time WebSocket communication  
✅ File upload and management system  
✅ Redis caching for performance  
✅ Background job processing  
✅ Email notification system  
✅ Advanced logging with Winston  
✅ Database migration system  
✅ Scheduled task automation  
✅ Interactive API documentation  
✅ Comprehensive security measures  

Keep practicing these concepts and building more complex applications. The journey to mastering Node.js is ongoing, and each project teaches you something new!

Happy coding! 🚀