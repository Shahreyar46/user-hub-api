# 🎯 Cheat Sheet - Quick Commands & Code

## 🚀 Quick Commands

```bash
# Start server
npm start

# Stop server
Ctrl + C

# Install dependencies
npm install

# Install new package
npm install package-name

# Check versions
node --version
npm --version
```

---

## 🔌 API Testing (cURL)

```bash
# Get all users
curl -H "Authorization: 12345" http://localhost:3000/api/users

# Get user by ID
curl -H "Authorization: 12345" http://localhost:3000/api/users/1

# Create user
curl -X POST -H "Authorization: 12345" -H "Content-Type: application/json" -d "{\"name\":\"John Doe\",\"email\":\"john@example.com\"}" http://localhost:3000/api/users

# Update user
curl -X PUT -H "Authorization: 12345" -H "Content-Type: application/json" -d "{\"name\":\"Jane Doe\",\"email\":\"jane@example.com\"}" http://localhost:3000/api/users/1

# Delete user
curl -X DELETE -H "Authorization: 12345" http://localhost:3000/api/users/1
```

---

## 📝 Common Code Patterns

### Create a Route
```javascript
// In routes/userRoutes.js
router.METHOD('/path', middleware, controllerFunction);

// Examples:
router.get('/', auth, getAllUsers);
router.post('/', auth, createUser);
router.put('/:id', auth, updateUser);
router.delete('/:id', auth, deleteUser);
```

### Create a Controller
```javascript
// In controllers/userController.js
const functionName = (req, res) => {
  // Get data
  const { field } = req.body;
  const { id } = req.params;
  
  // Validate
  if (!field) {
    return res.status(400).json({ error: 'Field required' });
  }
  
  // Database operation
  db.run('SQL QUERY', [params], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ success: true, data: {...} });
  });
};
```

### Create Middleware
```javascript
// In middleware/auth.js
const middlewareName = (req, res, next) => {
  // Check something
  if (condition) {
    next(); // Continue
  } else {
    res.status(401).json({ error: 'Unauthorized' });
  }
};
```

### Database Queries
```javascript
// Get all rows
db.all('SELECT * FROM users', [], (err, rows) => {
  // rows is array
});

// Get one row
db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
  // row is object
});

// Insert/Update/Delete
db.run('INSERT INTO users (name, email) VALUES (?, ?)', [name, email], function(err) {
  // this.lastID = new ID
  // this.changes = affected rows
});
```

### Frontend API Call
```javascript
// In public/app.js
const response = await fetch('/api/users', {
  method: 'POST',
  headers: {
    'Authorization': '12345',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ name, email })
});

const result = await response.json();
```

---

## 🗄️ SQL Quick Reference

```sql
-- Select all
SELECT * FROM users;

-- Select specific columns
SELECT id, name FROM users;

-- Filter
SELECT * FROM users WHERE email = 'john@example.com';

-- Order
SELECT * FROM users ORDER BY created_at DESC;

-- Limit
SELECT * FROM users LIMIT 10;

-- Count
SELECT COUNT(*) FROM users;

-- Search
SELECT * FROM users WHERE name LIKE '%john%';

-- Insert
INSERT INTO users (name, email) VALUES ('John', 'john@example.com');

-- Update
UPDATE users SET name = 'Jane' WHERE id = 1;

-- Delete
DELETE FROM users WHERE id = 1;

-- Delete all (careful!)
DELETE FROM users;
```

---

## 🌐 HTTP Status Codes

```
200 OK                  - Success (GET, PUT, DELETE)
201 Created             - Success (POST)
400 Bad Request         - Invalid data
401 Unauthorized        - Missing/invalid auth
404 Not Found           - Resource doesn't exist
409 Conflict            - Duplicate data
500 Internal Error      - Server error
```

---

## 🎨 Express.js Quick Reference

```javascript
// Create app
const express = require('express');
const app = express();

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Routes
app.get('/path', (req, res) => {});
app.post('/path', (req, res) => {});
app.put('/path/:id', (req, res) => {});
app.delete('/path/:id', (req, res) => {});

// Request data
req.body        // POST/PUT data
req.params.id   // URL parameters
req.query.name  // Query string (?name=value)
req.headers     // HTTP headers

// Send response
res.json({ data: 'value' });
res.status(404).json({ error: 'Not found' });
res.send('Text');

// Start server
app.listen(3000, () => console.log('Running'));
```

---

## 🔧 Debugging Commands

```javascript
// Add console.log() anywhere
console.log('Value:', variable);
console.log('Request body:', req.body);
console.log('Database result:', rows);

// Check type
console.log(typeof variable);

// Check if exists
console.log('Exists?', variable !== undefined);

// Pretty print object
console.log(JSON.stringify(object, null, 2));
```

---

## 🐛 Troubleshooting

```bash
# Port already in use
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Clear npm cache
npm cache clean --force

# Reinstall dependencies
rmdir /s /q node_modules
del package-lock.json
npm install

# Check for errors
npm run start
```

---

## 📂 File Purposes

```
index.js              → Main server, entry point
database.js           → Database connection
routes/userRoutes.js  → API endpoints
controllers/          → Business logic
middleware/auth.js    → Authentication
public/index.html     → Frontend UI
public/app.js         → Frontend logic
public/style.css      → Styling
```

---

## 🎯 Common Tasks

### Add New Field
1. Update database.js (table schema)
2. Update controller (add field to queries)
3. Update frontend HTML (add input)
4. Update frontend JS (include in API calls)
5. Restart server

### Add New Route
1. Create controller function
2. Export controller function
3. Import in routes file
4. Add route definition
5. Test with cURL or browser

### Change Port
```javascript
// In index.js
const PORT = 5000; // Change from 3000
app.listen(PORT, () => {
  console.log(`Server on port ${PORT}`);
});
```

### Add Validation
```javascript
// In controller
if (!email.includes('@')) {
  return res.status(400).json({ 
    error: 'Invalid email format' 
  });
}
```

---

## 🔐 Security Checklist

- [ ] Use parameterized queries (?)
- [ ] Validate all input
- [ ] Sanitize user data
- [ ] Use HTTPS in production
- [ ] Don't expose error details
- [ ] Use environment variables for secrets
- [ ] Implement rate limiting
- [ ] Use helmet.js for headers

---

## 📊 Project Structure

```
Request Flow:
Browser → index.js → middleware → routes → controller → database

Response Flow:
database → controller → routes → middleware → index.js → Browser
```

---

## 💡 Quick Tips

1. **Always validate input** before database operations
2. **Use try-catch** for async operations
3. **Check terminal** for server logs
4. **Use browser DevTools** (F12) for frontend debugging
5. **Read error messages** carefully
6. **Test one thing** at a time
7. **Commit often** if using Git
8. **Comment your code** for future you

---

## 🎓 Learning Resources

```
MDN Web Docs        → https://developer.mozilla.org
Express.js Docs     → https://expressjs.com
Node.js Docs        → https://nodejs.org/docs
SQLite Docs         → https://sqlite.org/docs.html
REST API Tutorial   → https://restfulapi.net
```

---

## 🚀 Quick Start Reminder

```bash
1. npm install
2. npm start
3. Open http://localhost:3000
```

---

**Keep this file handy while coding! 📌**
