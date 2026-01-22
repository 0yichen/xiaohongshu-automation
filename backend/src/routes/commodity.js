/**
 * 商品管理路由
 * Commodity Management Routes
 */

const express = require('express');
const router = express.Router();
const database = require('../database');
const xiaohongshuApi = require('../services/xiaohongshuApi');

/**
 * GET /api/commodities
 * 获取商品列表
 */
router.get('/', async (req, res, next) => {
  try {
    const { status, category, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const commodities = database.commodity.getAll({
      status,
      category,
      limit: parseInt(limit),
      offset
    });

    const total = database.commodity.count({ status, category });

    res.json({
      success: true,
      data: {
        items: commodities,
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
 * GET /api/commodities/:id
 * 获取单个商品详情
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const commodity = database.commodity.getById(id);

    if (!commodity) {
      return res.status(404).json({
        success: false,
        error: '商品不存在'
      });
    }

    // 获取关联的改写记录
    const rewrites = database.rewrite.getByCommodityId(id);
    const latestRewrite = database.rewrite.getLatestByCommodityId(id);

    res.json({
      success: true,
      data: {
        ...commodity,
        rewrites,
        latestRewrite
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/commodities/fetch
 * 从小红书后台API采集商品
 */
router.post('/fetch', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, category } = req.body;

    res.json({
      success: true,
      message: '正在从小红书后台采集商品，请稍候...',
      data: {
        status: 'processing',
        estimatedTime: '30-60秒'
      }
    });

    // 异步执行采集任务
    (async () => {
      try {
        const result = await xiaohongshuApi.fetchCommodities({
          page,
          limit,
          category
        });

        // 保存到数据库
        if (result.items && result.items.length > 0) {
          for (const item of result.items) {
            database.commodity.create({
              commodityId: item.id,
              title: item.title,
              description: item.description,
              price: item.price,
              originalPrice: item.originalPrice,
              imageUrl: item.imageUrl,
              detailUrl: item.detailUrl,
              category: item.category,
              tags: item.tags?.join(','),
              salesCount: item.salesCount,
              status: 'pending'
            });
          }
        }

        console.log(`✅ 成功采集 ${result.items?.length || 0} 个商品`);
      } catch (error) {
        console.error('❌ 采集商品失败:', error);
      }
    })();

  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/commodities/add
 * 手动添加商品链接
 */
router.post('/add', async (req, res, next) => {
  try {
    const { url, title, description, price, imageUrl } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: '商品链接不能为空'
      });
    }

    // 从链接中提取商品ID
    const commodityId = extractCommodityId(url);

    // 保存到数据库
    const result = database.commodity.create({
      commodityId,
      title: title || '未命名商品',
      description: description || '',
      price: price || 0,
      originalPrice: price || 0,
      imageUrl: imageUrl || '',
      detailUrl: url,
      category: 'manual',
      tags: '',
      status: 'pending'
    });

    res.json({
      success: true,
      data: {
        id: result.lastInsertRowid,
        commodityId,
        message: '商品添加成功'
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/commodities/batch-add
 * 批量添加商品链接
 */
router.post('/batch-add', async (req, res, next) => {
  try {
    const { urls } = req.body;

    if (!Array.isArray(urls) || urls.length === 0) {
      return res.status(400).json({
        success: false,
        error: '请提供商品链接数组'
      });
    }

    const results = {
      success: [],
      failed: []
    };

    for (const url of urls) {
      try {
        const commodityId = extractCommodityId(url);
        
        // 检查是否已存在
        const existing = database.commodity.getByCommodityId(commodityId);
        if (existing) {
          results.failed.push({
            url,
            error: '商品已存在'
          });
          continue;
        }

        const result = database.commodity.create({
          commodityId,
          title: '待编辑商品',
          description: '',
          price: 0,
          originalPrice: 0,
          imageUrl: '',
          detailUrl: url,
          category: 'manual',
          tags: '',
          status: 'pending'
        });

        results.success.push({
          url,
          id: result.lastInsertRowid
        });
      } catch (err) {
        results.failed.push({
          url,
          error: err.message
        });
      }
    }

    res.json({
      success: true,
      data: results,
      message: `成功添加 ${results.success.length} 个商品，${results.failed.length} 个失败`
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/commodities/:id
 * 更新商品信息
 */
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, price, imageUrl, category, tags, status } = req.body;

    const db = database.getDb();
    const stmt = db.prepare(`
      UPDATE commodities 
      SET title = ?, description = ?, price = ?, image_url = ?, 
          category = ?, tags = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    stmt.run(title, description, price, imageUrl, category, tags, status, id);

    const updated = database.commodity.getById(id);

    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/commodities/:id
 * 删除商品
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    database.commodity.delete(id);

    res.json({
      success: true,
      message: '商品删除成功'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/commodities/:id/sync
 * 同步商品信息
 */
router.post('/:id/sync', async (req, res, next) => {
  try {
    const { id } = req.params;
    const commodity = database.commodity.getById(id);

    if (!commodity) {
      return res.status(404).json({
        success: false,
        error: '商品不存在'
      });
    }

    // 从API同步商品信息
    const updatedInfo = await xiaohongshuApi.getCommodityDetail(commodity.commodityId);

    if (updatedInfo) {
      const db = database.getDb();
      const stmt = db.prepare(`
        UPDATE commodities 
        SET title = ?, description = ?, price = ?, original_price = ?,
            image_url = ?, sales_count = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `);

      stmt.run(
        updatedInfo.title,
        updatedInfo.description,
        updatedInfo.price,
        updatedInfo.originalPrice,
        updatedInfo.imageUrl,
        updatedInfo.salesCount,
        id
      );
    }

    const updated = database.commodity.getById(id);

    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    next(error);
  }
});

/**
 * 从URL提取商品ID
 */
function extractCommodityId(url) {
  // 小红书商品链接格式: https://www.xiaohongshu.com/explore/xxxxx
  // 或: https://item.xiaohongshu.com/xxxxx
  const patterns = [
    /xiaohongshu\.com\/explore\/([a-zA-Z0-9]+)/,
    /item\.xiaohongshu\.com\/([a-zA-Z0-9]+)/,
    /\/goods\/([a-zA-Z0-9]+)/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }

  // 如果无法提取，生成唯一ID
  return 'manual_' + Date.now().toString(36);
}

module.exports = router;
