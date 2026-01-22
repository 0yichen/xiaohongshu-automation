/**
 * 浏览器管理路由
 * Browser Management Routes
 */

const express = require('express');
const router = express.Router();
const database = require('../database');
const browserService = require('../services/browserService');

/**
 * GET /api/browser/status
 * 获取浏览器状态
 */
router.get('/status', async (req, res) => {
  try {
    const status = browserService.getStatus();
    res.json({
      success: true,
      data: {
        status: status.running ? 'running' : 'stopped',
        info: {
          type: status.type,
          headless: status.headless,
          pages: status.hasPage ? 1 : 0
        },
        taskQueue: database.task.getPendingCount()
      }
    });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/start
 * 启动浏览器
 */
router.post('/start', async (req, res) => {
  try {
    const { headless = false, width = 1280, height = 800 } = req.body;
    const result = await browserService.startBrowser({ headless, width, height });
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/stop
 * 停止浏览器
 */
router.post('/stop', async (req, res) => {
  try {
    const result = await browserService.closeBrowser();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/navigate
 * 导航到指定URL
 */
router.post('/navigate', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ success: false, error: 'URL不能为空' });
    }
    const result = await browserService.navigate(url);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/clear-cookies
 * 清除Cookie
 */
router.post('/clear-cookies', async (req, res) => {
  try {
    const result = await browserService.clearCookies();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/screenshot
 * 截图
 */
router.post('/screenshot', async (req, res) => {
  try {
    const { path = '/tmp/screenshot.png' } = req.body;
    const result = await browserService.screenshot(path);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/evaluate
 * 执行 JavaScript
 */
router.post('/evaluate', async (req, res) => {
  try {
    const { script } = req.body;
    if (!script) {
      return res.status(400).json({ success: false, error: 'script不能为空' });
    }
    const result = await browserService.evaluate(script);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/click
 * 点击元素
 */
router.post('/click', async (req, res) => {
  try {
    const { selector } = req.body;
    if (!selector) {
      return res.status(400).json({ success: false, error: 'selector不能为空' });
    }
    const result = await browserService.click(selector);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/type
 * 输入文本
 */
router.post('/type', async (req, res) => {
  try {
    const { selector, text } = req.body;
    if (!selector || text === undefined) {
      return res.status(400).json({ success: false, error: 'selector和text不能为空' });
    }
    const result = await browserService.type(selector, text);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/browser/cookies
 * 获取Cookie
 */
router.get('/cookies', async (req, res) => {
  try {
    const url = req.query.url || 'https://xiaohongshu.com';
    const result = await browserService.getCookies(url);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/cookies
 * 设置Cookie
 */
router.post('/cookies', async (req, res) => {
  try {
    const { cookies } = req.body;
    const result = await browserService.setCookies(cookies);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/browser/login-status
 * 检查登录状态
 */
router.get('/login-status', async (req, res) => {
  try {
    const result = await browserService.checkLoginStatus();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/browser/open-creator
 * 打开小红书创作者中心
 */
router.post('/open-creator', async (req, res) => {
  try {
    const result = await browserService.openXiaohongshuCreator();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
