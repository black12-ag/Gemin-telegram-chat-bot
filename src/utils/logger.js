const winston = require('winston');
const path = require('path');
const fs = require('fs');
const config = require('../config');

// Ensure logs directory exists
const logsDir = path.dirname(config.logging.file);
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom format for console output
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.colorize(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let log = `${timestamp} [${level}]: ${message}`;
    
    // Add metadata if present
    if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta)}`;
    }
    
    return log;
  })
);

// Custom format for file output
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Create Winston logger
const logger = winston.createLogger({
  level: config.logging.level,
  format: fileFormat,
  defaultMeta: { service: 'gemini-telegram-bot' },
  transports: [
    // File transport
    new winston.transports.File({ 
      filename: config.logging.file,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // Error file transport
    new winston.transports.File({ 
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 3,
    }),
  ],
});

// Add console transport in development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat
  }));
}

// Add helper methods for common logging patterns
logger.logUserMessage = (userId, username, message) => {
  logger.info('User message received', {
    userId,
    username,
    messageLength: message.length,
    messagePreview: message.substring(0, 100)
  });
};

logger.logBotResponse = (userId, responseLength, processingTime) => {
  logger.info('Bot response sent', {
    userId,
    responseLength,
    processingTimeMs: processingTime
  });
};

logger.logError = (error, context = {}) => {
  logger.error('An error occurred', {
    error: error.message,
    stack: error.stack,
    ...context
  });
};

logger.logRateLimitHit = (userId, username) => {
  logger.warn('Rate limit hit', { userId, username });
};

logger.logUnauthorizedAccess = (userId, username) => {
  logger.warn('Unauthorized access attempt', { userId, username });
};

module.exports = logger;