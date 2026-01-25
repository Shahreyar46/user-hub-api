# 🚀 Quick Test Guide - Enhanced User Hub API

Your enhanced Node.js API is now running successfully! Here's how to test all the new features.

## 🌐 Server Status

✅ **Server Running**: http://localhost:3000  
✅ **API Documentation**: http://localhost:3000/api-docs  
✅ **WebSocket Server**: Active  
✅ **Database**: Connected (SQLite)  
✅ **Scheduled Tasks**: 6 tasks running  

## 🧪 Testing the API

### 1. **Basic Health Check**
```bash
curl http://localhost:3000/api/health
```

### 2. **API Information**
```bash
curl http://localhost:3000/api/info
```

### 3. **Interactive Documentation**
Visit: http://localhost:3000/api-docs
- Try the "Try it out" buttons
- Test authentication with JWT tokens
- Explore all endpoints interactively

## 🔐 Authentication Testing

### Register a New User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Login and Get Token
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Save the token from the response!**

### Get User Profile
```bash
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 📁 File Upload Testing

### Upload a Single File
```bash
curl -X POST http://localhost:3000/api/files/upload \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -F "file=@path/to/your/file.txt"
```

### Get User's Files
```bash
curl -X GET http://localhost:3000/api/files \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Download a File
```bash
curl -X GET http://localhost:3000/api/files/1/download \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  --output downloaded_file.txt
```

## 👑 Admin Features Testing

First, create an admin user:

### Create Admin User
```bash
node make-admin.js
```

Then login as admin and test admin endpoints:

### Get System Statistics
```bash
curl -X GET http://localhost:3000/api/admin/stats \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE"
```

### Get Online Users
```bash
curl -X GET http://localhost:3000/api/admin/users/online \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE"
```

### Send System Announcement
```bash
curl -X POST http://localhost:3000/api/admin/broadcast \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "System maintenance in 1 hour",
    "type": "warning"
  }'
```

## 🔌 WebSocket Testing

### Browser Console Test
Open browser console at http://localhost:3000 and run:

```javascript
// Connect to WebSocket
const socket = io('http://localhost:3000', {
  auth: { token: 'YOUR_JWT_TOKEN_HERE' }
});

// Listen for notifications
socket.on('notification', (data) => {
  console.log('Notification:', data);
});

// Listen for system announcements
socket.on('system_announcement', (data) => {
  console.log('System Announcement:', data);
});

// Send a private message
socket.emit('private_message', {
  recipientId: 2,
  message: 'Hello from WebSocket!'
});
```

## 🗄️ Database Migrations

### Run Migrations
```bash
npm run migrate
```

### Create New Migration
```bash
node scripts/migrate.js create "add_user_preferences"
```

## 📊 Monitoring & Logs

### View Application Logs
```bash
curl -X GET http://localhost:3000/api/admin/logs \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE"
```

### Check Job Queue Stats
```bash
curl -X GET http://localhost:3000/api/admin/jobs/stats \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE"
```

## 🧪 Running Tests

### Run All Tests
```bash
npm test
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

## 🎯 What to Try Next

1. **Explore Swagger UI**: Visit http://localhost:3000/api-docs and try all endpoints
2. **Test File Uploads**: Upload different file types and sizes
3. **WebSocket Chat**: Build a simple chat interface using WebSockets
4. **Admin Dashboard**: Create a simple admin panel using the admin APIs
5. **Email Testing**: Configure email settings and test notifications
6. **Performance Testing**: Use tools like Postman or Artillery to load test

## 🔧 Development Commands

```bash
# Start development server with auto-reload
npm run dev

# Run database migrations
npm run migrate

# Create new migration
node scripts/migrate.js create "migration_name"

# Create admin user
node make-admin.js

# Run tests
npm test
```

## 🚨 Troubleshooting

### Common Issues:

1. **Port 3000 in use**: Kill existing process or change PORT in .env
2. **Redis warnings**: Install Redis or ignore (caching will be disabled)
3. **Email errors**: Configure EMAIL_* variables in .env for production
4. **File upload errors**: Check file permissions in uploads/ directory

### Log Files:
- `logs/combined.log` - All application logs
- `logs/error.log` - Error logs only

## 🎉 Success!

Your enhanced Node.js API now includes:

✅ **Real-time WebSocket communication**  
✅ **File upload and management**  
✅ **Advanced caching (Redis optional)**  
✅ **Background job processing**  
✅ **Email notifications**  
✅ **Advanced logging**  
✅ **Database migrations**  
✅ **Scheduled tasks**  
✅ **Interactive API documentation**  
✅ **Admin monitoring dashboard**  

**Next Steps**: Read the `ADVANCED_NODEJS_GUIDE.md` to understand the implementation details and learn advanced Node.js concepts!

Happy coding! 🚀