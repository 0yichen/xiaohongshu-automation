/**
 * AI服务 - 支持阿里云百练DashScope
 * AI Service for Content Rewriting
 */

const database = require('../database');

// DashScope API 配置
const DASHSCOPE_BASE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1';

// 提示词模板
const PROMPT_TEMPLATES = {
  xhs_popular: {
    title: `请为以下商品生成小红书风格的标题，要求：
1. 标题要有吸引力，使用emoji符号
2. 突出产品亮点和卖点
3. 适当使用疑问句或感叹句增加互动感
4. 控制在20-30字以内
5. 符合小红书用户的阅读习惯

商品信息：
标题：{title}
描述：{description}
价格：{price}元
标签：{tags}`,

    description: `请为以下商品生成小红书风格的正文，要求：
1. 使用小红书特有的口语化表达
2. 开头要吸引人，可以是场景引入或痛点共鸣
3. 中间介绍产品特点、使用感受和效果
4. 加入实用的干货知识或建议
5. 结尾引导互动（提问、评论等）
6. 适当使用emoji增加亲和力
7. 段落分明，便于阅读
8. 总字数控制在300-500字

商品信息：
标题：{title}
描述：{description}
价格：{price}元
标签：{tags}`,

    hashtags: `请根据商品信息生成5-8个小红书热门标签，要求：
1. 与商品相关
2. 包含品类关键词和热门搜索词
3. 标签要精准，不要过于宽泛
4. 返回JSON数组格式，不要其他内容`,

    tips: `请为以下商品生成3-5条使用小贴士或购买建议，要求：
1. 实用性强，对用户有帮助
2. 与产品特点相关
3. 简洁明了
4. 每条控制在20字以内
5. 返回JSON数组格式，不要其他内容`,

    imagePrompts: `请为以下商品生成3-5个AI绘图提示词，用于生成小红书配图，要求：
1. 描述产品使用场景或展示效果
2. 风格：清新、温馨、高颜值
3. 包含背景、光线、氛围等元素
4. 英文描述，每个提示词50-100词
5. 返回JSON数组格式，不要其他内容`
  },

  soft: {
    title: `请为以下商品生成软广风格的标题，要求：
1. 自然不刻意，避免硬广感
2. 可以从个人体验或故事角度切入
3. 突出产品带来的改变或提升
4. 控制在25-35字以内

商品信息：
标题：{title}
描述：{description}
价格：{price}元`,

    description: `请为以下商品生成软广风格的正文，要求：
1. 以个人真实体验为主线，分享使用感受
2. 不过度夸大，保留真实感
3. 自然融入产品介绍，不生硬
4. 注重情感共鸣，让读者感同身受
5. 总字数控制在400-600字`,

    hashtags: `请生成4-6个自然不刻意的标签，要求：
1. 以生活方式类标签为主
2. 弱化商业感
3. 返回JSON数组格式`,

    tips: `生成2-4条个人使用心得，要求：
1. 真实体验分享
2. 不要太商业化
3. JSON数组格式`,

    imagePrompts: `生成3-4个生活化场景的配图提示词，要求：
1. 展示真实使用场景
2. 温馨自然
3. 英文描述，JSON数组格式`
  },

  professional: {
    title: `请为以下商品生成专业测评风格的标题，要求：
1. 客观中立，不过度渲染
2. 可以包含关键数据或参数
3. 突出专业性
4. 控制在25-35字以内`,

    description: `请为以下商品生成专业测评风格的正文，要求：
1. 客观分析产品的优缺点
2. 提供具体的数据支持和对比
3. 从专业角度给出评价
4. 给出适用人群和使用场景建议
5. 总字数控制在500-800字`,

    hashtags: `生成4-6个专业测评类标签，要求：
1. 包含品类和专业测评类标签
2. 返回JSON数组格式`,

    tips: `生成3-5条专业使用建议，要求：
1. 客观专业
2. 有数据支持
3. JSON数组格式`,

    imagePrompts: `生成3-4个专业展示的配图提示词，要求：
1. 突出产品细节和特点
2. 简洁专业
3. 英文描述，JSON数组格式`
  },

  story: {
    title: `请为以下商品生成故事化风格的标题，要求：
1. 有故事感，引发好奇
2. 可以设置悬念或疑问
3. 情感化表达
4. 控制在25-35字以内`,

    description: `请为以下商品生成故事化风格的正文，要求：
1. 以一个场景或故事开场
2. 融入产品，自然引出
3. 讲述使用前后的变化
4. 注重情感表达
5. 总字数控制在400-600字`,

    hashtags: `生成4-6个情感化标签，要求：
1. 偏生活方式和情感类
2. 返回JSON数组格式`,

    tips: `生成3-4条故事化的使用心得，要求：
1. 融入情感
2. 有画面感
3. JSON数组格式`,

    imagePrompts: `生成3-4个有故事感的配图提示词，要求：
1. 有场景感和故事性
2. 温馨动人
3. 英文描述，JSON数组格式`
  },

  concise: {
    title: `请为以下商品生成简洁种草风格的标题，要求：
1. 精简明了，突出重点
2. 直接告诉用户产品亮点
3. 适当使用符号分隔
4. 控制在15-25字以内`,

    description: `请为以下商品生成简洁种草风格的正文，要求：
1. 短句为主，简洁有力
2. 突出核心卖点
3. 快速传达信息
4. 总字数控制在200-350字`,

    hashtags: `生成3-5个精准标签，要求：
1. 核心关键词
2. 返回JSON数组格式`,

    tips: `生成2-3条简洁的使用建议，要求：
1. 核心要点
2. JSON数组格式`,

    imagePrompts: `生成2-3个简洁美观的配图提示词，要求：
1. 突出产品
2. 简洁大方
3. 英文描述，JSON数组格式`
  }
};

class AIService {
  constructor() {
    // 阿里云百练 DashScope 配置
    this.dashscopeApiKey = process.env.DASHSCOPE_API_KEY;
    this.dashscopeModel = process.env.DASHSCOPE_MODEL || 'qwen-long';

    // OpenAI 配置（备用）
    this.openaiApiKey = process.env.OPENAI_API_KEY;
    this.openaiModel = process.env.OPENAI_MODEL || 'gpt-4';

    // Anthropic 配置（备用）
    this.anthropicApiKey = process.env.ANTHROPIC_API_KEY;
    this.anthropicModel = process.env.ANTHROPIC_MODEL || 'claude-3-sonnet-20240229';

    this.currentProvider = null;
  }

  /**
   * 获取当前可用的提供商
   */
  async getAvailableProvider() {
    // 优先使用阿里云百练
    if (this.dashscopeApiKey) {
      return 'dashscope';
    }
    // 其次使用 OpenAI
    if (this.openaiApiKey) {
      return 'openai';
    }
    // 最后使用 Anthropic
    if (this.anthropicApiKey) {
      return 'anthropic';
    }
    throw new Error('请至少配置一个AI API Key（阿里云百练/OpenAI/Anthropic）');
  }

  /**
   * 调用AI生成内容
   */
  async generate(prompt, options = {}) {
    const provider = await this.getAvailableProvider();
    this.currentProvider = provider;

    const maxTokens = options.maxTokens || 2000;
    const temperature = options.temperature || 0.7;

    switch (provider) {
      case 'dashscope':
        return this.callDashScope(prompt, maxTokens, temperature);
      case 'openai':
        return this.callOpenAI(prompt, maxTokens, temperature);
      case 'anthropic':
        return this.callAnthropic(prompt, maxTokens, temperature);
      default:
        throw new Error('不支持的AI提供商');
    }
  }

  /**
   * 调用阿里云百练 DashScope API（OpenAI兼容模式）
   */
  async callDashScope(prompt, maxTokens, temperature) {
    if (!this.dashscopeApiKey) {
      throw new Error('阿里云百练 API Key 未配置');
    }

    try {
      const response = await fetch(`${DASHSCOPE_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.dashscopeApiKey}`
        },
        body: JSON.stringify({
          model: this.dashscopeModel,
          messages: [
            {
              role: 'system',
              content: '你是一个专业的小红书内容创作者，擅长生成吸引人的种草文案。'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: maxTokens,
          temperature: temperature
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || `DashScope API 调用失败: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content.trim();
    } catch (error) {
      console.error('阿里云百练 API 调用失败:', error);
      throw error;
    }
  }

  /**
   * 调用OpenAI API
   */
  async callOpenAI(prompt, maxTokens, temperature) {
    if (!this.openaiApiKey) {
      throw new Error('OpenAI API Key 未配置');
    }

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.openaiApiKey}`
        },
        body: JSON.stringify({
          model: this.openaiModel,
          messages: [
            {
              role: 'system',
              content: '你是一个专业的小红书内容创作者，擅长生成吸引人的种草文案。'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: maxTokens,
          temperature: temperature
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'OpenAI API 调用失败');
      }

      const data = await response.json();
      return data.choices[0].message.content.trim();
    } catch (error) {
      console.error('OpenAI API 调用失败:', error);
      throw error;
    }
  }

  /**
   * 调用Anthropic API
   */
  async callAnthropic(prompt, maxTokens, temperature) {
    if (!this.anthropicApiKey) {
      throw new Error('Anthropic API Key 未配置');
    }

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.anthropicApiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: this.anthropicModel,
          max_tokens: maxTokens,
          temperature: temperature,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Anthropic API 调用失败');
      }

      const data = await response.json();
      return data.content[0].text.trim();
    } catch (error) {
      console.error('Anthropic API 调用失败:', error);
      throw error;
    }
  }

  /**
   * 解析JSON响应
   */
  parseJsonResponse(text) {
    try {
      // 尝试直接解析
      return JSON.parse(text);
    } catch {
      // 尝试提取JSON数组或对象
      const jsonMatch = text.match(/\[.*\]/s) || text.match(/\{.*\}/s);
      if (jsonMatch) {
        try {
          return JSON.parse(jsonMatch[0]);
        } catch {
          // 返回空数组作为默认值
          return [];
        }
      }
      return [];
    }
  }

  /**
   * 改写商品内容
   */
  async rewriteContent(params) {
    const { title, description, price, imageUrl, tags, style = 'xhs_popular', customPrompt, generateImages } = params;

    const templates = PROMPT_TEMPLATES[style] || PROMPT_TEMPLATES.xhs_popular;

    // 替换模板变量
    const replaceVariables = (template) => {
      return template
        .replace(/{title}/g, title || '')
        .replace(/{description}/g, description || '')
        .replace(/{price}/g, price || '0')
        .replace(/{tags}/g, tags || '');
    };

    try {
      // 并行生成各部分内容
      const [rewrittenTitle, rewrittenDesc, hashtagsJson, tipsJson, imagePromptsJson] = await Promise.all([
        this.generate(replaceVariables(customPrompt || templates.title)),
        this.generate(replaceVariables(templates.description)),
        this.generate(replaceVariables(templates.hashtags), { maxTokens: 500 }),
        this.generate(replaceVariables(templates.tips), { maxTokens: 500 }),
        generateImages !== false ? this.generate(replaceVariables(templates.imagePrompts), { maxTokens: 1000 }) : '[]'
      ]);

      return {
        title: rewrittenTitle,
        description: rewrittenDesc,
        hashtags: this.parseJsonResponse(hashtagsJson),
        tips: this.parseJsonResponse(tipsJson),
        imagePrompts: this.parseJsonResponse(imagePromptsJson),
        style
      };
    } catch (error) {
      console.error('AI改写失败:', error);
      throw error;
    }
  }

  /**
   * 批量改写
   */
  async rewriteBatch(commodities, style = 'xhs_popular') {
    const results = [];

    for (const commodity of commodities) {
      try {
        const result = await this.rewriteContent({
          ...commodity,
          style,
          generateImages: false
        });
        results.push({
          commodityId: commodity.id,
          success: true,
          result
        });
      } catch (error) {
        results.push({
          commodityId: commodity.id,
          success: false,
          error: error.message
        });
      }

      // 避免API限流
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return results;
  }

  /**
   * 优化已有文案
   */
  async optimizeContent(content, type = 'title') {
    let prompt = '';

    if (type === 'title') {
      prompt = `请优化以下小红书标题，使其更具吸引力：
${content}
要求：
1. 保持原意
2. 增加吸引力
3. 使用合适的emoji
4. 控制在25字以内
直接返回优化后的标题，不要其他内容`;
    } else {
      prompt = `请优化以下小红书正文，使其更具吸引力：
${content}
要求：
1. 保持原意
2. 优化表达
3. 增加互动性
4. 保持段落分明
直接返回优化后的内容，不要其他内容`;
    }

    return this.generate(prompt, { maxTokens: type === 'title' ? 100 : 1000 });
  }

  /**
   * 测试API连接
   */
  async testConnection() {
    try {
      const provider = await this.getAvailableProvider();
      const testPrompt = '你好，请简单介绍一下你自己';

      await this.generate(testPrompt, { maxTokens: 100 });

      let providerName = '';
      switch (provider) {
        case 'dashscope':
          providerName = '阿里云百练 (DashScope)';
          break;
        case 'openai':
          providerName = 'OpenAI';
          break;
        case 'anthropic':
          providerName = 'Anthropic Claude';
          break;
      }

      return {
        success: true,
        provider,
        providerName,
        message: `${providerName} API 连接测试成功！`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 获取当前使用的模型
   */
  getCurrentModel() {
    switch (this.currentProvider) {
      case 'dashscope':
        return this.dashscopeModel;
      case 'openai':
        return this.openaiModel;
      case 'anthropic':
        return this.anthropicModel;
      default:
        return null;
    }
  }
}

// 单例模式导出
module.exports = new AIService();
