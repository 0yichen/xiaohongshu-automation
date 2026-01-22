/**
 * 小红书自动化运营系统 - 后端服务器
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

// Import custom modules
const database = require('./database');
const commodityRouter = require('./routes/commodity');
const aiRouter = require('./routes/ai');
const publishRouter = require('./routes/publish');
const configRouter = require('./routes/config');
const browserRouter = require('./routes/browser');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files for uploaded images
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Routes
app.use('/api/commodities', commodityRouter);
app.use('/api/ai', aiRouter);
app.use('/api/publish', publishRouter);
app.use('/api/config', configRouter);
app.use('/api/browser', browserRouter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal server error',
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    }
  });
});

// Initialize database and start server
async function startServer() {
  try {
    // Initialize database
    await database.initialize();
    console.log('✅ Database initialized successfully');

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server is running on http://localhost:${PORT}`);
      console.log(`📋 API Documentation available at http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await database.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await database.close();
  process.exit(0);
});

startServer();
