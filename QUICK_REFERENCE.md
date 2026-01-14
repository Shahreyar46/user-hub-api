# 🚀 Quick Reference Guide

## File Purposes

| File | Purpose |
|------|---------|
| `index.js` | Main server file - starts Express server |
| `database.js` | SQLite database connection and table creation |
| `routes/userRoutes.js` | Defines API endpoints (URLs) |
| `controllers/userController.js` | Business logic for CRUD operations |
| `middleware/auth.js` | Authentication and logging middleware |
| `public/index.html` | Frontend HTML page |
| `public/style.css` | Frontend styling |
| `public/app.js` | Frontend JavaScript (API calls) |

---

## Request Flow Diagram

```
Browser
   ↓
   ↓ HTTP Request (GET /api/users)
   ↓
index.js (Express Server)
   ↓
   ↓ Middleware (express.json, express.static)
   ↓
routes/userRoutes.js
   ↓
   ↓ Middleware (auth, logger)
   ↓
controllers/userController.js
   ↓
   ↓ SQL Query
   ↓
database.js (SQLite)
   ↓
   ↓ Response (JSON)
   ↓
Browser (Display data)
```

---

## Important Code Patterns

### 1. Creating a Route
```javascript
// In routes/userRoutes.js
router.METHOD(PATH, MIDDLEWARE, CONTROLLER);

// Example:
router.get("/", auth, getAllUsers);
```

### 2. Creating a Controller
```javascript
// In controllers/userController.js
const functionName = (req, res) => {
  // Get data from request
  const data = req.body;
  
  // Do something with database
  db.run("SQL QUERY", [params], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
};
```

### 3. Creating Middleware
```javascript
// In middleware/auth.js
const middlewareName = (req, res, next) => {
  // Check something
  if (condition) {
    next(); // Continue to next middleware/route
  } else {
    res.status(401).json({ error: "Unauthorized" });
  }
};
```

### 4. Database Queries

**Get all rows:**
```javascript
db.all("SELECT * FROM users", [], (err, rows) => {
  // rows is an array of objects
});
```

**Get one row:**
```javascript
db.get("SELECT * FROM users WHERE id = ?", [id], (err, row) => {
  // row is a single object
});
```

**Insert/Update/Delete:**
```javascript
db.run("INSERT INTO users (name, email) VALUES (?, ?)", [name, email], function(err) {
  // this.lastID = ID of inserted row
  // this.changes = number of affected rows
});
```

### 5. Frontend API Call
```javascript
// In public/app.js
const response = await fetch('/api/users', {
  method: 'POST',
  headers: {
    'Authorization': '12345',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ name: "John", email: "john@example.com" })
});

const result = await response.json();
```

---

## Common Tasks

### Add a New Field to Users

**1. Update database.js:**
```javascript
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,  // ← Add this
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

**2. Update controller (createUser):**
```javascript
const { name, email, phone } = req.body;
db.run("INSERT INTO users (name, email, phone) VALUES (?, ?, ?)", 
       [name, email, phone], ...);
```

**3. Update frontend form:**
```html
<input type="tel" id="phone" placeholder="Enter phone">
```

**4. Update frontend JavaScript:**
```javascript
const phone = document.getElementById('phone').value;
body: JSON.stringify({ name, email, phone })
```

---

### Add a New Route

**1. Create controller function:**
```javascript
// In controllers/userController.js
const searchUsers = (req, res) => {
  const { query } = req.query; // Get ?query=something from URL
  db.all("SELECT * FROM users WHERE name LIKE ?", [`%${query}%`], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, data: rows });
  });
};

// Export it
module.exports = { ..., searchUsers };
```

**2. Add route:**
```javascript
// In routes/userRoutes.js
const { ..., searchUsers } = require("../controllers/userController");

router.get("/search", auth, searchUsers);
```

**3. Test it:**
```
GET /api/users/search?query=john
```

---

## Debugging Tips

### 1. Check Server Logs
Look at terminal where server is running - it shows:
- Requests received
- Database operations
- Errors

### 2. Add console.log()
```javascript
console.log("Request body:", req.body);
console.log("User ID:", id);
console.log("Database result:", rows);
```

### 3. Check Browser DevTools
- **Console tab**: JavaScript errors
- **Network tab**: API requests/responses
- **Application tab**: View local storage, cookies

### 4. Test API with cURL
```bash
curl -v -H "Authorization: 12345" http://localhost:3000/api/users
```
The `-v` flag shows detailed request/response info.

---

## Common Errors & Solutions

### "Cannot GET /api/users"
- Check if route is defined in `routes/userRoutes.js`
- Check if route is mounted in `index.js`
- Check URL spelling

### "Unauthorized" (401)
- Check if Authorization header is sent
- Check if token matches in middleware

### "User not found" (404)
- Check if ID exists in database
- Check if ID is correct in URL

### "Email already exists" (409)
- Email must be unique
- Use different email or update existing user

### "SQLITE_BUSY: database is locked"
- Close other connections to database
- Restart server

---

## SQL Cheat Sheet

```sql
-- Select all users
SELECT * FROM users;

-- Select specific columns
SELECT id, name FROM users;

-- Filter results
SELECT * FROM users WHERE email = 'john@example.com';

-- Order results
SELECT * FROM users ORDER BY created_at DESC;

-- Limit results
SELECT * FROM users LIMIT 10;

-- Count users
SELECT COUNT(*) FROM users;

-- Search with LIKE
SELECT * FROM users WHERE name LIKE '%john%';

-- Insert user
INSERT INTO users (name, email) VALUES ('John', 'john@example.com');

-- Update user
UPDATE users SET name = 'Jane' WHERE id = 1;

-- Delete user
DELETE FROM users WHERE id = 1;
```

---

## Express.js Cheat Sheet

```javascript
// Create app
const app = express();

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Routes
app.get('/path', (req, res) => { });
app.post('/path', (req, res) => { });
app.put('/path/:id', (req, res) => { });
app.delete('/path/:id', (req, res) => { });

// Get data from request
req.body        // POST/PUT data
req.params.id   // URL parameters
req.query.name  // Query string (?name=value)
req.headers     // HTTP headers

// Send response
res.json({ data: 'value' });
res.status(404).json({ error: 'Not found' });
res.send('Text response');

// Start server
app.listen(3000, () => console.log('Server running'));
```

---

## HTTP Status Codes Quick Reference

| Code | Meaning | When to Use |
|------|---------|-------------|
| 200 | OK | Successful GET, PUT, DELETE |
| 201 | Created | Successful POST (created resource) |
| 400 | Bad Request | Invalid data from client |
| 401 | Unauthorized | Missing/invalid authentication |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate data (e.g., email exists) |
| 500 | Server Error | Database or server error |

---

## Testing Checklist

When testing your API:

- [ ] Can create a user?
- [ ] Can get all users?
- [ ] Can get single user by ID?
- [ ] Can update a user?
- [ ] Can delete a user?
- [ ] Does auth middleware block requests without token?
- [ ] Does validation catch missing fields?
- [ ] Does validation catch invalid email?
- [ ] Does it prevent duplicate emails?
- [ ] Does frontend display users correctly?
- [ ] Does frontend form work?
- [ ] Does edit button populate form?
- [ ] Does delete button work?

---

## Useful npm Commands

```bash
# Install dependencies
npm install

# Install a new package
npm install package-name

# Start server
npm start

# Check installed packages
npm list

# Update packages
npm update

# Remove a package
npm uninstall package-name
```

---

## Next Features to Add (Practice Ideas)

1. **Pagination**: Show 10 users per page
2. **Search**: Search users by name or email
3. **Sorting**: Sort by name, email, or date
4. **Validation**: Use express-validator library
5. **File Upload**: Add profile picture
6. **Relationships**: Add posts table linked to users
7. **Authentication**: Implement JWT tokens
8. **Password**: Add password field with hashing
9. **Email**: Send welcome email on signup
10. **Testing**: Add unit tests with Jest

---

**Keep this file handy while coding! 📌**
