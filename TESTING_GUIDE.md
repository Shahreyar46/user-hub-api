# Testing Guide

## 🧪 Testing Your API

### Option 1: Using the Web Interface (Easiest)

1. **Open Browser**
   ```
   http://localhost:3000
   ```

2. **Register a New User**
   - Click "Register here"
   - Fill in: Name, Email, Password
   - Click "Register"
   - You'll be automatically logged in

3. **Test Features**
   - View users list
   - Click "Profile" to see your info
   - Change your password
   - Logout and login again

4. **Test Admin Features**
   - Make yourself admin (see below)
   - Login again
   - Add new users
   - Edit users
   - Delete users

### Option 2: Using cURL (Command Line)

#### 1. Register
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"password123\"}"
```

#### 2. Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"test@example.com\",\"password\":\"password123\"}"
```

Save the token from response!

#### 3. Get Profile
```bash
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### 4. Get All Users
```bash
curl -X GET http://localhost:3000/api/users \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Option 3: Using PowerShell (Windows)

#### Register
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/auth/register" `
  -Method Post -ContentType "application/json" `
  -Body '{"name":"Test User","email":"test@example.com","password":"password123"}'
```

#### Login and Save Token
```powershell
$response = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" `
  -Method Post -ContentType "application/json" `
  -Body '{"email":"test@example.com","password":"password123"}'

$token = $response.data.token
Write-Host "Token: $token"
```

#### Get Users
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/users" `
  -Headers @{"Authorization"="Bearer $token"}
```

## 🔧 Creating an Admin User

### Method 1: Using SQLite Command Line
```bash
sqlite3 users.db
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
.quit
```

### Method 2: Using DB Browser for SQLite
1. Download DB Browser: https://sqlitebrowser.org/
2. Open `users.db`
3. Browse Data → users table
4. Find your user
5. Change role from 'user' to 'admin'
6. Write Changes

## ✅ Test Checklist

### Authentication Tests
- [ ] Register new user
- [ ] Login with correct credentials
- [ ] Login with wrong password (should fail)
- [ ] Access protected route without token (should fail)
- [ ] Access protected route with token (should work)
- [ ] Token expiration (wait 7 days or change JWT_EXPIRE)

### User Tests
- [ ] View all users
- [ ] View single user by ID
- [ ] View non-existent user (should return 404)

### Profile Tests
- [ ] Get own profile
- [ ] Change password with correct current password
- [ ] Change password with wrong current password (should fail)

### Admin Tests
- [ ] Create new user (as admin)
- [ ] Update user (as admin)
- [ ] Delete user (as admin)
- [ ] Try admin actions as regular user (should fail)

### Security Tests
- [ ] Try SQL injection in email field
- [ ] Try XSS in name field
- [ ] Make 101 requests quickly (should hit rate limit)
- [ ] Use expired token (should fail)
- [ ] Use invalid token (should fail)

## 🐛 Common Issues

### Issue: "Unauthorized" error
**Solution**: Make sure you're including the token in Authorization header

### Issue: "Token expired"
**Solution**: Login again to get a new token

### Issue: "Email already registered"
**Solution**: Use a different email or delete the existing user

### Issue: "Admin access required"
**Solution**: Make sure your user has admin role in database

### Issue: Rate limit error
**Solution**: Wait 15 minutes or restart server

## 📊 Expected Responses

### Successful Registration
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": 1,
      "name": "Test User",
      "email": "test@example.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Failed Login
```json
{
  "success": false,
  "error": "Invalid credentials"
}
```

### Unauthorized Access
```json
{
  "success": false,
  "error": "Unauthorized",
  "message": "No token provided. Please login first."
}
```

---

Happy Testing! 🎉
