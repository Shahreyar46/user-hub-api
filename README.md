# 👥 User Management System - Node.js Learning Project

A complete beginner-friendly project to learn Node.js, Express, SQLite, REST API, and frontend development.

## 📚 What You'll Learn

- **Node.js & Express**: Building a web server
- **REST API**: Creating API endpoints (GET, POST, PUT, DELETE)
- **SQLite Database**: Storing and managing data
- **Middleware**: Authentication and logging
- **Controllers**: Organizing business logic
- **Routes**: Mapping URLs to functions
- **Frontend**: HTML, CSS, JavaScript
- **CRUD Operations**: Create, Read, Update, Delete

---

## 📁 Project Structure

```
project/
│
├── controllers/
│   └── userController.js    # Business logic for user operations
│
├── middleware/
│   └── auth.js              # Authentication middleware
│
├── routes/
│   └── userRoutes.js        # API route definitions
│
├── public/                  # Frontend files
│   ├── index.html          # Main HTML page
│   ├── style.css           # Styling
│   └── app.js              # Frontend JavaScript
│
├── database.js             # SQLite database setup
├── index.js                # Main server file (entry point)
├── package.json            # Project dependencies
└── users.db                # SQLite database file (created automatically)
```

---

## 🚀 How to Run

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Server
```bash
npm start
```

### 3. Open in Browser
```
http://localhost:3000
```

---

## 🔑 Key Concepts Explained

### 1. **What is REST API?**
REST (Representational State Transfer) is a way to build APIs using HTTP methods:

- **GET** → Read/Retrieve data
- **POST** → Create new data
- **PUT** → Update existing data
- **DELETE** → Remove data

**Example:**
- `GET /api/users` → Get all users
- `POST /api/users` → Create a new user
- `PUT /api/users/5` → Update user with ID 5
- `DELETE /api/users/5` → Delete user with ID 5

---

### 2. **What is Middleware?**
Middleware is code that runs **before** your route handlers.

**Think of it like a security checkpoint:**
```
Request → Middleware (checks) → Route Handler (if allowed)
```

**Example in this project:**
- `auth` middleware checks if request has valid authorization token
- `logger` middleware logs every request

**Code flow:**
```javascript
router.get("/users", auth, getAllUsers);
                     ↑         ↑
                middleware   controller
```

---

### 3. **What are Controllers?**
Controllers contain the **business logic** for handling requests.

They:
- Interact with the database
- Process data
- Send responses

**Example:**
```javascript
const getAllUsers = (req, res) => {
  db.all("SELECT * FROM users", (err, rows) => {
    res.json(rows); // Send users as JSON
  });
};
```

---

### 4. **What are Routes?**
Routes map **URLs** to **controller functions**.

**Example:**
```javascript
router.get("/", getAllUsers);
// When someone visits GET /api/users
// → getAllUsers() function runs
```

---

### 5. **Request & Response Objects**

**Request (req):**
- `req.body` → Data sent in request body (POST/PUT)
- `req.params` → URL parameters (e.g., `/users/:id`)
- `req.headers` → HTTP headers (e.g., Authorization)

**Response (res):**
- `res.json()` → Send JSON response
- `res.status()` → Set HTTP status code
- `res.send()` → Send text response

---

## 🔧 API Endpoints

All endpoints require `Authorization: 12345` header.

### Get All Users
```bash
GET /api/users
```

**Response:**
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "created_at": "2024-01-15 10:30:00"
    }
  ]
}
```

---

### Get Single User
```bash
GET /api/users/:id
```

**Example:** `GET /api/users/1`

---

### Create User
```bash
POST /api/users
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

---

### Update User
```bash
PUT /api/users/:id
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@example.com"
}
```

---

### Delete User
```bash
DELETE /api/users/:id
```

**Example:** `DELETE /api/users/1`

---

## 🧪 Testing with cURL

### Get all users:
```bash
curl -H "Authorization: 12345" http://localhost:3000/api/users
```

### Create a user:
```bash
curl -X POST -H "Authorization: 12345" -H "Content-Type: application/json" -d "{\"name\":\"John\",\"email\":\"john@example.com\"}" http://localhost:3000/api/users
```

### Update a user:
```bash
curl -X PUT -H "Authorization: 12345" -H "Content-Type: application/json" -d "{\"name\":\"Jane\",\"email\":\"jane@example.com\"}" http://localhost:3000/api/users/1
```

### Delete a user:
```bash
curl -X DELETE -H "Authorization: 12345" http://localhost:3000/api/users/1
```

---

## 💾 Database Schema

**Table: users**

| Column     | Type    | Description                    |
|------------|---------|--------------------------------|
| id         | INTEGER | Primary key (auto-increment)   |
| name       | TEXT    | User's name (required)         |
| email      | TEXT    | User's email (unique, required)|
| created_at | DATETIME| Timestamp (automatic)          |

---

## 🎨 Frontend Features

The frontend (`public/index.html`) provides:

1. **Add User Form** - Create new users
2. **Users Table** - View all users
3. **Edit Button** - Update existing users
4. **Delete Button** - Remove users
5. **Real-time Updates** - Automatically refreshes after operations

---

## 🔐 Authentication

This project uses a **simple token-based authentication** for learning purposes.

**How it works:**
1. Frontend sends `Authorization: 12345` header with every request
2. Middleware checks if token matches
3. If valid → Allow request
4. If invalid → Return 401 Unauthorized

**In production, use:**
- JWT (JSON Web Tokens)
- OAuth
- Session-based authentication

---

## 📝 Common HTTP Status Codes

- **200 OK** - Request successful
- **201 Created** - Resource created successfully
- **400 Bad Request** - Invalid data sent
- **401 Unauthorized** - Missing/invalid authentication
- **404 Not Found** - Resource doesn't exist
- **409 Conflict** - Duplicate data (e.g., email already exists)
- **500 Internal Server Error** - Server error

---

## 🐛 Troubleshooting

### Port already in use
```bash
# Kill process on port 3000 (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Database locked
- Close the server and restart
- Delete `users.db` file and restart (will recreate)

### CORS errors
- This project doesn't need CORS (frontend and backend on same server)
- If needed, install: `npm install cors`

---

## 🎯 Next Steps to Learn More

1. **Add more fields** - Add phone, address, age to users
2. **Add validation** - Use a library like `joi` or `express-validator`
3. **Add pagination** - Limit results per page
4. **Add search** - Search users by name/email
5. **Add authentication** - Implement JWT tokens
6. **Add relationships** - Create posts/comments linked to users
7. **Use MongoDB** - Try a NoSQL database
8. **Deploy** - Host on Heroku, Vercel, or Railway

---

## 📖 Resources

- [Express.js Documentation](https://expressjs.com/)
- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [MDN Web Docs - HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP)
- [REST API Tutorial](https://restfulapi.net/)

---

## 🤝 Understanding the Flow

### Creating a User (Step by Step):

1. **User fills form** on frontend (index.html)
2. **JavaScript sends POST request** (app.js)
   ```javascript
   fetch('/api/users', {
     method: 'POST',
     body: JSON.stringify({ name, email })
   })
   ```
3. **Express receives request** (index.js)
4. **Middleware checks auth** (middleware/auth.js)
5. **Route matches** (routes/userRoutes.js)
   ```javascript
   router.post("/", auth, createUser);
   ```
6. **Controller processes** (controllers/userController.js)
   ```javascript
   db.run("INSERT INTO users...", [name, email])
   ```
7. **Database saves data** (database.js)
8. **Response sent back** to frontend
9. **Frontend updates UI** with new user

---

## 💡 Tips for Beginners

1. **Read the comments** - Every file has detailed explanations
2. **Use console.log()** - Add logs to see what's happening
3. **Test with browser** - Use the frontend interface
4. **Check terminal** - Server logs show requests and errors
5. **Use browser DevTools** - Network tab shows API calls
6. **Experiment** - Change code and see what happens!

---

## 📄 License

This is a learning project. Feel free to use and modify as needed!

---

**Happy Learning! 🚀**
