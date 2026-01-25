// ============================================
// WEBSOCKET SERVICE
// ============================================
// Socket.IO service for real-time communication

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { logger } = require('../middleware/logger');

class SocketService {
  constructor() {
    this.io = null;
    this.connectedUsers = new Map(); // userId -> socketId
  }

  initialize(server) {
    this.io = new Server(server, {
      cors: {
        origin: process.env.CORS_ORIGIN || "*",
        methods: ["GET", "POST"]
      }
    });

    // Authentication middleware for socket connections
    this.io.use((socket, next) => {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.id;
        socket.userRole = decoded.role;
        next();
      } catch (error) {
        next(new Error('Authentication error'));
      }
    });

    this.setupEventHandlers();
    logger.info('Socket.IO service initialized');
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      logger.info('User connected via WebSocket', { 
        userId: socket.userId,
        socketId: socket.id 
      });

      // Store user connection
      this.connectedUsers.set(socket.userId, socket.id);

      // Join user to their personal room
      socket.join(`user_${socket.userId}`);

      // Join admin users to admin room
      if (socket.userRole === 'admin') {
        socket.join('admin_room');
      }

      // Handle user status updates
      socket.on('user_status', (status) => {
        this.broadcastUserStatus(socket.userId, status);
      });

      // Handle private messages
      socket.on('private_message', (data) => {
        this.handlePrivateMessage(socket, data);
      });

      // Handle typing indicators
      socket.on('typing_start', (data) => {
        socket.to(`user_${data.recipientId}`).emit('user_typing', {
          userId: socket.userId,
          typing: true
        });
      });

      socket.on('typing_stop', (data) => {
        socket.to(`user_${data.recipientId}`).emit('user_typing', {
          userId: socket.userId,
          typing: false
        });
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        logger.info('User disconnected from WebSocket', { 
          userId: socket.userId,
          socketId: socket.id 
        });
        
        this.connectedUsers.delete(socket.userId);
        this.broadcastUserStatus(socket.userId, 'offline');
      });
    });
  }

  // Broadcast user status to all connected users
  broadcastUserStatus(userId, status) {
    this.io.emit('user_status_update', {
      userId: userId,
      status: status,
      timestamp: new Date().toISOString()
    });
  }

  // Handle private messages between users
  handlePrivateMessage(socket, data) {
    const { recipientId, message } = data;
    
    // Validate message
    if (!recipientId || !message) {
      socket.emit('error', { message: 'Invalid message data' });
      return;
    }

    const messageData = {
      senderId: socket.userId,
      recipientId: recipientId,
      message: message,
      timestamp: new Date().toISOString()
    };

    // Send to recipient
    socket.to(`user_${recipientId}`).emit('private_message', messageData);
    
    // Send confirmation to sender
    socket.emit('message_sent', messageData);

    logger.info('Private message sent', {
      senderId: socket.userId,
      recipientId: recipientId
    });
  }

  // Send notification to specific user
  sendNotificationToUser(userId, notification) {
    if (this.connectedUsers.has(userId)) {
      this.io.to(`user_${userId}`).emit('notification', {
        ...notification,
        timestamp: new Date().toISOString()
      });
      
      logger.info('Notification sent to user', { userId, type: notification.type });
      return true;
    }
    return false;
  }

  // Send notification to all admin users
  sendNotificationToAdmins(notification) {
    this.io.to('admin_room').emit('admin_notification', {
      ...notification,
      timestamp: new Date().toISOString()
    });
    
    logger.info('Notification sent to admins', { type: notification.type });
  }

  // Broadcast system announcement to all users
  broadcastSystemAnnouncement(announcement) {
    this.io.emit('system_announcement', {
      ...announcement,
      timestamp: new Date().toISOString()
    });
    
    logger.info('System announcement broadcasted', { type: announcement.type });
  }

  // Get online users count
  getOnlineUsersCount() {
    return this.connectedUsers.size;
  }

  // Get list of online user IDs
  getOnlineUserIds() {
    return Array.from(this.connectedUsers.keys());
  }

  // Check if user is online
  isUserOnline(userId) {
    return this.connectedUsers.has(userId);
  }
}

// Export singleton instance
module.exports = new SocketService();