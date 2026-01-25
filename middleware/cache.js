// ============================================
// REDIS CACHING MIDDLEWARE
// ============================================
// Advanced caching with Redis for better performance

const redis = require('redis');
const { logger } = require('./logger');

let redisClient = null;

// Initialize Redis connection
const initRedis = async () => {
  try {
    redisClient = redis.createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
      },
      password: process.env.REDIS_PASSWORD || undefined,
      retry_strategy: (options) => {
        if (options.error && options.error.code === 'ECONNREFUSED') {
          logger.warn('Redis connection refused');
          return new Error('Redis connection refused');
        }
        if (options.total_retry_time > 1000 * 60 * 60) {
          return new Error('Retry time exhausted');
        }
        if (options.attempt > 3) {
          return undefined;
        }
        return Math.min(options.attempt * 100, 3000);
      }
    });

    await redisClient.connect();
    logger.info('Redis connected successfully');
  } catch (error) {
    logger.warn('Redis connection failed, caching disabled', { error: error.message });
    redisClient = null;
  }
};

// Cache middleware factory
const cache = (duration = 300) => { // Default 5 minutes
  return async (req, res, next) => {
    if (!redisClient) {
      return next(); // Skip caching if Redis not available
    }

    const key = `cache:${req.originalUrl}:${JSON.stringify(req.query)}`;
    
    try {
      const cached = await redisClient.get(key);
      
      if (cached) {
        logger.info('Cache hit', { key });
        return res.json(JSON.parse(cached));
      }

      // Store original res.json
      const originalJson = res.json;
      
      // Override res.json to cache the response
      res.json = function(data) {
        // Cache successful responses only
        if (res.statusCode === 200) {
          redisClient.setEx(key, duration, JSON.stringify(data))
            .catch(err => logger.error('Cache set error', { error: err.message }));
          logger.info('Response cached', { key, duration });
        }
        
        return originalJson.call(this, data);
      };

      next();
    } catch (error) {
      logger.error('Cache middleware error', { error: error.message });
      next();
    }
  };
};

// Clear cache by pattern
const clearCache = async (pattern = '*') => {
  if (!redisClient) return;
  
  try {
    const keys = await redisClient.keys(`cache:${pattern}`);
    if (keys.length > 0) {
      await redisClient.del(keys);
      logger.info('Cache cleared', { pattern, count: keys.length });
    }
  } catch (error) {
    logger.error('Cache clear error', { error: error.message });
  }
};

module.exports = {
  initRedis,
  cache,
  clearCache,
  redisClient: () => redisClient
};