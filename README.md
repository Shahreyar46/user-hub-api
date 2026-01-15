# User Hub API - Professional Edition

A professional Node.js REST API with JWT authentication, role-based access control, and comprehensive security features.

## Features

✅ **JWT Authentication** - Secure token-based authentication  
✅ **Password Hashing** - Bcrypt password encryption  
✅ **Role-Based Access Control** - User and Admin roles  
✅ **Rate Limiting** - Prevent API abuse  
✅ **Security Headers** - Helmet.js protection  
✅ **CORS Support** - Cross-origin resource sharing  
✅ **Input Validation** - Email and password validation  
✅ **Error Handling** - Centralized error middleware  
✅ **SQLite Database** - Lightweight and portable  
✅ **Environment Variables** - Secure configuration  

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Create a `.env` file in the root directory:
```env
PORT=3000
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
DB_PATH=./users.db
BCRYPT_ROUNDS=10
```

**Important:** Change `JWT_SECRET` to a strong random string in production!

### 3. Start Server
```bash
npm start
```

Server will run at `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile (protected)
- `PUT /api/auth/password` - Update password (protected)

### User Management
- `GET /api/users` - Get all users (protected)
- `GET /api/users/:id` - Get user by ID (protected)
- `POST /api/users` - Create user (admin only)
- `PUT /api/users/:id` - Update user (admin only)
- `DELETE /api/users/:id` - Delete user (admin only)

## Testing the API

### 1. Register a New User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"password123"}'
```

### 2. Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'
```

Save the token from the response!

### 3. Get All Users (with token)
```bash
curl -X GET http://localhost:3000/api/users \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### 4. Get Your Profile
```bash
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Project Structure

```
user-hub-api/
├── controllers/
│   ├── authController.js      # Authentication logic
│   └── userController.js      # User CRUD operations
├── middleware/
│   ├── auth.js                # Legacy auth & logger
│   └── jwtAuth.js             # JWT authentication
├── routes/
│   ├── authRoutes.js          # Auth endpoints
│   └── userRoutes.js          # User endpoints
├── utils/
│   └── validators.js          # Input validation
├── public/
│   ├── index.html             # Frontend UI
│   ├── app.js                 # Frontend logic
│   └── style.css              # Styles
├── database.js                # Database setup
├── index.js                   # Main server file
├── .env                       # Environment variables (not in git)
├── .env.example               # Example env file
└── package.json               # Dependencies
```

## Security Features

1. **JWT Tokens** - Expire after 7 days (configurable)
2. **Password Hashing** - Bcrypt with 10 rounds
3. **Rate Limiting** - 100 requests per 15 minutes per IP
4. **Helmet** - Sets secure HTTP headers
5. **CORS** - Configurable cross-origin access
6. **Input Validation** - Email format and password strength
7. **SQL Injection Protection** - Parameterized queries
8. **Role-Based Access** - Admin-only endpoints

## Database Schema

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT DEFAULT 'user',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## Creating an Admin User

By default, all registered users have the "user" role. To create an admin:

1. Register a normal user
2. Manually update the database:
```bash
sqlite3 users.db
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
.quit
```

Or use a database GUI tool like DB Browser for SQLite.

## Documentation

- [API Documentation](./API_DOCUMENTATION.md) - Complete API reference
- [Architecture](./ARCHITECTURE.md) - System architecture
- [Tutorial](./TUTORIAL.md) - Step-by-step guide

## Technologies Used

- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **SQLite3** - Database
- **JWT** - Authentication tokens
- **Bcrypt** - Password hashing
- **Helmet** - Security headers
- **CORS** - Cross-origin support
- **Express Rate Limit** - Rate limiting

## Development

### Install Dependencies
```bash
npm install
```

### Run in Development Mode
```bash
npm run dev
```

### Environment Variables
See `.env.example` for all available options.

## Production Deployment

1. Set `NODE_ENV=production` in `.env`
2. Change `JWT_SECRET` to a strong random string
3. Configure `CORS_ORIGIN` to your frontend domain
4. Use a process manager like PM2:
```bash
npm install -g pm2
pm2 start index.js --name user-hub-api
```

## License

ISC

## Contributing

Feel free to submit issues and pull requests!

---

Built with ❤️ for learning Node.js and REST APIs
