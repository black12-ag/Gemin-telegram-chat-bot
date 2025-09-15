require('dotenv').config();

/**
 * Configuration module for the Gemini Telegram Bot
 * Validates and exports environment variables with sensible defaults
 */

const config = {
  // Telegram Bot Configuration
  telegram: {
    token: process.env.TELEGRAM_BOT_TOKEN,
    botName: process.env.BOT_NAME || 'GeminiBot',
    botUsername: process.env.BOT_USERNAME || 'gemini_bot',
    adminUserIds: process.env.ADMIN_USER_IDS 
      ? process.env.ADMIN_USER_IDS.split(',').map(id => parseInt(id.trim()))
      : [],
    allowedUserIds: process.env.ALLOWED_TELEGRAM_USER_IDS === '*' 
      ? '*'
      : process.env.ALLOWED_TELEGRAM_USER_IDS 
        ? process.env.ALLOWED_TELEGRAM_USER_IDS.split(',').map(id => parseInt(id.trim()))
        : [],
  },

  // Google Gemini AI Configuration
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    maxTokens: parseInt(process.env.GEMINI_MAX_TOKENS) || 1000,
    temperature: parseFloat(process.env.GEMINI_TEMPERATURE) || 0.7,
  },

  // Server Configuration
  server: {
    port: parseInt(process.env.PORT) || 3000,
    webhookUrl: process.env.WEBHOOK_URL,
  },

  // Logging Configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/bot.log',
  },

  // Rate Limiting
  rateLimiting: {
    maxRequestsPerMinute: parseInt(process.env.MAX_REQUESTS_PER_MINUTE) || 30,
    maxMessageLength: parseInt(process.env.MAX_MESSAGE_LENGTH) || 4096,
  },

  // Conversation Management
  conversation: {
    maxHistorySize: parseInt(process.env.MAX_HISTORY_SIZE) || 15,
    maxConversationAgeMinutes: parseInt(process.env.MAX_CONVERSATION_AGE_MINUTES) || 180,
  },

  // Bot Behavior
  behavior: {
    assistantPrompt: process.env.ASSISTANT_PROMPT || 
      "You are a helpful AI assistant powered by Google's Gemini. Be friendly, informative, and concise in your responses.",
    enableTypingIndicator: process.env.ENABLE_TYPING_INDICATOR !== 'false',
    groupTriggerKeyword: process.env.GROUP_TRIGGER_KEYWORD || '/gemini',
    botLanguage: process.env.BOT_LANGUAGE || 'en',
  },

  // Features
  features: {
    enableVision: process.env.ENABLE_VISION !== 'false',
    enableCodeExecution: process.env.ENABLE_CODE_EXECUTION === 'true',
    enableFileUploads: process.env.ENABLE_FILE_UPLOADS === 'true',
  },
};

/**
 * Validates required configuration values
 * @throws {Error} If required configuration is missing
 */
function validateConfig() {
  const errors = [];

  if (!config.telegram.token) {
    errors.push('TELEGRAM_BOT_TOKEN is required');
  }

  if (!config.gemini.apiKey) {
    errors.push('GEMINI_API_KEY is required');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

// Validate configuration on module load
validateConfig();

module.exports = config;