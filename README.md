# 🤖 Gemini Telegram Chat Bot

An intelligent Telegram chat bot powered by Google's Gemini AI, offering advanced conversational capabilities, image analysis, and context-aware responses.

![Node.js](https://img.shields.io/badge/node.js-18%2B-green)
![License](https://img.shields.io/badge/license-MIT-blue)
![Telegram](https://img.shields.io/badge/telegram-bot-blue)
![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-orange)

## ✨ Features

### 🧠 AI Capabilities
- **Advanced Conversational AI** powered by Google Gemini 1.5 Flash
- **Context-Aware Responses** with conversation memory
- **Image Analysis** using Gemini Vision capabilities
- **Multi-language Support** with customizable prompts
- **Safety Filters** built-in content moderation

### 🚀 Bot Features
- **Rate Limiting** to prevent spam and abuse
- **User Authorization** with admin controls
- **Group Chat Support** with trigger keywords
- **Comprehensive Logging** with Winston
- **Error Handling** with graceful failure recovery
- **Docker Support** for easy deployment

### 📱 Telegram Integration
- **Rich Commands** with intuitive interface
- **Image Processing** with caption support
- **Long Message Handling** with automatic splitting
- **Typing Indicators** for better UX
- **Command Menu** integration

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+ 
- NPM or Yarn
- Telegram Bot Token (from [@BotFather](https://t.me/BotFather))
- Google Gemini API Key (from [Google AI Studio](https://makersuite.google.com/app/apikey))

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/black12-ag/Gemin-telegram-chat-bot.git
   cd Gemin-telegram-chat-bot
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   nano .env  # Edit with your credentials
   ```

4. **Set up your environment file**
   ```bash
   # Required
   TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
   GEMINI_API_KEY=your_gemini_api_key_here
   
   # Optional but recommended
   ADMIN_USER_IDS=your_telegram_user_id
   ALLOWED_TELEGRAM_USER_IDS=*  # or specific user IDs
   ```

5. **Start the bot**
   ```bash
   npm start
   ```

   For development with auto-restart:
   ```bash
   npm run dev
   ```

## 🔧 Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `TELEGRAM_BOT_TOKEN` | ✅ | - | Your Telegram bot token |
| `GEMINI_API_KEY` | ✅ | - | Your Google Gemini API key |
| `ADMIN_USER_IDS` | ❌ | `[]` | Comma-separated admin user IDs |
| `ALLOWED_TELEGRAM_USER_IDS` | ❌ | `[]` | Authorized users or `*` for all |
| `BOT_NAME` | ❌ | `GeminiBot` | Display name for the bot |
| `GEMINI_MODEL` | ❌ | `gemini-1.5-flash` | Gemini model to use |
| `MAX_HISTORY_SIZE` | ❌ | `15` | Conversation history limit |
| `MAX_REQUESTS_PER_MINUTE` | ❌ | `30` | Rate limit per user |
| `ENABLE_VISION` | ❌ | `true` | Enable image analysis |
| `LOG_LEVEL` | ❌ | `info` | Logging level |

### Advanced Configuration

For detailed configuration options, see the [Configuration Guide](./docs/CONFIGURATION.md).

## 🚀 Deployment

### Docker Deployment (Recommended)

1. **Build and run with Docker Compose**
   ```bash
   docker-compose up -d
   ```

2. **Or build manually**
   ```bash
   docker build -t gemini-telegram-bot .
   docker run -d --env-file .env --name gemini-bot gemini-telegram-bot
   ```

### VPS/Server Deployment

1. **Using PM2** (Process Manager)
   ```bash
   npm install -g pm2
   pm2 start src/bot.js --name "gemini-bot"
   pm2 startup
   pm2 save
   ```

2. **Using systemd** (Linux)
   ```bash
   sudo cp scripts/gemini-bot.service /etc/systemd/system/
   sudo systemctl enable gemini-bot
   sudo systemctl start gemini-bot
   ```

### Cloud Deployment

- **Railway**: [![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new/template?template=https%3A%2F%2Fgithub.com%2Fblack12-ag%2FGemin-telegram-chat-bot)
- **Heroku**: See [Heroku deployment guide](./docs/HEROKU.md)
- **Google Cloud Run**: See [GCP deployment guide](./docs/GCP.md)

## 📚 Usage Guide

### Basic Commands

| Command | Description |
|---------|-------------|
| `/start` | Welcome message and bot introduction |
| `/help` | Show available commands and usage tips |
| `/clear` | Clear conversation history |
| `/about` | Information about the bot |
| `/stats` | Bot statistics (admin only) |

### Chat Features

- **Text Conversations**: Send any message to chat with the AI
- **Image Analysis**: Send photos with optional captions for analysis
- **Context Memory**: Bot remembers conversation history
- **Group Chats**: Use `/gemini` trigger keyword in groups

### Examples

**Text Chat:**
```
User: Explain quantum computing in simple terms
Bot: Quantum computing is like having a super-powered calculator...
```

**Image Analysis:**
```
User: [sends image] What's in this picture?
Bot: I can see a beautiful sunset over a mountain landscape...
```

**Follow-up Questions:**
```
User: Can you tell me more about the colors?
Bot: The image shows warm orange and pink hues in the sky...
```

## 🧪 Development

### Project Structure
```
src/
├── bot.js              # Main bot application
├── config.js           # Configuration management
├── services/
│   └── geminiService.js # Gemini AI integration
└── utils/
    └── logger.js       # Logging utility
```

### Running Tests
```bash
npm test
```

### Code Formatting
```bash
npm run format
npm run lint
```

### Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a Pull Request

## 📊 Monitoring & Logging

### Log Files
- **Application Logs**: `logs/bot.log`
- **Error Logs**: `logs/error.log`

### Metrics
- User message tracking
- Response time monitoring
- Error rate tracking
- Memory usage statistics

### Health Checks
The bot includes health check endpoints for monitoring:
```bash
curl http://localhost:3000/health
```

## 🛡️ Security

### Best Practices
- Store API keys in environment variables
- Use rate limiting to prevent abuse
- Implement user authorization
- Regular security updates
- Monitor logs for suspicious activity

### Rate Limiting
- Default: 30 requests per minute per user
- Configurable via `MAX_REQUESTS_PER_MINUTE`
- Automatic cooldown periods

## 🔧 Troubleshooting

### Common Issues

**Bot not responding:**
- Check Telegram bot token validity
- Verify Gemini API key and quota
- Check network connectivity

**Image analysis not working:**
- Ensure `ENABLE_VISION=true`
- Verify Gemini API supports vision
- Check image format compatibility

**Memory issues:**
- Adjust `MAX_HISTORY_SIZE`
- Monitor conversation cleanup
- Check `MAX_CONVERSATION_AGE_MINUTES`

### Debug Mode
Enable debug logging:
```bash
LOG_LEVEL=debug npm start
```

## 📄 API Documentation

### Gemini API
- [Google AI Documentation](https://ai.google.dev/docs)
- [Gemini API Reference](https://ai.google.dev/api/rest)

### Telegram Bot API
- [Official Documentation](https://core.telegram.org/bots/api)
- [node-telegram-bot-api](https://github.com/yagop/node-telegram-bot-api)

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](./CONTRIBUTING.md) for details.

### Development Setup
```bash
git clone https://github.com/black12-ag/Gemin-telegram-chat-bot.git
cd Gemin-telegram-chat-bot
npm install
cp .env.example .env
# Configure your .env file
npm run dev
```

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

## 🙏 Acknowledgments

- [Google Gemini AI](https://ai.google.dev/) for the powerful AI capabilities
- [Telegram](https://telegram.org/) for the excellent bot platform
- [Node.js](https://nodejs.org/) and the open-source community

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/black12-ag/Gemin-telegram-chat-bot/issues)
- **Discussions**: [GitHub Discussions](https://github.com/black12-ag/Gemin-telegram-chat-bot/discussions)
- **Email**: Create an issue for direct support

## 🌟 Star History

[![Star History Chart](https://api.star-history.com/svg?repos=black12-ag/Gemin-telegram-chat-bot&type=Date)](https://star-history.com/#black12-ag/Gemin-telegram-chat-bot&Date)

---

Made with ❤️ by the open source community