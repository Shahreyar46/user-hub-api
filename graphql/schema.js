// ============================================
// GRAPHQL SCHEMA DEFINITION
// ============================================
// Modern GraphQL API alongside REST API

const { gql } = require('apollo-server-express');

const typeDefs = gql`
  # User Type Definition
  type User {
    id: ID!
    name: String!
    email: String!
    role: String!
    phone: String
    bio: String
    avatar: String
    isActive: Boolean!
    lastLogin: String
    createdAt: String!
    updatedAt: String!
    files: [UserFile!]!
    notifications: [Notification!]!
  }

  # User File Type
  type UserFile {
    id: ID!
    filename: String!
    originalName: String!
    filePath: String!
    fileSize: Int!
    mimeType: String!
    createdAt: String!
    user: User!
  }

  # Notification Type
  type Notification {
    id: ID!
    userId: ID!
    title: String!
    message: String!
    type: NotificationType!
    isRead: Boolean!
    createdAt: String!
    user: User!
  }

  # Audit Log Type
  type AuditLog {
    id: ID!
    userId: ID
    action: String!
    resource: String!
    resourceId: String
    details: String
    ipAddress: String
    userAgent: String
    createdAt: String!
    user: User
  }

  # System Metrics Type
  type SystemMetrics {
    uptime: Float!
    memory: MemoryUsage!
    cpu: CPUUsage!
    disk: DiskUsage!
    activeUsers: Int!
    totalRequests: Int!
    errorRate: Float!
  }

  type MemoryUsage {
    rss: Float!
    heapTotal: Float!
    heapUsed: Float!
    external: Float!
  }

  type CPUUsage {
    user: Float!
    system: Float!
    idle: Float!
  }

  type DiskUsage {
    total: Float!
    used: Float!
    available: Float!
    percentage: Float!
  }

  # Enums
  enum NotificationType {
    INFO
    WARNING
    ERROR
    SUCCESS
  }

  enum UserRole {
    USER
    ADMIN
  }

  # Input Types
  input UserInput {
    name: String!
    email: String!
    password: String!
    phone: String
    bio: String
  }

  input UserUpdateInput {
    name: String
    phone: String
    bio: String
  }

  input NotificationInput {
    userId: ID!
    title: String!
    message: String!
    type: NotificationType!
  }

  # Authentication Response
  type AuthResponse {
    success: Boolean!
    message: String!
    token: String
    user: User
  }

  # Generic Response
  type Response {
    success: Boolean!
    message: String!
  }

  # Search Results
  type UserSearchResult {
    users: [User!]!
    total: Int!
    page: Int!
    limit: Int!
  }

  # Queries
  type Query {
    # User Queries
    me: User
    users(page: Int = 1, limit: Int = 10, search: String): UserSearchResult!
    user(id: ID!): User
    
    # File Queries
    myFiles: [UserFile!]!
    file(id: ID!): UserFile
    
    # Notification Queries
    myNotifications(unreadOnly: Boolean = false): [Notification!]!
    
    # Admin Queries
    systemMetrics: SystemMetrics!
    auditLogs(page: Int = 1, limit: Int = 50): [AuditLog!]!
    
    # Search
    searchUsers(query: String!, limit: Int = 10): [User!]!
  }

  # Mutations
  type Mutation {
    # Authentication
    register(input: UserInput!): AuthResponse!
    login(email: String!, password: String!): AuthResponse!
    
    # User Management
    updateProfile(input: UserUpdateInput!): Response!
    changePassword(currentPassword: String!, newPassword: String!): Response!
    
    # 2FA
    enable2FA: String! # Returns QR code data URL
    verify2FA(token: String!): Response!
    disable2FA(token: String!): Response!
    
    # Notifications
    createNotification(input: NotificationInput!): Notification!
    markNotificationRead(id: ID!): Response!
    markAllNotificationsRead: Response!
    
    # Admin Mutations
    promoteUser(userId: ID!): Response!
    demoteUser(userId: ID!): Response!
    deactivateUser(userId: ID!): Response!
    activateUser(userId: ID!): Response!
  }

  # Subscriptions for Real-time Updates
  type Subscription {
    notificationAdded(userId: ID!): Notification!
    userStatusChanged: User!
    systemAlert: String!
  }
`;

module.exports = typeDefs;