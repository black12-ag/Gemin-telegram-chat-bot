const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config');
const logger = require('../utils/logger');

class GeminiService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(config.gemini.apiKey);
    this.model = this.genAI.getGenerativeModel({ 
      model: config.gemini.model,
      generationConfig: {
        maxOutputTokens: config.gemini.maxTokens,
        temperature: config.gemini.temperature,
      },
    });
    
    // Store conversation histories
    this.conversations = new Map();
    
    logger.info('Gemini service initialized', { 
      model: config.gemini.model,
      maxTokens: config.gemini.maxTokens,
      temperature: config.gemini.temperature
    });
  }

  /**
   * Generate a response from Gemini AI
   * @param {string} message - User message
   * @param {number} userId - Telegram user ID
   * @param {Object} options - Additional options
   * @returns {Promise<string>} AI response
   */
  async generateResponse(message, userId, options = {}) {
    try {
      const startTime = Date.now();
      
      // Get or create conversation history
      let conversation = this.conversations.get(userId);
      if (!conversation) {
        conversation = {
          history: [],
          lastActivity: Date.now(),
        };
        this.conversations.set(userId, conversation);
      }

      // Clean old conversations
      this.cleanOldConversations();

      // Prepare the prompt with context
      const prompt = this.buildPrompt(message, conversation.history, options);
      
      // Generate response
      const result = await this.model.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      // Update conversation history
      this.updateConversationHistory(userId, message, text);

      const processingTime = Date.now() - startTime;
      logger.info('Gemini response generated', {
        userId,
        inputLength: message.length,
        outputLength: text.length,
        processingTimeMs: processingTime
      });

      return text;
    } catch (error) {
      logger.logError(error, { 
        userId, 
        messagePreview: message.substring(0, 100),
        service: 'gemini'
      });
      
      if (error.message.includes('quota')) {
        throw new Error('API quota exceeded. Please try again later.');
      } else if (error.message.includes('safety')) {
        throw new Error('Content blocked due to safety filters. Please rephrase your message.');
      } else {
        throw new Error('Sorry, I encountered an error while processing your request. Please try again.');
      }
    }
  }

  /**
   * Generate response for image analysis
   * @param {string} message - User message
   * @param {Buffer} imageBuffer - Image data
   * @param {number} userId - Telegram user ID
   * @returns {Promise<string>} AI response
   */
  async generateImageResponse(message, imageBuffer, userId) {
    try {
      if (!config.features.enableVision) {
        throw new Error('Image analysis is currently disabled.');
      }

      const startTime = Date.now();
      
      // Convert image buffer to base64
      const imageBase64 = imageBuffer.toString('base64');
      
      // Create vision model
      const visionModel = this.genAI.getGenerativeModel({ 
        model: 'gemini-1.5-flash',
        generationConfig: {
          maxOutputTokens: config.gemini.maxTokens,
          temperature: config.gemini.temperature,
        },
      });

      const prompt = message || "What do you see in this image? Please describe it in detail.";
      
      const imagePart = {
        inlineData: {
          data: imageBase64,
          mimeType: "image/jpeg"
        }
      };

      const result = await visionModel.generateContent([prompt, imagePart]);
      const response = result.response;
      const text = response.text();

      const processingTime = Date.now() - startTime;
      logger.info('Gemini image analysis completed', {
        userId,
        inputLength: prompt.length,
        outputLength: text.length,
        processingTimeMs: processingTime
      });

      return text;
    } catch (error) {
      logger.logError(error, { 
        userId, 
        service: 'gemini-vision'
      });
      throw new Error('Sorry, I couldn\'t analyze the image. Please try again.');
    }
  }

  /**
   * Build prompt with conversation history and context
   * @param {string} message - Current message
   * @param {Array} history - Conversation history
   * @param {Object} options - Additional options
   * @returns {string} Complete prompt
   */
  buildPrompt(message, history, options = {}) {
    let prompt = config.behavior.assistantPrompt + '\n\n';
    
    // Add conversation context if history exists
    if (history.length > 0) {
      prompt += 'Previous conversation:\n';
      history.forEach(({ userMessage, botResponse }) => {
        prompt += `User: ${userMessage}\n`;
        prompt += `Assistant: ${botResponse}\n`;
      });
      prompt += '\n';
    }
    
    // Add current message
    prompt += `User: ${message}\nAssistant:`;
    
    return prompt;
  }

  /**
   * Update conversation history
   * @param {number} userId - User ID
   * @param {string} userMessage - User message
   * @param {string} botResponse - Bot response
   */
  updateConversationHistory(userId, userMessage, botResponse) {
    const conversation = this.conversations.get(userId);
    if (!conversation) return;

    // Add to history
    conversation.history.push({
      userMessage,
      botResponse,
      timestamp: Date.now(),
    });

    // Limit history size
    if (conversation.history.length > config.conversation.maxHistorySize) {
      conversation.history.shift(); // Remove oldest entry
    }

    // Update last activity
    conversation.lastActivity = Date.now();
  }

  /**
   * Clean old conversations to free memory
   */
  cleanOldConversations() {
    const maxAge = config.conversation.maxConversationAgeMinutes * 60 * 1000;
    const now = Date.now();
    
    for (const [userId, conversation] of this.conversations.entries()) {
      if (now - conversation.lastActivity > maxAge) {
        this.conversations.delete(userId);
        logger.debug('Cleaned old conversation', { userId });
      }
    }
  }

  /**
   * Clear conversation history for a user
   * @param {number} userId - User ID
   */
  clearConversation(userId) {
    this.conversations.delete(userId);
    logger.info('Conversation cleared', { userId });
  }

  /**
   * Get conversation statistics
   * @returns {Object} Statistics
   */
  getStats() {
    return {
      activeConversations: this.conversations.size,
      totalMemoryUsage: JSON.stringify([...this.conversations.values()]).length,
    };
  }
}

module.exports = new GeminiService();