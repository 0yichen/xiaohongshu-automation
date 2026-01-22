/**
 * AI改写路由
 * AI Content Rewriting Routes
 */

const express = require('express');
const router = express.Router();
const database = require('../database');
const aiService = require('../services/aiService');

/**
 * POST /api/ai/rewrite
 * AI改写商品文案
 */
router.post('/rewrite', async (req, res, next) => {
  try {
    const { 
      commodityId, 
      style = 'xhs_popular',  // xhs_popular: 小红书爆款风格, soft: 软广风格, professional: 专业测评
      customPrompt,
      generateImages = true
    } = req.body;

    if (!commodityId) {
      return res.status(400).json({
        success: false,
        error: '商品ID不能为空'
      });
    }

    // 获取商品信息
    const commodity = database.commodity.getById(commodityId);
    if (!commodity) {
      return res.status(404).json({
        success: false,
        error: '商品不存在'
      });
    }

    // 调用AI改写服务
    const rewriteResult = await aiService.rewriteContent({
      title: commodity.title,
      description: commodity.description,
      price: commodity.price,
      imageUrl: commodity.imageUrl,
      tags: commodity.tags,
      style,
      customPrompt,
      generateImages
    });

    // 保存改写结果
    const result = database.rewrite.create({
      commodityId,
      originalTitle: commodity.title,
      rewrittenTitle: rewriteResult.title,
      originalDesc: commodity.description,
      rewrittenDesc: rewriteResult.description,
      hashtags: rewriteResult.hashtags?.join(','),
      tips: rewriteResult.tips?.join('\n'),
      imagePrompts: JSON.stringify(rewriteResult.imagePrompts),
      status: 'draft'
    });

    res.json({
      success: true,
      data: {
        id: result.lastInsertRowid,
        ...rewriteResult,
        message: 'AI改写完成'
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/rewrite-batch
 * 批量AI改写多个商品
 */
router.post('/rewrite-batch', async (req, res, next) => {
  try {
    const { 
      commodityIds, 
      style = 'xhs_popular',
      customPrompt 
    } = req.body;

    if (!Array.isArray(commodityIds) || commodityIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: '请提供商品ID数组'
      });
    }

    const results = {
      success: [],
      failed: []
    };

    for (const commodityId of commodityIds) {
      try {
        const commodity = database.commodity.getById(commodityId);
        if (!commodity) {
          results.failed.push({
            commodityId,
            error: '商品不存在'
          });
          continue;
        }

        const rewriteResult = await aiService.rewriteContent({
          title: commodity.title,
          description: commodity.description,
          price: commodity.price,
          imageUrl: commodity.imageUrl,
          tags: commodity.tags,
          style,
          customPrompt,
          generateImages: false
        });

        const result = database.rewrite.create({
          commodityId,
          originalTitle: commodity.title,
          rewrittenTitle: rewriteResult.title,
          originalDesc: commodity.description,
          rewrittenDesc: rewriteResult.description,
          hashtags: rewriteResult.hashtags?.join(','),
          tips: rewriteResult.tips?.join('\n'),
          imagePrompts: JSON.stringify(rewriteResult.imagePrompts),
          status: 'draft'
        });

        results.success.push({
          commodityId,
          rewriteId: result.lastInsertRowid
        });

        // 避免API限流，添加延迟
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (err) {
        results.failed.push({
          commodityId,
          error: err.message
        });
      }
    }

    res.json({
      success: true,
      data: results,
      message: `成功改写 ${results.success.length} 个商品，${results.failed.length} 个失败`
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/ai/rewrite/:id
 * 获取改写结果
 */
router.get('/rewrite/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const rewrite = database.rewrite.getById(id);

    if (!rewrite) {
      return res.status(404).json({
        success: false,
        error: '改写记录不存在'
      });
    }

    res.json({
      success: true,
      data: {
        ...rewrite,
        imagePrompts: rewrite.image_prompts ? JSON.parse(rewrite.image_prompts) : []
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/ai/rewrite/:id
 * 更新改写结果（手动编辑）
 */
router.put('/rewrite/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rewrittenTitle, rewrittenDesc, hashtags, tips, imagePrompts, status } = req.body;

    const result = database.rewrite.update(id, {
      rewritten_title: rewrittenTitle,
      rewritten_desc: rewrittenDesc,
      hashtags: Array.isArray(hashtags) ? hashtags.join(',') : hashtags,
      tips: Array.isArray(tips) ? tips.join('\n') : tips,
      image_prompts: JSON.stringify(imagePrompts),
      status
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        error: '改写记录不存在'
      });
    }

    const updated = database.rewrite.getById(id);

    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/ai/rewrite/:id
 * 删除改写记录
 */
router.delete('/rewrite/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    database.rewrite.delete(id);

    res.json({
      success: true,
      message: '改写记录删除成功'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/generate-images
 * 生成AI图片
 */
router.post('/generate-images', async (req, res, next) => {
  try {
    const { rewriteId, count = 4 } = req.body;

    if (!rewriteId) {
      return res.status(400).json({
        success: false,
        error: '改写ID不能为空'
      });
    }

    const rewrite = database.rewrite.getById(rewriteId);
    if (!rewrite) {
      return res.status(404).json({
        success: false,
        error: '改写记录不存在'
      });
    }

    const imagePrompts = JSON.parse(rewrite.image_prompts || '[]');
    const prompts = imagePrompts.slice(0, count);

    if (prompts.length === 0) {
      return res.status(400).json({
        success: false,
        error: '没有可用的图片提示词'
      });
    }

    // 调用AI图片生成服务
    const imageUrls = await aiService.generateImages(prompts);

    res.json({
      success: true,
      data: {
        rewriteId,
        images: imageUrls,
        message: `成功生成 ${imageUrls.length} 张图片`
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/preview
 * 预览改写效果
 */
router.post('/preview', async (req, res, next) => {
  try {
    const { 
      title, 
      description, 
      price, 
      style = 'xhs_popular',
      customPrompt 
    } = req.body;

    const preview = await aiService.rewriteContent({
      title,
      description,
      price,
      style,
      customPrompt,
      generateImages: false
    });

    res.json({
      success: true,
      data: preview
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/ai/styles
 * 获取可用的改写风格
 */
router.get('/styles', (req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 'xhs_popular',
        name: '小红书爆款风格',
        description: '吸引眼球的标题 + 情感化文案 + 实用干货',
        icon: '🔥'
      },
      {
        id: 'soft',
        name: '软广风格',
        description: '自然种草，不突兀，分享真实使用体验',
        icon: '🌿'
      },
      {
        id: 'professional',
        name: '专业测评风格',
        description: '客观公正的产品测评，理性分析优缺点',
        icon: '📊'
      },
      {
        id: 'story',
        name: '故事化风格',
        description: '通过故事场景展示产品，更易引发共鸣',
        icon: '📖'
      },
      {
        id: 'concise',
        name: '简洁种草风格',
        description: '精简明了，突出重点，快速促成转化',
        icon: '⚡'
      }
    ]
  });
});

/**
 * GET /api/ai/templates
 * 获取常用提示词模板
 */
router.get('/templates', (req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 'beauty',
        name: '美妆护肤',
        prompt: '请用小红书爆款风格改写，标题要吸引人，文案要突出产品功效和使用感受，适当添加护肤干货知识。'
      },
      {
        id: 'food',
        name: '美食零食',
        prompt: '请用小红书爆款风格改写，突出口感描述，营造代入感，可以加入美食制作场景或搭配推荐。'
      },
      {
        id: 'electronics',
        name: '数码电子',
        prompt: '请用专业测评风格改写，客观分析产品优缺点，加入实际使用场景和数据支持。'
      },
      {
        id: 'clothing',
        name: '服饰穿搭',
        prompt: '请用小红书爆款风格改写，强调搭配建议和穿搭技巧，加入身材适配建议。'
      },
      {
        id: 'home',
        name: '家居生活',
        prompt: '请用故事化风格改写，营造温馨的家居氛围，展示实际使用场景和提升生活品质的感受。'
      }
    ]
  });
});

/**
 * GET /api/ai/rewrites
 * 获取改写记录列表
 */
router.get('/rewrites', (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, commodityId } = req.query;
    const offset = (page - 1) * limit;

    let sql = `
      SELECT r.*, c.title as commodity_title, c.image_url, c.price
      FROM rewrites r
      JOIN commodities c ON r.commodity_id = c.id
    `;
    const params = [];
    const conditions = [];

    if (status) {
      conditions.push('r.status = ?');
      params.push(status);
    }

    if (commodityId) {
      conditions.push('r.commodity_id = ?');
      params.push(commodityId);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const rewrites = database.queryAll(sql, params);

    // Get total count
    let countSql = `SELECT COUNT(*) as count FROM rewrites r`;
    if (conditions.length > 0) {
      countSql += ' WHERE ' + conditions.join(' AND ');
    }
    const countResult = database.queryOne(countSql, conditions.length > 0 ? params.slice(0, -2) : []);
    const total = countResult?.count || 0;

    res.json({
      success: true,
      data: {
        items: rewrites,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/generate-images
 * 生成AI图片（添加DALL-E支持）
 */
router.post('/generate-images', async (req, res, next) => {
  try {
    const { rewriteId, count = 4 } = req.body;

    if (!rewriteId) {
      return res.status(400).json({
        success: false,
        error: '改写ID不能为空'
      });
    }

    const rewrite = database.rewrite.getById(rewriteId);
    if (!rewrite) {
      return res.status(404).json({
        success: false,
        error: '改写记录不存在'
      });
    }

    const imagePrompts = JSON.parse(rewrite.image_prompts || '[]');
    const prompts = imagePrompts.slice(0, count);

    if (prompts.length === 0) {
      return res.status(400).json({
        success: false,
        error: '没有可用的图片提示词'
      });
    }

    // 调用AI图片生成服务
    const imageUrls = await aiService.generateImages(prompts);

    res.json({
      success: true,
      data: {
        rewriteId,
        images: imageUrls,
        message: `成功生成 ${imageUrls.length} 张图片`
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
