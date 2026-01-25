# How to Make Yourself an Admin

## Method 1: Using SQLite Command Line (Recommended)

1. **Stop the server** (if running)
   - Press `Ctrl + C` in the terminal

2. **Open the database**
   ```bash
   sqlite3 users.db
   ```

3. **View all users**
   ```sql
   SELECT id, name, email, role FROM users;
   ```

4. **Make yourself admin** (replace with your email)
   ```sql
   UPDATE users SET role = 'admin' WHERE email = 'Shimul23@gmail.com';
   ```

5. **Verify the change**
   ```sql
   SELECT id, name, email, role FROM users;
   ```

6. **Exit SQLite**
   ```sql
   .quit
   ```

7. **Restart the server**
   ```bash
   npm start
   ```

8. **Logout and login again** in the browser

---

## Method 2: Using DB Browser for SQLite (GUI Tool)

1. **Download DB Browser for SQLite**
   - Visit: https://sqlitebrowser.org/
   - Download and install

2. **Open the database**
   - Open DB Browser
   - File → Open Database
   - Select `users.db` from your project folder

3. **Browse Data**
   - Click "Browse Data" tab
   - Select "users" table

4. **Edit your user**
   - Find your row
   - Double-click the "role" column
   - Change "user" to "admin"
   - Click "Write Changes" button

5. **Close DB Browser**

6. **Logout and login again** in the browser

---

## Method 3: Using PowerShell Script (Windows)

Create a file `make-admin.ps1`:

```powershell
# Make user admin
$email = Read-Host "Enter email address to make admin"
sqlite3 users.db "UPDATE users SET role = 'admin' WHERE email = '$email';"
sqlite3 users.db "SELECT id, name, email, role FROM users WHERE email = '$email';"
Write-Host "User updated! Please logout and login again."
```

Run it:
```bash
powershell -ExecutionPolicy Bypass -File make-admin.ps1
```

---

## Quick Command (Copy-Paste)

For your current user (Shimul23@gmail.com):

```bash
sqlite3 users.db "UPDATE users SET role = 'admin' WHERE email = 'Shimul23@gmail.com';"
```

---

## After Becoming Admin

Once you're an admin, you'll see:
- ✅ "Add New User" form at the top
- ✅ Edit and Delete buttons for all users
- ✅ Ability to create users with any role
- ✅ Full user management capabilities

---

## Test Admin Credentials

If you want to test with a pre-made admin account, I can create one for you via the API.

**Default Admin Account:**
- Email: admin@example.com
- Password: admin123
- Role: admin

Would you like me to create this test admin account?
