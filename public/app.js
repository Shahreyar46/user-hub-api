// ============================================
// FRONTEND JAVASCRIPT (public/app.js)
// ============================================
// This file handles all frontend interactions:
// - Loading users from API
// - Creating new users
// - Updating existing users
// - Deleting users

// ============================================
// CONFIGURATION
// ============================================
// API base URL - all our endpoints start with this
const API_URL = '/api/users';

// Authorization token (required by our middleware)
// In real apps, this would be stored securely and obtained after login
const AUTH_TOKEN = '12345';

// ============================================
// LOAD USERS WHEN PAGE LOADS
// ============================================
// This runs automatically when page is ready
document.addEventListener('DOMContentLoaded', () => {
  loadUsers(); // Fetch and display all users
  setupFormHandler(); // Setup form submission
});

// ============================================
// FETCH AND DISPLAY ALL USERS
// ============================================
async function loadUsers() {
  try {
    // Show loading message
    const tbody = document.getElementById('users-body');
    tbody.innerHTML = '<tr><td colspan="5" class="loading">Loading users...</td></tr>';
    
    // Make GET request to API
    // fetch() is a modern way to make HTTP requests in JavaScript
    const response = await fetch(API_URL, {
      method: 'GET',
      headers: {
        'Authorization': AUTH_TOKEN, // Required by our auth middleware
        'Content-Type': 'application/json'
      }
    });
    
    // Parse JSON response
    const result = await response.json();
    
    // Check if request was successful
    if (!response.ok) {
      throw new Error(result.error || 'Failed to load users');
    }
    
    // Get users array from response
    const users = result.data || [];
    
    // Clear table body
    tbody.innerHTML = '';
    
    // If no users exist
    if (users.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="no-users">No users found. Add your first user!</td></tr>';
      return;
    }
    
    // Loop through users and create table rows
    users.forEach(user => {
      const row = createUserRow(user);
      tbody.appendChild(row);
    });
    
  } catch (error) {
    console.error('Error loading users:', error);
    showMessage('Failed to load users: ' + error.message, 'error');
    
    const tbody = document.getElementById('users-body');
    tbody.innerHTML = '<tr><td colspan="5" class="no-users">Error loading users</td></tr>';
  }
}

// ============================================
// CREATE TABLE ROW FOR A USER
// ============================================
function createUserRow(user) {
  const row = document.createElement('tr');
  
  // Format the date nicely
  const date = new Date(user.created_at);
  const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  
  // Build table row HTML
  row.innerHTML = `
    <td>${user.id}</td>
    <td>${escapeHtml(user.name)}</td>
    <td>${escapeHtml(user.email)}</td>
    <td>${formattedDate}</td>
    <td>
      <button class="btn btn-edit" onclick="editUser(${user.id}, '${escapeHtml(user.name)}', '${escapeHtml(user.email)}')">
        ✏️ Edit
      </button>
      <button class="btn btn-delete" onclick="deleteUser(${user.id})">
        🗑️ Delete
      </button>
    </td>
  `;
  
  return row;
}

// ============================================
// SETUP FORM SUBMISSION HANDLER
// ============================================
function setupFormHandler() {
  const form = document.getElementById('user-form');
  
  form.addEventListener('submit', async (e) => {
    // Prevent default form submission (page reload)
    e.preventDefault();
    
    // Get form values
    const id = document.getElementById('user-id').value;
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    
    // Validate inputs
    if (!name || !email) {
      showMessage('Please fill in all fields', 'error');
      return;
    }
    
    // Check if we're editing or creating
    if (id) {
      // Update existing user
      await updateUser(id, name, email);
    } else {
      // Create new user
      await createUser(name, email);
    }
  });
}

// ============================================
// CREATE NEW USER
// ============================================
async function createUser(name, email) {
  try {
    // Make POST request to API
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Authorization': AUTH_TOKEN,
        'Content-Type': 'application/json'
      },
      // Convert JavaScript object to JSON string
      body: JSON.stringify({ name, email })
    });
    
    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to create user');
    }
    
    // Show success message
    showMessage('✓ User created successfully!', 'success');
    
    // Clear form
    document.getElementById('user-form').reset();
    
    // Reload users list
    loadUsers();
    
  } catch (error) {
    console.error('Error creating user:', error);
    showMessage('Failed to create user: ' + error.message, 'error');
  }
}

// ============================================
// UPDATE EXISTING USER
// ============================================
async function updateUser(id, name, email) {
  try {
    // Make PUT request to API
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Authorization': AUTH_TOKEN,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, email })
    });
    
    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update user');
    }
    
    showMessage('✓ User updated successfully!', 'success');
    
    // Reset form to "add" mode
    cancelEdit();
    
    // Reload users list
    loadUsers();
    
  } catch (error) {
    console.error('Error updating user:', error);
    showMessage('Failed to update user: ' + error.message, 'error');
  }
}

// ============================================
// DELETE USER
// ============================================
async function deleteUser(id) {
  // Confirm before deleting
  if (!confirm('Are you sure you want to delete this user?')) {
    return;
  }
  
  try {
    // Make DELETE request to API
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': AUTH_TOKEN,
        'Content-Type': 'application/json'
      }
    });
    
    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to delete user');
    }
    
    showMessage('✓ User deleted successfully!', 'success');
    
    // Reload users list
    loadUsers();
    
  } catch (error) {
    console.error('Error deleting user:', error);
    showMessage('Failed to delete user: ' + error.message, 'error');
  }
}

// ============================================
// EDIT USER (POPULATE FORM)
// ============================================
function editUser(id, name, email) {
  // Populate form with user data
  document.getElementById('user-id').value = id;
  document.getElementById('name').value = name;
  document.getElementById('email').value = email;
  
  // Change form title and button text
  document.getElementById('form-title').textContent = '✏️ Edit User';
  document.getElementById('submit-btn').textContent = 'Update User';
  
  // Show cancel button
  document.getElementById('cancel-btn').style.display = 'inline-block';
  
  // Scroll to form
  document.getElementById('user-form').scrollIntoView({ behavior: 'smooth' });
}

// ============================================
// CANCEL EDIT (RESET FORM)
// ============================================
function cancelEdit() {
  // Clear form
  document.getElementById('user-form').reset();
  document.getElementById('user-id').value = '';
  
  // Reset form title and button text
  document.getElementById('form-title').textContent = '➕ Add New User';
  document.getElementById('submit-btn').textContent = 'Add User';
  
  // Hide cancel button
  document.getElementById('cancel-btn').style.display = 'none';
}

// ============================================
// SHOW MESSAGE (SUCCESS/ERROR)
// ============================================
function showMessage(text, type) {
  const messageDiv = document.getElementById('message');
  messageDiv.textContent = text;
  messageDiv.className = type; // 'success' or 'error'
  
  // Auto-hide after 5 seconds
  setTimeout(() => {
    messageDiv.style.display = 'none';
  }, 5000);
}

// ============================================
// ESCAPE HTML (PREVENT XSS ATTACKS)
// ============================================
// This prevents malicious code injection
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================
// EXPLANATION OF KEY CONCEPTS:
// ============================================

// 1. ASYNC/AWAIT:
//    - Makes asynchronous code look synchronous
//    - 'await' pauses execution until promise resolves
//    - Must be used inside 'async' function

// 2. FETCH API:
//    - Modern way to make HTTP requests
//    - Returns a Promise
//    - Replaces older XMLHttpRequest

// 3. HTTP METHODS:
//    - GET: Retrieve data
//    - POST: Create new data
//    - PUT: Update existing data
//    - DELETE: Remove data

// 4. JSON:
//    - JavaScript Object Notation
//    - Format for sending/receiving data
//    - JSON.stringify() converts JS object to JSON string
//    - response.json() converts JSON string to JS object

// 5. DOM MANIPULATION:
//    - document.getElementById() gets element by ID
//    - createElement() creates new HTML element
//    - appendChild() adds element to page
//    - innerHTML sets HTML content

// 6. EVENT LISTENERS:
//    - addEventListener() attaches function to event
//    - 'DOMContentLoaded' fires when page is ready
//    - 'submit' fires when form is submitted
