/**
 * 发布服务 - 浏览器自动化
 * Publishing Service with Browser Automation
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

class PublishService {
  constructor() {
    this.browser = null;
    this.context = null;
    this.page = null;
    this.userDataDir = path.join(__dirname, '../../data/browser-profile');
    this.headlessMode = process.env.HEADLESS_MODE === 'true';
    this.browserType = process.env.BROWSER_TYPE || 'chromium';
    
    // 确保用户数据目录存在
    if (!fs.existsSync(this.userDataDir)) {
      fs.mkdirSync(this.userDataDir, { recursive: true });
    }
  }

  /**
   * 初始化浏览器
   */
  async initBrowser() {
    if (this.browser) {
      return this.browser;
    }

    try {
      const launchOptions = {
        headless: this.headlessMode,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--window-size=1280,800'
        ]
      };

      // 根据浏览器类型选择
      switch (this.browserType) {
        case 'firefox':
          this.browser = await firefox.launch(launchOptions);
          break;
        case 'webkit':
          this.browser = await webkit.launch(launchOptions);
          break;
        default:
          this.browser = await chromium.launch(launchOptions);
      }

      // 创建持久化上下文（保存登录状态）
      this.context = await this.browser.newContext({
        viewport: { width: 1280, height: 800 },
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        storageState: path.join(this.userDataDir, 'storage.json')
      });

      this.page = await this.context.newPage();

      // 设置全局超时
      this.page.setDefaultTimeout(60000);

      console.log('✅ 浏览器初始化成功');
      return this.browser;
    } catch (error) {
      console.error('❌ 浏览器初始化失败:', error);
      throw error;
    }
  }

  /**
   * 关闭浏览器
   */
  async closeBrowser() {
    if (this.browser) {
      // 保存登录状态
      if (this.context) {
        await this.context.storageState({ 
          path: path.join(this.userDataDir, 'storage.json') 
        });
      }
      
      await this.browser.close();
      this.browser = null;
      this.context = null;
      this.page = null;
      console.log('✅ 浏览器已关闭');
    }
  }

  /**
   * 检查登录状态
   */
  async checkLoginStatus() {
    try {
      await this.initBrowser();
      
      // 访问小红书创作者中心
      await this.page.goto('https://creator.xiaohongshu.com', { waitUntil: 'networkidle' });
      
      // 检查是否存在登录后的元素
      const isLoggedIn = await this.page.locator('[class*="user"]').count() > 0 ||
                         await this.page.locator('[class*="avatar"]').count() > 0 ||
                         await this.page.locator('text=发布笔记').count() > 0;

      if (isLoggedIn) {
        // 获取用户信息
        const userInfo = await this.getUserInfo();
        return {
          isLoggedIn: true,
          userInfo
        };
      }

      return {
        isLoggedIn: false,
        message: '未检测到登录状态，请先登录'
      };
    } catch (error) {
      console.error('检查登录状态失败:', error);
      return {
        isLoggedIn: false,
        error: error.message
      };
    }
  }

  /**
   * 获取用户信息
   */
  async getUserInfo() {
    try {
      // 尝试获取用户名
      const userNameSelectors = [
        '[class*="nickname"]',
        '[class*="username"]',
        '.user-name',
        '.profile-name'
      ];

      for (const selector of userNameSelectors) {
        const element = this.page.locator(selector).first();
        if (await element.count() > 0) {
          return {
            name: await element.textContent()
          };
        }
      }

      return { name: '未知用户' };
    } catch {
      return { name: '未知用户' };
    }
  }

  /**
   * 触发登录流程
   */
  async triggerLogin() {
    try {
      await this.initBrowser();
      
      // 打开登录页面
      await this.page.goto('https://www.xiaohongshu.com', { waitUntil: 'networkidle' });
      
      // 点击登录按钮
      const loginButton = this.page.locator('text=登录').first();
      if (await loginButton.count() > 0) {
        await loginButton.click();
        await this.page.waitForTimeout(2000);
      }

      console.log('✅ 已打开登录页面，请在浏览器中完成登录');
      
      // 等待用户手动登录
      await this.waitForLogin();
      
    } catch (error) {
      console.error('登录流程异常:', error);
      throw error;
    }
  }

  /**
   * 等待用户登录
   */
  async waitForLogin(timeout = 120000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      // 检查是否登录成功
      const url = this.page.url();
      
      if (url.includes('xiaohongshu.com') && 
          !url.includes('login') && 
          !url.includes('passport')) {
        
        // 再次检查登录元素
        const isLoggedIn = await this.page.locator('text=发布笔记').count() > 0 ||
                           await this.page.locator('[class*="user"]').count() > 0;
        
        if (isLoggedIn) {
          // 保存登录状态
          await this.context.storageState({ 
            path: path.join(this.userDataDir, 'storage.json') 
          });
          console.log('✅ 登录成功！');
          return true;
        }
      }
      
      await this.page.waitForTimeout(5000);
    }
    
    throw new Error('登录超时，请重新尝试');
  }

  /**
   * 退出登录
   */
  async logout() {
    try {
      await this.initBrowser();
      
      // 访问设置页面或清除存储
      await this.page.goto('https://www.xiaohongshu.com/settings', { waitUntil: 'networkidle' });
      
// 清除登录状态
      await this.context.clearCookies();
      
      // 删除存储文件
      const storageFile = path.join(this.userDataDir, 'storage.json');
      if (fs.existsSync(storageFile)) {
        fs.unlinkSync(storageFile);
      }
      
      console.log('✅ 已退出登录');
    } catch (error) {
      console.error('退出登录失败:', error);
      throw error;
    }
  }

  /**
   * 发布笔记
   */
  async publishNote(params) {
    const { commodity, rewrite } = params;

    try {
      await this.initBrowser();
      
      // 检查登录状态
      const loginStatus = await this.checkLoginStatus();
      if (!loginStatus.isLoggedIn) {
        throw new Error('请先登录小红书账号');
      }

      // 访问创作者中心
      await this.page.goto('https://creator.xiaohongshu.com', { waitUntil: 'networkidle' });

      // 点击发布笔记
      const publishButton = this.page.locator('text=发布笔记').first();
      if (await publishButton.count() > 0) {
        await publishButton.click();
        await this.page.waitForTimeout(2000);
      }

      // 切换到图文模式
      const imageModeButton = this.page.locator('text=图文').first();
      if (await imageModeButton.count() > 0) {
        await imageModeButton.click();
        await this.page.waitForTimeout(1500);
      }

      // 上传封面图（如果有本地图片）
      if (commodity.localCoverImage) {
        const coverInput = this.page.locator('input[type="file"]').first();
        if (await coverInput.count() > 0) {
          await coverInput.setInputFiles(commodity.localCoverImage);
          await this.page.waitForTimeout(2000);
        }
      }

      // 填写标题
      const titleInput = this.page.locator('[contenteditable="true"]').first();
      if (await titleInput.count() > 0) {
        await titleInput.click();
        await this.page.waitForTimeout(500);
        
        // 清空原有内容
        await this.page.keyboard.press('Control+A');
        await this.page.keyboard.press('Backspace');
        
        // 输入新标题
        await this.page.keyboard.type(rewrite.rewrittenTitle);
      }

      // 填写正文内容
      const contentInput = this.page.locator('[contenteditable="true"]').nth(1);
      if (await contentInput.count() > 0) {
        await contentInput.click();
        await this.page.waitForTimeout(500);
        
        // 组装正文内容
        let fullContent = rewrite.rewrittenDescription;
        
        // 添加使用小贴士
        if (rewrite.tips && Array.isArray(rewrite.tips)) {
          fullContent += '\n\n💡 使用小贴士：\n';
          rewrite.tips.forEach(tip => {
            fullContent += `• ${tip}\n`;
          });
        }
        
        // 添加商品链接
        if (commodity.detailUrl) {
          fullContent += `\n📎 商品链接：${commodity.detailUrl}`;
        }
        
        await this.page.keyboard.type(fullContent);
      }

      // 添加话题标签
      if (rewrite.hashtags && Array.isArray(rewrite.hashtags)) {
        const tagInput = this.page.locator('input[placeholder*="标签"]').first();
        if (await tagInput.count() > 0) {
          for (const tag of rewrite.hashtags.slice(0, 5)) {
            await tagInput.fill(tag.replace('#', ''));
            await this.page.waitForTimeout(500);
            await this.page.keyboard.press('Enter');
            await this.page.waitForTimeout(300);
          }
        }
      }

      // 等待内容加载
      await this.page.waitForTimeout(2000);

      // 点击发布按钮
      const submitButton = this.page.locator('text=发布').last();
      if (await submitButton.count() > 0) {
        await submitButton.click();
        
        // 等待发布完成
        await this.page.waitForTimeout(3000);
        
        // 检查是否发布成功
        const successMessage = await this.page.locator('text=发布成功').count();
        const noteUrl = await this.getPublishedNoteUrl();
        
        if (successMessage > 0 || noteUrl) {
          console.log('✅ 笔记发布成功!');
          return {
            success: true,
            publishUrl: noteUrl || `https://www.xiaohongshu.com/explore/`,
            message: '发布成功'
          };
        }
      }

      throw new Error('发布过程出现异常，请手动检查');
    } catch (error) {
      console.error('❌ 笔记发布失败:', error);
      throw error;
    }
  }

  /**
   * 获取已发布笔记的URL
   */
  async getPublishedNoteUrl() {
    try {
      // 尝试从当前URL获取
      const url = this.page.url();
      if (url.includes('xiaohongshu.com/explore/')) {
        return url;
      }

      // 尝试从弹窗或提示中获取
      const successElements = this.page.locator('[class*="success"]').all();
      for (const element of successElements) {
        const href = await element.getAttribute('href');
        if (href && href.includes('xiaohongshu.com/explore/')) {
          return href;
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  /**
   * 批量发布
   */
  async publishBatch(tasks) {
    const results = [];

    for (const task of tasks) {
      try {
        const result = await this.publishNote(task);
        results.push({
          commodityId: task.commodity.id,
          success: true,
          result
        });

        // 发布间隔，避免被限制
        await this.page.waitForTimeout(5000);
      } catch (error) {
        results.push({
          commodityId: task.commodity.id,
          success: false,
          error: error.message
        });
      }
    }

    return results;
  }

  /**
   * 下载商品图片用于发布
   */
  async downloadCommodityImage(imageUrl, commodityId) {
    try {
      const imageDir = path.join(__dirname, '../../data/images');
      if (!fs.existsSync(imageDir)) {
        fs.mkdirSync(imageDir, { recursive: true });
      }

      const imagePath = path.join(imageDir, `${commodityId}.jpg`);
      
      const response = await fetch(imageUrl);
      const buffer = await response.arrayBuffer();
      
      fs.writeFileSync(imagePath, Buffer.from(buffer));
      
      return imagePath;
    } catch (error) {
      console.error('下载图片失败:', error);
      return null;
    }
  }

  /**
   * 截图保存（用于调试）
   */
  async takeScreenshot(name) {
    try {
      const screenshotDir = path.join(__dirname, '../../data/screenshots');
      if (!fs.existsSync(screenshotDir)) {
        fs.mkdirSync(screenshotDir, { recursive: true });
      }

      const screenshotPath = path.join(screenshotDir, `${name}-${Date.now()}.png`);
      await this.page.screenshot({ path: screenshotPath, fullPage: true });
      
      console.log(`截图已保存: ${screenshotPath}`);
      return screenshotPath;
    } catch (error) {
      console.error('截图失败:', error);
      return null;
    }
  }
}

// 单例模式导出
module.exports = new PublishService();
