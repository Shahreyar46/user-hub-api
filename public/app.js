// ============================================
// GLOBAL STATE
// ============================================
let authToken = localStorage.getItem('authToken') || null;
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let isEditMode = false;

console.log('App.js loaded!');
console.log('Auth token:', authToken ? 'Present' : 'Not present');
console.log('Current user:', currentUser);

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM Content Loaded!');
  
  if (authToken && currentUser) {
    console.log('User already logged in, showing app...');
    showApp();
    loadUsers();
  } else {
    console.log('No user logged in, showing auth...');
    showAuth();
  }

  // Setup form listeners
  setupEventListeners();
  console.log('Event listeners setup complete!');
});

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }
  
  // Register form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }
  
  // User form (add/edit)
  const userForm = document.getElementById('user-form');
  if (userForm) {
    userForm.addEventListener('submit', handleUserSubmit);
  }
  
  // Password change form
  const passwordForm = document.getElementById('password-form');
  if (passwordForm) {
    passwordForm.addEventListener('submit', handlePasswordChange);
  }

  // Auth switching links
  const showRegisterLink = document.getElementById('show-register-link');
  if (showRegisterLink) {
    showRegisterLink.addEventListener('click', (e) => {
      e.preventDefault();
      showRegister();
    });
  }

  const showLoginLink = document.getElementById('show-login-link');
  if (showLoginLink) {
    showLoginLink.addEventListener('click', (e) => {
      e.preventDefault();
      showLogin();
    });
  }

  // App buttons
  const profileBtn = document.getElementById('profile-btn');
  if (profileBtn) {
    profileBtn.addEventListener('click', showProfile);
  }

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }

  const closeProfileBtn = document.getElementById('close-profile-btn');
  if (closeProfileBtn) {
    closeProfileBtn.addEventListener('click', closeProfile);
  }

  const cancelBtn = document.getElementById('cancel-btn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', cancelEdit);
  }

  const refreshUsersBtn = document.getElementById('refresh-users-btn');
  if (refreshUsersBtn) {
    refreshUsersBtn.addEventListener('click', loadUsers);
  }
}

// ============================================
// AUTH FUNCTIONS
// ============================================
async function handleLogin(e) {
  e.preventDefault();
  
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  console.log('Attempting login...', { email });

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    console.log('Login response status:', response.status);
    const data = await response.json();
    console.log('Login response data:', data);

    if (data.success) {
      authToken = data.data.token;
      currentUser = data.data.user;
      
      // Save to localStorage
      localStorage.setItem('authToken', authToken);
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      
      showMessage('auth-message', 'Login successful! Redirecting...', 'success');
      
      setTimeout(() => {
        showApp();
        loadUsers();
      }, 1000);
    } else {
      showMessage('auth-message', data.error || 'Login failed', 'error');
    }
  } catch (error) {
    console.error('Login error:', error);
    showMessage('auth-message', 'Network error: ' + error.message, 'error');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  
  console.log('handleRegister called!');
  
  const name = document.getElementById('register-name').value;
  const email = document.getElementById('register-email').value;
  const password = document.getElementById('register-password').value;

  console.log('Attempting registration...', { name, email });

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    console.log('Register response status:', response.status);
    const data = await response.json();
    console.log('Register response data:', data);

    if (data.success) {
      authToken = data.data.token;
      currentUser = data.data.user;
      
      // Save to localStorage
      localStorage.setItem('authToken', authToken);
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      
      showMessage('auth-message', 'Registration successful! Redirecting...', 'success');
      
      setTimeout(() => {
        showApp();
        loadUsers();
      }, 1000);
    } else {
      showMessage('auth-message', data.error || 'Registration failed', 'error');
    }
  } catch (error) {
    console.error('Registration error:', error);
    showMessage('auth-message', 'Network error: ' + error.message, 'error');
  }
}

function logout() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem('authToken');
  localStorage.removeItem('currentUser');
  
  showAuth();
  showMessage('auth-message', 'Logged out successfully', 'success');
}

// ============================================
// UI SWITCHING
// ============================================
function showAuth() {
  document.getElementById('auth-section').style.display = 'block';
  document.getElementById('app-section').style.display = 'none';
}

function showApp() {
  document.getElementById('auth-section').style.display = 'none';
  document.getElementById('app-section').style.display = 'block';
  
  // Update user info in header
  document.getElementById('user-name').textContent = currentUser.name;
  document.getElementById('user-role').textContent = currentUser.role;
  
  // Show/hide admin features
  const isAdmin = currentUser.role === 'admin';
  document.getElementById('user-form-card').style.display = isAdmin ? 'block' : 'none';
}

function showLogin() {
  document.getElementById('login-card').style.display = 'block';
  document.getElementById('register-card').style.display = 'none';
}

function showRegister() {
  document.getElementById('login-card').style.display = 'none';
  document.getElementById('register-card').style.display = 'block';
}

// ============================================
// PROFILE FUNCTIONS
// ============================================
async function showProfile() {
  try {
    const response = await fetch('/api/auth/profile', {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });

    const data = await response.json();

    if (data.success) {
      const profile = data.data;
      document.getElementById('profile-info').innerHTML = `
        <p><strong>ID:</strong> ${profile.id}</p>
        <p><strong>Name:</strong> ${profile.name}</p>
        <p><strong>Email:</strong> ${profile.email}</p>
        <p><strong>Role:</strong> ${profile.role}</p>
        <p><strong>Created:</strong> ${new Date(profile.created_at).toLocaleString()}</p>
      `;
      document.getElementById('profile-modal').style.display = 'block';
    }
  } catch (error) {
    showMessage('message', 'Failed to load profile', 'error');
  }
}

function closeProfile() {
  document.getElementById('profile-modal').style.display = 'none';
}

async function handlePasswordChange(e) {
  e.preventDefault();
  
  const currentPassword = document.getElementById('current-password').value;
  const newPassword = document.getElementById('new-password').value;

  try {
    const response = await fetch('/api/auth/password', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({ currentPassword, newPassword })
    });

    const data = await response.json();

    if (data.success) {
      alert('Password updated successfully!');
      document.getElementById('password-form').reset();
      closeProfile();
    } else {
      alert(data.error || 'Failed to update password');
    }
  } catch (error) {
    alert('Network error: ' + error.message);
  }
}

// ============================================
// USER MANAGEMENT FUNCTIONS
// ============================================
async function loadUsers() {
  try {
    const response = await fetch('/api/users', {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });

    const data = await response.json();

    if (response.status === 401) {
      // Token expired or invalid
      logout();
      return;
    }

    if (data.success) {
      displayUsers(data.data);
    } else {
      showMessage('message', data.error || 'Failed to load users', 'error');
    }
  } catch (error) {
    showMessage('message', 'Network error: ' + error.message, 'error');
  }
}

function displayUsers(users) {
  const tbody = document.getElementById('users-body');
  
  if (users.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="loading">No users found</td></tr>';
    return;
  }

  const isAdmin = currentUser.role === 'admin';

  tbody.innerHTML = users.map(user => `
    <tr>
      <td>${user.id}</td>
      <td>${user.name}</td>
      <td>${user.email}</td>
      <td><span class="badge badge-${user.role}">${user.role}</span></td>
      <td>${new Date(user.created_at).toLocaleDateString()}</td>
      <td>
        ${isAdmin ? `
          <button class="btn-small btn-edit" data-user-id="${user.id}">✏️ Edit</button>
          <button class="btn-small btn-delete" data-user-id="${user.id}">🗑️ Delete</button>
        ` : '-'}
      </td>
    </tr>
  `).join('');

  // Add event listeners to edit and delete buttons
  if (isAdmin) {
    document.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const userId = btn.getAttribute('data-user-id');
        editUser(userId);
      });
    });

    document.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        const userId = btn.getAttribute('data-user-id');
        deleteUser(userId);
      });
    });
  }
}

async function handleUserSubmit(e) {
  e.preventDefault();

  const userId = document.getElementById('user-id').value;
  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const role = document.getElementById('role').value;

  const userData = { name, email, role };
  
  // Only include password for new users
  if (!isEditMode && password) {
    userData.password = password;
  }

  try {
    const url = isEditMode ? `/api/users/${userId}` : '/api/users';
    const method = isEditMode ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(userData)
    });

    const data = await response.json();

    if (data.success) {
      showMessage('message', data.message, 'success');
      document.getElementById('user-form').reset();
      cancelEdit();
      loadUsers();
    } else {
      showMessage('message', data.error || 'Operation failed', 'error');
    }
  } catch (error) {
    showMessage('message', 'Network error: ' + error.message, 'error');
  }
}

async function editUser(id) {
  try {
    const response = await fetch(`/api/users/${id}`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });

    const data = await response.json();

    if (data.success) {
      const user = data.data;
      
      document.getElementById('user-id').value = user.id;
      document.getElementById('name').value = user.name;
      document.getElementById('email').value = user.email;
      document.getElementById('role').value = user.role;
      
      // Hide password field when editing
      document.getElementById('password-group').style.display = 'none';
      document.getElementById('password').removeAttribute('required');
      
      document.getElementById('form-title').textContent = '✏️ Edit User';
      document.getElementById('submit-btn').textContent = 'Update User';
      document.getElementById('cancel-btn').style.display = 'inline-block';
      
      isEditMode = true;
      
      // Scroll to form
      document.getElementById('user-form-card').scrollIntoView({ behavior: 'smooth' });
    }
  } catch (error) {
    showMessage('message', 'Failed to load user data', 'error');
  }
}

function cancelEdit() {
  document.getElementById('user-form').reset();
  document.getElementById('user-id').value = '';
  
  // Show password field again
  document.getElementById('password-group').style.display = 'block';
  document.getElementById('password').setAttribute('required', 'required');
  
  document.getElementById('form-title').textContent = '➕ Add New User';
  document.getElementById('submit-btn').textContent = 'Add User';
  document.getElementById('cancel-btn').style.display = 'none';
  
  isEditMode = false;
}

async function deleteUser(id) {
  if (!confirm('Are you sure you want to delete this user?')) {
    return;
  }

  try {
    const response = await fetch(`/api/users/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${authToken}` }
    });

    const data = await response.json();

    if (data.success) {
      showMessage('message', data.message, 'success');
      loadUsers();
    } else {
      showMessage('message', data.error || 'Failed to delete user', 'error');
    }
  } catch (error) {
    showMessage('message', 'Network error: ' + error.message, 'error');
  }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function showMessage(elementId, message, type) {
  const messageDiv = document.getElementById(elementId);
  messageDiv.textContent = message;
  messageDiv.className = `message ${type}`;
  messageDiv.style.display = 'block';

  setTimeout(() => {
    messageDiv.style.display = 'none';
  }, 5000);
}

// Close modal when clicking outside
window.onclick = function(event) {
  const modal = document.getElementById('profile-modal');
  if (event.target === modal) {
    closeProfile();
  }
}
