// ============================================
// TEST SETUP FILE
// ============================================
// Global test configuration and utilities

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing-only';
process.env.DB_PATH = './test_users.db';
process.env.LOG_LEVEL = 'error'; // Reduce log noise during tests

// Global test timeout
jest.setTimeout(10000);

// Mock console methods to reduce noise during tests
global.console = {
  ...console,
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

// Global test utilities
global.testUtils = {
  // Generate test user data
  generateUserData: (overrides = {}) => ({
    name: 'Test User',
    email: `test${Date.now()}@example.com`,
    password: 'password123',
    ...overrides
  }),

  // Generate test file data
  generateFileData: (overrides = {}) => ({
    filename: 'test-file.txt',
    originalname: 'test-file.txt',
    mimetype: 'text/plain',
    size: 1024,
    path: '/tmp/test-file.txt',
    ...overrides
  }),

  // Wait for async operations
  wait: (ms = 100) => new Promise(resolve => setTimeout(resolve, ms))
};

// Clean up after all tests
afterAll(async () => {
  // Close any open database connections
  // Clean up test files
  // Reset environment variables
});