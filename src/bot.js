const TelegramBot = require('node-telegram-bot-api');
const config = require('./config');
const logger = require('./utils/logger');
const geminiService = require('./services/geminiService');

class GeminiTelegramBot {
  constructor() {
    this.bot = new TelegramBot(config.telegram.token, { 
      polling: true,
      request: {
        agentOptions: {
          keepAlive: true,
          family: 4
        }
      }
    });
    
    // Rate limiting storage
    this.rateLimitTracker = new Map();
    
    // Initialize bot
    this.initializeBot();
    
    logger.info('Gemini Telegram Bot initialized', {
      botName: config.telegram.botName,
      rateLimitEnabled: true,
      visionEnabled: config.features.enableVision
    });
  }

  /**
   * Initialize bot with event handlers and commands
   */
  initializeBot() {
    // Handle text messages
    this.bot.on('message', (msg) => this.handleMessage(msg));
    
    // Handle photo messages
    this.bot.on('photo', (msg) => this.handlePhotoMessage(msg));
    
    // Handle errors
    this.bot.on('error', (error) => {
      logger.logError(error, { context: 'telegram-bot' });
    });

    // Handle polling errors
    this.bot.on('polling_error', (error) => {
      logger.logError(error, { context: 'telegram-polling' });
    });

    // Register commands
    this.registerCommands();
    
    logger.info('Bot event handlers registered');
  }

  /**
   * Register bot commands
   */
  registerCommands() {
    // Start command
    this.bot.onText(/\/start/, (msg) => {
      const chatId = msg.chat.id;
      const username = msg.from.username || msg.from.first_name || 'User';
      
      const welcomeMessage = `
🤖 Welcome to ${config.telegram.botName}!

I'm an AI assistant powered by Google's Gemini. Here's what I can do:

✨ **Features:**
• Answer questions on any topic
• Help with coding and technical problems
• Analyze and describe images
• Maintain conversation context
• Generate creative content

📝 **Commands:**
/help - Show this help message
/clear - Clear our conversation history
/stats - Show bot statistics (admin only)
/about - About this bot

Just send me a message and I'll respond! You can also send me images and I'll analyze them for you.

Let's start chatting! 🚀
      `;
      
      this.bot.sendMessage(chatId, welcomeMessage, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      });
      
      logger.info('Start command executed', { userId: msg.from.id, username });
    });

    // Help command
    this.bot.onText(/\/help/, (msg) => {
      const chatId = msg.chat.id;
      
      const helpMessage = `
🆘 **Help & Commands**

**Basic Usage:**
• Send any message to chat with me
• Send images for analysis
• I remember our conversation context

**Commands:**
/start - Show welcome message
/help - Show this help
/clear - Clear conversation history
/about - About this bot
/stats - Bot statistics (admin only)

**Tips:**
• Be specific in your questions for better answers
• You can ask follow-up questions
• I can help with coding, math, creative writing, and more!
• Send images with captions for detailed analysis

Need more help? Just ask me anything! 😊
      `;
      
      this.bot.sendMessage(chatId, helpMessage, {
        parse_mode: 'Markdown'
      });
    });

    // Clear conversation command
    this.bot.onText(/\/clear/, (msg) => {
      const userId = msg.from.id;
      const chatId = msg.chat.id;
      
      geminiService.clearConversation(userId);
      
      this.bot.sendMessage(chatId, '🗑️ Conversation history cleared! Starting fresh.');
      logger.info('Conversation cleared by user', { userId });
    });

    // About command
    this.bot.onText(/\/about/, (msg) => {
      const chatId = msg.chat.id;
      
      const aboutMessage = `
🤖 **About ${config.telegram.botName}**

**Version:** 1.0.0
**AI Model:** Google Gemini ${config.gemini.model}
**Features:** Text Chat, Image Analysis, Conversation Memory

**Developer:** Open Source Project
**Repository:** [GitHub](https://github.com/black12-ag/Gemin-telegram-chat-bot)
**License:** MIT

This bot is powered by Google's advanced Gemini AI model, providing intelligent responses to your questions and capable of analyzing images.

**Privacy:** Conversations are temporarily stored for context but are automatically cleaned after ${config.conversation.maxConversationAgeMinutes} minutes of inactivity.
      `;
      
      this.bot.sendMessage(chatId, aboutMessage, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      });
    });

    // Stats command (admin only)
    this.bot.onText(/\/stats/, (msg) => {
      const userId = msg.from.id;
      const chatId = msg.chat.id;
      
      if (!this.isAdmin(userId)) {
        this.bot.sendMessage(chatId, '❌ This command is only available to administrators.');
        logger.logUnauthorizedAccess(userId, msg.from.username);
        return;
      }
      
      const stats = geminiService.getStats();
      const uptime = process.uptime();
      const hours = Math.floor(uptime / 3600);
      const minutes = Math.floor((uptime % 3600) / 60);
      
      const statsMessage = `
📊 **Bot Statistics**

**System:**
• Uptime: ${hours}h ${minutes}m
• Memory Usage: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB
• Node.js Version: ${process.version}

**Conversations:**
• Active Conversations: ${stats.activeConversations}
• Memory Usage: ${Math.round(stats.totalMemoryUsage / 1024)}KB

**Configuration:**
• Model: ${config.gemini.model}
• Max History: ${config.conversation.maxHistorySize}
• Vision Enabled: ${config.features.enableVision ? '✅' : '❌'}
      `;
      
      this.bot.sendMessage(chatId, statsMessage, {
        parse_mode: 'Markdown'
      });
    });

    logger.info('Bot commands registered');
  }

  /**
   * Handle incoming text messages
   */
  async handleMessage(msg) {
    // Skip if it's a command or photo
    if (msg.text?.startsWith('/') || msg.photo) {
      return;
    }

    const userId = msg.from.id;
    const username = msg.from.username || msg.from.first_name || 'User';
    const chatId = msg.chat.id;
    const messageText = msg.text;

    try {
      // Check authorization
      if (!this.isAuthorized(userId)) {
        this.bot.sendMessage(chatId, '❌ Sorry, you are not authorized to use this bot.');
        logger.logUnauthorizedAccess(userId, username);
        return;
      }

      // Check rate limiting
      if (!this.checkRateLimit(userId, username)) {
        this.bot.sendMessage(chatId, '⏰ Please slow down! You\'ve reached the rate limit. Try again in a minute.');
        return;
      }

      // Check message length
      if (messageText.length > config.rateLimiting.maxMessageLength) {
        this.bot.sendMessage(chatId, `❌ Message too long! Please keep it under ${config.rateLimiting.maxMessageLength} characters.`);
        return;
      }

      // Check for group trigger keyword
      if (msg.chat.type !== 'private' && !messageText.includes(config.behavior.groupTriggerKeyword)) {
        return; // Ignore group messages without trigger keyword
      }

      // Clean message for groups
      const cleanMessage = msg.chat.type !== 'private' 
        ? messageText.replace(config.behavior.groupTriggerKeyword, '').trim()
        : messageText;

      logger.logUserMessage(userId, username, cleanMessage);

      // Show typing indicator
      if (config.behavior.enableTypingIndicator) {
        this.bot.sendChatAction(chatId, 'typing');
      }

      // Generate response
      const response = await geminiService.generateResponse(cleanMessage, userId);

      // Send response
      await this.sendLongMessage(chatId, response);

      logger.logBotResponse(userId, response.length, 0);

    } catch (error) {
      logger.logError(error, { userId, username, messagePreview: messageText?.substring(0, 100) });
      
      const errorMessage = error.message.includes('API') 
        ? error.message 
        : '❌ Sorry, I encountered an error while processing your message. Please try again.';
      
      this.bot.sendMessage(chatId, errorMessage);
    }
  }

  /**
   * Handle photo messages
   */
  async handlePhotoMessage(msg) {
    const userId = msg.from.id;
    const username = msg.from.username || msg.from.first_name || 'User';
    const chatId = msg.chat.id;
    const caption = msg.caption || '';

    try {
      // Check authorization
      if (!this.isAuthorized(userId)) {
        this.bot.sendMessage(chatId, '❌ Sorry, you are not authorized to use this bot.');
        logger.logUnauthorizedAccess(userId, username);
        return;
      }

      // Check if vision is enabled
      if (!config.features.enableVision) {
        this.bot.sendMessage(chatId, '❌ Image analysis is currently disabled.');
        return;
      }

      // Check rate limiting
      if (!this.checkRateLimit(userId, username)) {
        this.bot.sendMessage(chatId, '⏰ Please slow down! You\'ve reached the rate limit. Try again in a minute.');
        return;
      }

      logger.info('Photo received', { userId, username, hasCaption: !!caption });

      // Show typing indicator
      if (config.behavior.enableTypingIndicator) {
        this.bot.sendChatAction(chatId, 'typing');
      }

      // Get the highest quality photo
      const photo = msg.photo[msg.photo.length - 1];
      const fileInfo = await this.bot.getFile(photo.file_id);
      const imageBuffer = await this.bot.downloadFile(fileInfo.file_id, './');

      // Generate response
      const response = await geminiService.generateImageResponse(caption, imageBuffer, userId);

      // Send response
      await this.sendLongMessage(chatId, response);

      logger.logBotResponse(userId, response.length, 0);

    } catch (error) {
      logger.logError(error, { userId, username, hasCaption: !!caption });
      
      const errorMessage = error.message.includes('API') 
        ? error.message 
        : '❌ Sorry, I couldn\'t analyze the image. Please try again.';
      
      this.bot.sendMessage(chatId, errorMessage);
    }
  }

  /**
   * Check if user is authorized
   */
  isAuthorized(userId) {
    if (config.telegram.allowedUserIds === '*') {
      return true;
    }
    
    if (Array.isArray(config.telegram.allowedUserIds)) {
      return config.telegram.allowedUserIds.includes(userId) || this.isAdmin(userId);
    }
    
    return this.isAdmin(userId);
  }

  /**
   * Check if user is admin
   */
  isAdmin(userId) {
    return config.telegram.adminUserIds.includes(userId);
  }

  /**
   * Check rate limiting
   */
  checkRateLimit(userId, username) {
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute
    
    let userRequests = this.rateLimitTracker.get(userId);
    if (!userRequests) {
      userRequests = [];
      this.rateLimitTracker.set(userId, userRequests);
    }
    
    // Remove old requests
    const cutoff = now - windowMs;
    while (userRequests.length > 0 && userRequests[0] < cutoff) {
      userRequests.shift();
    }
    
    // Check if limit exceeded
    if (userRequests.length >= config.rateLimiting.maxRequestsPerMinute) {
      logger.logRateLimitHit(userId, username);
      return false;
    }
    
    // Add current request
    userRequests.push(now);
    return true;
  }

  /**
   * Send long messages by splitting them if necessary
   */
  async sendLongMessage(chatId, text) {
    const maxLength = 4096;
    
    if (text.length <= maxLength) {
      return this.bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
    }
    
    // Split message
    const chunks = [];
    let currentChunk = '';
    
    const sentences = text.split('. ');
    
    for (const sentence of sentences) {
      if ((currentChunk + sentence + '. ').length > maxLength) {
        if (currentChunk) {
          chunks.push(currentChunk.trim());
          currentChunk = sentence + '. ';
        } else {
          // Single sentence is too long, split by characters
          chunks.push(sentence.substring(0, maxLength));
          currentChunk = sentence.substring(maxLength) + '. ';
        }
      } else {
        currentChunk += sentence + '. ';
      }
    }
    
    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }
    
    // Send chunks
    for (const chunk of chunks) {
      await this.bot.sendMessage(chatId, chunk, { parse_mode: 'Markdown' });
      // Small delay between chunks
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  /**
   * Start the bot
   */
  start() {
    logger.info('Starting Gemini Telegram Bot...', {
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0'
    });

    // Set bot commands for Telegram UI
    this.bot.setMyCommands([
      { command: 'start', description: 'Start the bot and see welcome message' },
      { command: 'help', description: 'Show help and available commands' },
      { command: 'clear', description: 'Clear conversation history' },
      { command: 'about', description: 'About this bot' },
      { command: 'stats', description: 'Show bot statistics (admin only)' },
    ]);

    logger.info('Bot started successfully! 🚀');
  }

  /**
   * Graceful shutdown
   */
  async shutdown() {
    logger.info('Shutting down bot gracefully...');
    
    try {
      await this.bot.stopPolling();
      logger.info('Bot stopped successfully');
    } catch (error) {
      logger.logError(error, { context: 'bot-shutdown' });
    }
  }
}

// Create and start bot
const bot = new GeminiTelegramBot();

// Handle process termination
process.on('SIGTERM', () => bot.shutdown());
process.on('SIGINT', () => bot.shutdown());

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.logError(error, { context: 'uncaught-exception' });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.logError(new Error(`Unhandled rejection: ${reason}`), { 
    context: 'unhandled-rejection',
    promise: promise.toString()
  });
});

// Start the bot
bot.start();

module.exports = bot;