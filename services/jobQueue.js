// ============================================
// BACKGROUND JOB QUEUE SERVICE
// ============================================
// Bull queue for handling background jobs

const Queue = require('bull');
const { logger } = require('../middleware/logger');
const emailService = require('./emailService');

// Create job queues with error handling
let emailQueue, userQueue;

try {
  emailQueue = new Queue('email processing', {
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || undefined
    }
  });

  userQueue = new Queue('user processing', {
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || undefined
    }
  });
} catch (error) {
  logger.warn('Job queue initialization failed, background jobs disabled', { error: error.message });
  emailQueue = null;
  userQueue = null;
}

// Email queue processors
if (emailQueue) {
  emailQueue.process('welcome-email', async (job) => {
    const { user } = job.data;
    logger.info('Processing welcome email job', { userId: user.id });
    
    try {
      await emailService.sendWelcomeEmail(user);
      logger.info('Welcome email sent successfully', { userId: user.id });
    } catch (error) {
      logger.error('Welcome email failed', { userId: user.id, error: error.message });
      throw error;
    }
  });

  emailQueue.process('password-reset-email', async (job) => {
    const { user, resetToken } = job.data;
    logger.info('Processing password reset email job', { userId: user.id });
    
    try {
      await emailService.sendPasswordResetEmail(user, resetToken);
      logger.info('Password reset email sent successfully', { userId: user.id });
    } catch (error) {
      logger.error('Password reset email failed', { userId: user.id, error: error.message });
      throw error;
    }
  });
}

// User processing queue
if (userQueue) {
  userQueue.process('user-cleanup', async (job) => {
    const { userId } = job.data;
    logger.info('Processing user cleanup job', { userId });
    
    try {
      // Simulate cleanup operations
      // - Delete user files
      // - Clean up user sessions
      // - Remove user from external services
      
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate work
      logger.info('User cleanup completed', { userId });
    } catch (error) {
      logger.error('User cleanup failed', { userId, error: error.message });
      throw error;
    }
  });
}

// Queue event handlers
if (emailQueue) {
  emailQueue.on('completed', (job) => {
    logger.info('Email job completed', { jobId: job.id, type: job.name });
  });

  emailQueue.on('failed', (job, err) => {
    logger.error('Email job failed', { 
      jobId: job.id, 
      type: job.name, 
      error: err.message 
    });
  });
}

if (userQueue) {
  userQueue.on('completed', (job) => {
    logger.info('User job completed', { jobId: job.id, type: job.name });
  });

  userQueue.on('failed', (job, err) => {
    logger.error('User job failed', { 
      jobId: job.id, 
      type: job.name, 
      error: err.message 
    });
  });
}

// Job queue service class
class JobQueueService {
  // Add welcome email job
  async addWelcomeEmailJob(user, delay = 0) {
    if (!emailQueue) {
      logger.warn('Email queue not available, skipping welcome email job');
      return null;
    }

    try {
      const job = await emailQueue.add('welcome-email', { user }, {
        delay: delay,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000
        }
      });
      
      logger.info('Welcome email job added', { jobId: job.id, userId: user.id });
      return job;
    } catch (error) {
      logger.error('Failed to add welcome email job', { 
        userId: user.id, 
        error: error.message 
      });
      throw error;
    }
  }

  // Add password reset email job
  async addPasswordResetEmailJob(user, resetToken, delay = 0) {
    try {
      const job = await emailQueue.add('password-reset-email', { user, resetToken }, {
        delay: delay,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000
        }
      });
      
      logger.info('Password reset email job added', { jobId: job.id, userId: user.id });
      return job;
    } catch (error) {
      logger.error('Failed to add password reset email job', { 
        userId: user.id, 
        error: error.message 
      });
      throw error;
    }
  }

  // Add user cleanup job
  async addUserCleanupJob(userId, delay = 0) {
    try {
      const job = await userQueue.add('user-cleanup', { userId }, {
        delay: delay,
        attempts: 2,
        backoff: {
          type: 'fixed',
          delay: 5000
        }
      });
      
      logger.info('User cleanup job added', { jobId: job.id, userId });
      return job;
    } catch (error) {
      logger.error('Failed to add user cleanup job', { 
        userId, 
        error: error.message 
      });
      throw error;
    }
  }

  // Get queue statistics
  async getQueueStats() {
    try {
      const stats = {};
      
      if (emailQueue) {
        stats.email = await emailQueue.getJobCounts();
      } else {
        stats.email = { waiting: 0, active: 0, completed: 0, failed: 0 };
      }
      
      if (userQueue) {
        stats.user = await userQueue.getJobCounts();
      } else {
        stats.user = { waiting: 0, active: 0, completed: 0, failed: 0 };
      }
      
      return stats;
    } catch (error) {
      logger.error('Failed to get queue stats', { error: error.message });
      return {
        email: { waiting: 0, active: 0, completed: 0, failed: 0 },
        user: { waiting: 0, active: 0, completed: 0, failed: 0 }
      };
    }
  }

  // Clean completed jobs (run periodically)
  async cleanCompletedJobs() {
    try {
      await emailQueue.clean(24 * 60 * 60 * 1000, 'completed'); // 24 hours
      await emailQueue.clean(24 * 60 * 60 * 1000, 'failed');
      await userQueue.clean(24 * 60 * 60 * 1000, 'completed');
      await userQueue.clean(24 * 60 * 60 * 1000, 'failed');
      
      logger.info('Completed jobs cleaned');
    } catch (error) {
      logger.error('Failed to clean completed jobs', { error: error.message });
    }
  }
}

module.exports = new JobQueueService();