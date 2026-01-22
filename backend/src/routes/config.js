/**
 * 系统配置路由
 * System Configuration Routes
 */

const express = require('express');
const router = express.Router();
const database = require('../database');

/**
 * GET /api/config
 * 获取所有配置
 */
router.get('/', (req, res) => {
  try {
    const config = database.config.getAll();

    // 敏感信息脱敏
    if (config.openaiApiKey) {
      config.openaiApiKey = maskApiKey(config.openaiApiKey);
    }
    if (config.anthropicApiKey) {
      config.anthropicApiKey = maskApiKey(config.anthropicApiKey);
    }
    if (config.xiaohongshuAppSecret) {
      config.xiaohongshuAppSecret = '********';
    }

    res.json({
      success: true,
      data: config
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/config
 * 保存配置（支持多种配置格式）
 */
router.post('/', async (req, res) => {
  try {
    const configData = req.body;

    // 支持单配置和批量配置
    const configToSave = configData.ai || configData.config || configData;

    for (const [key, value] of Object.entries(configToSave)) {
      database.config.set(key, value);
    }

    res.json({
      success: true,
      message: '配置保存成功'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/config/test-ai
 * 测试AI连接
 */
router.post('/test-ai', async (req, res) => {
  try {
    const aiService = require('../services/aiService');
    await aiService.selectProvider();
    res.json({
      success: true,
      message: 'AI 服务连接成功'
    });
  } catch (error) {
    res.json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/config/:key
 * 删除配置项
 */
router.delete('/:key', (req, res) => {
  try {
    const { key } = req.params;

    const allowedKeys = [
      'openaiApiKey',
      'anthropicApiKey',
      'xiaohongshuAppSecret'
    ];

    if (!allowedKeys.includes(key)) {
      return res.status(400).json({
        success: false,
        error: '此配置项不允许删除'
      });
    }

    // 删除配置实际上是设置为空
    database.config.set(key, '');

    res.json({
      success: true,
      message: '配置已清空'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 辅助函数：脱敏API密钥
 */
function maskApiKey(key) {
  if (!key || key.length < 8) return '********';
  return key.substring(0, 4) + '********' + key.substring(key.length - 4);
}

module.exports = router;
