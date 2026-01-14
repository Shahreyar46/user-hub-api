# 🏗️ Project Architecture

## Visual Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         BROWSER                              │
│  ┌────────────────────────────────────────────────────┐     │
│  │  Frontend (public/)                                 │     │
│  │  - index.html (User Interface)                      │     │
│  │  - style.css (Styling)                              │     │
│  │  - app.js (JavaScript Logic)                        │     │
│  └────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            ↕ HTTP Requests
┌─────────────────────────────────────────────────────────────┐
│                    EXPRESS SERVER                            │
│  ┌────────────────────────────────────────────────────┐     │
│  │  index.js (Main Entry Point)                        │     │
│  │  - Creates Express app                              │     │
│  │  - Sets up middleware                               │     │
│  │  - Mounts routes                                    │     │
│  │  - Starts server on port 3000                       │     │
│  └────────────────────────────────────────────────────┘     │
│                            ↓                                 │
│  ┌────────────────────────────────────────────────────┐     │
│  │  Middleware (middleware/)                           │     │
│  │  - auth.js (Check authorization)                    │     │
│  │  - logger.js (Log requests)                         │     │
│  └────────────────────────────────────────────────────┘     │
│                            ↓                                 │
│  ┌────────────────────────────────────────────────────┐     │
│  │  Routes (routes/)                                   │     │
│  │  - userRoutes.js (Define API endpoints)            │     │
│  │    GET    /api/users     → getAllUsers()           │     │
│  │    GET    /api/users/:id → getUserById()           │     │
│  │    POST   /api/users     → createUser()            │     │
│  │    PUT    /api/users/:id → updateUser()            │     │
│  │    DELETE /api/users/:id → deleteUser()            │     │
│  └────────────────────────────────────────────────────┘     │
│                            ↓                                 │
│  ┌────────────────────────────────────────────────────┐     │
│  │  Controllers (controllers/)                         │     │
│  │  - userController.js (Business Logic)              │     │
│  │    • Validate data                                  │     │
│  │    • Process requests                               │     │
│  │    • Interact with database                         │     │
│  │    • Send responses                                 │     │
│  └────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            ↕ SQL Queries
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE LAYER                            │
│  ┌────────────────────────────────────────────────────┐     │
│  │  database.js (SQLite Connection)                    │     │
│  │  - Creates/connects to users.db                     │     │
│  │  - Creates users table                              │     │
│  └────────────────────────────────────────────────────┘     │
│                            ↓                                 │
│  ┌────────────────────────────────────────────────────┐     │
│  │  users.db (SQLite Database File)                    │     │
│  │  ┌──────────────────────────────────────────┐      │     │
│  │  │  users table                              │      │     │
│  │  │  - id (INTEGER PRIMARY KEY)               │      │     │
│  │  │  - name (TEXT)                            │      │     │
│  │  │  - email (TEXT UNIQUE)                    │      │     │
│  │  │  - created_at (DATETIME)                  │      │     │
│  │  └──────────────────────────────────────────┘      │     │
│  └────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

---

## Request Flow (Creating a User)

```
1. USER ACTION
   └─> User fills form and clicks "Add User"

2. FRONTEND (public/app.js)
   └─> JavaScript collects form data
   └─> Sends POST request to /api/users
       Headers: { Authorization: "12345", Content-Type: "application/json" }
       Body: { name: "John", email: "john@example.com" }

3. EXPRESS SERVER (index.js)
   └─> Receives HTTP POST request
   └─> Parses JSON body (express.json middleware)
   └─> Routes to /api/users endpoint

4. MIDDLEWARE (middleware/auth.js)
   └─> Checks Authorization header
   └─> If valid (12345): calls next()
   └─> If invalid: returns 401 Unauthorized

5. ROUTES (routes/userRoutes.js)
   └─> Matches POST /api/users
   └─> Calls createUser() controller

6. CONTROLLER (controllers/userController.js)
   └─> Validates data (name and email present)
   └─> Checks email format
   └─> Prepares SQL query

7. DATABASE (database.js)
   └─> Executes INSERT query
   └─> Saves user to users.db
   └─> Returns new user ID

8. CONTROLLER (controllers/userController.js)
   └─> Receives database result
   └─> Formats response
   └─> Sends JSON: { success: true, data: {...} }

9. FRONTEND (public/app.js)
   └─> Receives response
   └─> Shows success message
   └─> Reloads user list
   └─> Updates UI

10. USER
    └─> Sees new user in table
```

---

## File Dependencies

```
index.js
├── requires express
├── requires database.js
├── requires routes/userRoutes.js
└── serves public/ folder

routes/userRoutes.js
├── requires express
├── requires middleware/auth.js
└── requires controllers/userController.js

controllers/userController.js
└── requires database.js

middleware/auth.js
└── (no dependencies)

database.js
└── requires sqlite3

public/app.js
└── (no dependencies, runs in browser)
```

---

## Data Flow Layers

```
┌─────────────────────────────────────────────┐
│  PRESENTATION LAYER (Frontend)              │
│  - HTML/CSS/JavaScript                      │
│  - User Interface                           │
│  - User Interactions                        │
└─────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────┐
│  ROUTING LAYER                              │
│  - Express Routes                           │
│  - URL Mapping                              │
│  - HTTP Methods                             │
└─────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────┐
│  MIDDLEWARE LAYER                           │
│  - Authentication                           │
│  - Logging                                  │
│  - Validation                               │
└─────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────┐
│  BUSINESS LOGIC LAYER (Controllers)         │
│  - Data Processing                          │
│  - Validation                               │
│  - Error Handling                           │
└─────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────┐
│  DATA ACCESS LAYER (Database)               │
│  - SQL Queries                              │
│  - Database Connection                      │
│  - Data Persistence                         │
└─────────────────────────────────────────────┘
```

---

## MVC Pattern (Model-View-Controller)

This project follows a simplified MVC architecture:

```
┌─────────────────────────────────────────────┐
│  VIEW (Frontend)                            │
│  - public/index.html                        │
│  - public/style.css                         │
│  - public/app.js                            │
│                                             │
│  What user sees and interacts with          │
└─────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────┐
│  CONTROLLER                                 │
│  - controllers/userController.js            │
│  - routes/userRoutes.js                     │
│                                             │
│  Handles requests and coordinates           │
│  between View and Model                     │
└─────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────┐
│  MODEL (Database)                           │
│  - database.js                              │
│  - users.db                                 │
│                                             │
│  Manages data and business rules            │
└─────────────────────────────────────────────┘
```

---

## HTTP Methods & CRUD Operations

```
┌──────────────┬──────────────┬─────────────────────────┐
│ HTTP Method  │ CRUD         │ Example                 │
├──────────────┼──────────────┼─────────────────────────┤
│ GET          │ READ         │ Get all users           │
│              │              │ Get user by ID          │
├──────────────┼──────────────┼─────────────────────────┤
│ POST         │ CREATE       │ Create new user         │
├──────────────┼──────────────┼─────────────────────────┤
│ PUT          │ UPDATE       │ Update entire user      │
├──────────────┼──────────────┼─────────────────────────┤
│ PATCH        │ UPDATE       │ Update part of user     │
├──────────────┼──────────────┼─────────────────────────┤
│ DELETE       │ DELETE       │ Delete user             │
└──────────────┴──────────────┴─────────────────────────┘
```

---

## Middleware Chain

```
Request
   ↓
express.json()          ← Parse JSON body
   ↓
express.urlencoded()    ← Parse form data
   ↓
express.static()        ← Serve static files
   ↓
logger()                ← Log request
   ↓
auth()                  ← Check authorization
   ↓
Controller              ← Handle request
   ↓
Response
```

---

## Error Handling Flow

```
┌─────────────────────────────────────────────┐
│  Request Received                           │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  Middleware Validation                      │
│  - Check auth token                         │
│  - If invalid → 401 Unauthorized            │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  Controller Validation                      │
│  - Check required fields                    │
│  - If missing → 400 Bad Request             │
│  - Check email format                       │
│  - If invalid → 400 Bad Request             │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  Database Operation                         │
│  - Execute SQL query                        │
│  - If duplicate email → 409 Conflict        │
│  - If not found → 404 Not Found             │
│  - If DB error → 500 Server Error           │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  Success Response                           │
│  - 200 OK (GET, PUT, DELETE)                │
│  - 201 Created (POST)                       │
└─────────────────────────────────────────────┘
```

---

## Database Schema

```
users table
┌──────────────┬──────────────┬─────────────┬──────────────┐
│ id           │ name         │ email       │ created_at   │
├──────────────┼──────────────┼─────────────┼──────────────┤
│ INTEGER      │ TEXT         │ TEXT        │ DATETIME     │
│ PRIMARY KEY  │ NOT NULL     │ NOT NULL    │ DEFAULT NOW  │
│ AUTOINCREMENT│              │ UNIQUE      │              │
├──────────────┼──────────────┼─────────────┼──────────────┤
│ 1            │ John Doe     │ john@ex.com │ 2024-01-15   │
│ 2            │ Jane Smith   │ jane@ex.com │ 2024-01-15   │
│ 3            │ Bob Johnson  │ bob@ex.com  │ 2024-01-16   │
└──────────────┴──────────────┴─────────────┴──────────────┘
```

---

## API Endpoint Structure

```
/api/users
├── GET    /              → getAllUsers()
├── GET    /:id           → getUserById()
├── POST   /              → createUser()
├── PUT    /:id           → updateUser()
└── DELETE /:id           → deleteUser()

Examples:
GET    /api/users         → Get all users
GET    /api/users/5       → Get user with ID 5
POST   /api/users         → Create new user
PUT    /api/users/5       → Update user with ID 5
DELETE /api/users/5       → Delete user with ID 5
```

---

## Security Layers

```
┌─────────────────────────────────────────────┐
│  1. HTTPS (in production)                   │
│     Encrypts data in transit                │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  2. Authentication Middleware               │
│     Checks authorization token              │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  3. Input Validation                        │
│     Validates and sanitizes user input      │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  4. SQL Parameterization                    │
│     Prevents SQL injection (using ?)        │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  5. HTML Escaping (Frontend)                │
│     Prevents XSS attacks                    │
└─────────────────────────────────────────────┘
```

---

## Technology Stack

```
┌─────────────────────────────────────────────┐
│  FRONTEND                                   │
│  - HTML5 (Structure)                        │
│  - CSS3 (Styling)                           │
│  - JavaScript ES6+ (Logic)                  │
│  - Fetch API (HTTP Requests)                │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  BACKEND                                    │
│  - Node.js (Runtime)                        │
│  - Express.js (Web Framework)               │
│  - SQLite3 (Database)                       │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│  TOOLS                                      │
│  - npm (Package Manager)                    │
│  - Git (Version Control)                    │
└─────────────────────────────────────────────┘
```

---

## Scalability Considerations

### Current Architecture (Learning)
```
Single Server
├── Express (handles requests)
├── SQLite (embedded database)
└── Static files (served by Express)
```

### Production Architecture (Future)
```
Load Balancer
├── Server 1 (Express)
├── Server 2 (Express)
└── Server 3 (Express)
        ↓
Separate Database Server
├── PostgreSQL or MySQL
└── Redis (caching)
        ↓
CDN (Static Files)
└── Images, CSS, JS
```

---

## Key Concepts Summary

### 1. Separation of Concerns
Each file has a specific responsibility:
- Routes → Define endpoints
- Controllers → Handle logic
- Database → Manage data
- Middleware → Process requests

### 2. RESTful Design
- Resources (users) have unique URLs
- HTTP methods indicate action
- Stateless (each request independent)
- JSON for data exchange

### 3. Middleware Pattern
- Modular request processing
- Reusable across routes
- Can be chained
- Can stop request flow

### 4. MVC Architecture
- Model: Data layer (database)
- View: Presentation layer (frontend)
- Controller: Logic layer (controllers)

---

This architecture provides a solid foundation for learning web development and can be extended for more complex applications!
