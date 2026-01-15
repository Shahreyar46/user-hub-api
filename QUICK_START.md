# Quick Start Guide

## 🚀 Getting Started in 3 Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Server
```bash
npm start
```

### 3. Open Your Browser
Navigate to: `http://localhost:3000`

## 🔐 First Time Setup

1. **Register an Account**
   - Click "Register here" on the login page
   - Enter your name, email, and password (min 6 characters)
   - You'll be automatically logged in

2. **Explore the Dashboard**
   - View all users in the system
   - Check your profile
   - Change your password

3. **Create Admin User** (Optional)
   - Stop the server
   - Run: `sqlite3 users.db`
   - Execute: `UPDATE users SET role = 'admin' WHERE email = 'your@email.com';`
   - Type: `.quit`
   - Restart server

## 🎯 Features

- ✅ JWT Authentication
- ✅ User Registration & Login
- ✅ Profile Management
- ✅ Password Change
- ✅ User CRUD (Admin only)
- ✅ Role-Based Access Control

## 📝 Testing

Open `http://localhost:3000` and:
1. Register a new account
2. Login with your credentials
3. View users list
4. Update your profile
5. Change your password

## 🔧 Configuration

Edit `.env` file to customize:
- `PORT` - Server port (default: 3000)
- `JWT_SECRET` - Secret key for JWT tokens
- `JWT_EXPIRE` - Token expiration time (default: 7d)

## 📚 Documentation

- [API Documentation](./API_DOCUMENTATION.md)
- [README](./README.md)
