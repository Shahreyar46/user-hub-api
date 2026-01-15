// ============================================
// VALIDATION UTILITIES
// ============================================

// Email validation
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Password strength validation
const isStrongPassword = (password) => {
  // At least 6 characters
  if (password.length < 6) {
    return { valid: false, message: "Password must be at least 6 characters long" };
  }
  
  // Optional: Add more rules
  // - At least one uppercase letter
  // - At least one lowercase letter
  // - At least one number
  // - At least one special character
  
  return { valid: true };
};

// Sanitize user input (remove dangerous characters)
const sanitizeInput = (input) => {
  if (typeof input !== "string") return input;
  
  return input
    .trim()
    .replace(/[<>]/g, ""); // Remove < and > to prevent XSS
};

// Validate user role
const isValidRole = (role) => {
  const validRoles = ["user", "admin"];
  return validRoles.includes(role);
};

module.exports = {
  isValidEmail,
  isStrongPassword,
  sanitizeInput,
  isValidRole
};
