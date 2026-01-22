/**
 * 浏览器服务 - 使用 Playwright 实现真正的浏览器自动化
 * Browser Service with Playwright
 */

const { chromium, firefox, webkit } = require('playwright');

let browser = null;
let page = null;
let context = null;

class BrowserService {
  constructor() {
    this.browserType = process.env.BROWSER_TYPE || 'chromium';
    this.headless = process.env.HEADLESS_MODE !== 'true'; // 默认可视化模式
  }

  /**
   * 启动浏览器
   */
  async startBrowser(options = {}) {
    if (browser) {
      return { success: true, message: '浏览器已经在运行中' };
    }

    try {
      const { headless = this.headless, width = 1280, height = 800 } = options;

      console.log(`启动浏览器: ${this.browserType}, 无头模式: ${headless}`);

      // 创建浏览器实例
      switch (this.browserType) {
        case 'firefox':
          browser = await firefox.launch({ headless });
          break;
        case 'webkit':
          browser = await webkit.launch({ headless });
          break;
        default:
          browser = await chromium.launch({
            headless,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
          });
      }

      // 创建浏览器上下文
      context = await browser.newContext({
        viewport: { width, height },
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      });

      // 创建页面
      page = await context.newPage();

      // 设置默认导航超时
      page.setDefaultTimeout(30000);

      // 监听控制台消息
      page.on('console', msg => {
        console.log(`[浏览器控制台] ${msg.text()}`);
      });

      // 监听页面错误
      page.on('pageerror', error => {
        console.error(`[页面错误] ${error.message}`);
      });

      return {
        success: true,
        message: '浏览器启动成功',
        data: {
          type: this.browserType,
          headless,
          viewport: { width, height }
        }
      };
    } catch (error) {
      console.error('启动浏览器失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 关闭浏览器
   */
  async closeBrowser() {
    try {
      if (page) {
        await page.close();
        page = null;
      }
      if (context) {
        await context.close();
        context = null;
      }
      if (browser) {
        await browser.close();
        browser = null;
      }
      return { success: true, message: '浏览器已关闭' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 获取浏览器状态
   */
  getStatus() {
    return {
      running: !!browser,
      type: this.browserType,
      headless: this.headless,
      hasPage: !!page
    };
  }

  /**
   * 导航到指定URL
   */
  async navigate(url) {
    if (!page) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      await page.goto(url, { waitUntil: 'networkidle' });
      return { success: true, message: '导航成功', data: { url } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 获取页面内容
   */
  async getPageContent() {
    if (!page) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      const content = await page.content();
      return { success: true, data: { content } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 执行 JavaScript
   */
  async evaluate(script) {
    if (!page) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      const result = await page.evaluate(script);
      return { success: true, data: { result } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 等待元素并点击
   */
  async click(selector, options = {}) {
    if (!page) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      await page.click(selector, { timeout: 10000, ...options });
      return { success: true, message: '点击成功' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 输入文本
   */
  async type(selector, text, options = {}) {
    if (!page) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      await page.fill(selector, text);
      return { success: true, message: '输入成功' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 等待元素出现
   */
  async waitForSelector(selector, options = {}) {
    if (!page) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      await page.waitForSelector(selector, { timeout: 10000, ...options });
      return { success: true, message: '元素已找到' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 截图
   */
  async screenshot(path = '/tmp/screenshot.png') {
    if (!page) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      await page.screenshot({ path });
      return { success: true, data: { path } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 获取 cookies
   */
  async getCookies(url) {
    if (!context) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      const cookies = await context.cookies(url);
      return { success: true, data: { cookies } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 清除 cookies
   */
  async clearCookies() {
    if (!context) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      await context.clearCookies();
      return { success: true, message: 'Cookies已清除' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 设置 cookies
   */
  async setCookies(cookies) {
    if (!context) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      await context.addCookies(cookies);
      return { success: true, message: 'Cookies已设置' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 检查登录状态
   */
  async checkLoginStatus() {
    if (!page) {
      return { success: false, error: '浏览器未启动' };
    }

    try {
      const url = page.url();
      const content = await page.content();

      // 检查是否已登录（通过URL和页面内容判断）
      const isLoggedIn = !content.includes('登录') && !content.includes('login');

      return {
        success: true,
        data: {
          loggedIn: isLoggedIn,
          url,
          message: isLoggedIn ? '已登录' : '未登录'
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 打开小红书创作者中心并等待登录
   */
  async openXiaohongshuCreator() {
    if (!browser) {
      await this.startBrowser();
    }

    await this.navigate('https://creator.xiaohongshu.com/');
    await this.waitForSelector('body');

    return {
      success: true,
      message: '已打开小红书创作者中心，请在浏览器中完成登录'
    };
  }
}

// 单例模式
module.exports = new BrowserService();
