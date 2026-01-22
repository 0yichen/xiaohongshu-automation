/**
 * 发布管理路由
 * Publishing Management Routes
 */

const express = require('express');
const router = express.Router();
const database = require('../database');
const publishService = require('../services/publishService');

/**
 * POST /api/publish/single
 * 发布单篇笔记
 */
router.post('/single', async (req, res, next) => {
  try {
    const { commodityId, rewriteId } = req.body;

    if (!commodityId) {
      return res.status(400).json({
        success: false,
        error: '商品ID不能为空'
      });
    }

    // 获取商品和改写信息
    const commodity = database.commodity.getById(commodityId);
    if (!commodity) {
      return res.status(404).json({
        success: false,
        error: '商品不存在'
      });
    }

    let rewrite = null;
    if (rewriteId) {
      rewrite = database.rewrite.getById(rewriteId);
    } else {
      rewrite = database.rewrite.getLatestByCommodityId(commodityId);
    }

    if (!rewrite) {
      return res.status(400).json({
        success: false,
        error: '请先进行AI改写或指定改写ID'
      });
    }

    // 创建发布记录
    const record = database.publish.create({
      commodityId,
      rewriteId: rewrite.id,
      status: 'pending'
    });

    // 异步执行发布任务
    (async () => {
      try {
        database.publish.updateStatus(record.lastInsertRowid, 'processing');
        database.publish.markStarted(record.lastInsertRowid);

        const result = await publishService.publishNote({
          commodity,
          rewrite: {
            ...rewrite,
            imagePrompts: JSON.parse(rewrite.image_prompts || '[]')
          }
        });

        database.publish.updateStatus(record.lastInsertRowid, 'completed', null);
        database.publish.markCompleted(record.lastInsertRowid);

        // 更新商品状态
        database.commodity.updateStatus(commodityId, 'published');

        console.log('✅ 笔记发布成功:', result.publishUrl);
      } catch (error) {
        database.publish.updateStatus(record.lastInsertRowid, 'failed', error.message);
        database.publish.markCompleted(record.lastInsertRowid, error.message);
        console.error('❌ 笔记发布失败:', error);
      }
    })();

    res.json({
      success: true,
      data: {
        recordId: record.lastInsertRowid,
        message: '发布任务已加入队列，请稍候...'
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/publish/batch
 * 批量发布
 */
router.post('/batch', async (req, res, next) => {
  try {
    const { items, concurrent = 1 } = req.body;
    // items: [{ commodityId, rewriteId? }]

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: '请提供发布任务列表'
      });
    }

    const results = {
      queued: [],
      failed: []
    };

    for (const item of items) {
      try {
        const commodity = database.commodity.getById(item.commodityId);
        if (!commodity) {
          results.failed.push({
            commodityId: item.commodityId,
            error: '商品不存在'
          });
          continue;
        }

        let rewrite = null;
        if (item.rewriteId) {
          rewrite = database.rewrite.getById(item.rewriteId);
        } else {
          rewrite = database.rewrite.getLatestByCommodityId(item.commodityId);
        }

        if (!rewrite) {
          results.failed.push({
            commodityId: item.commodityId,
            error: '没有可用的改写记录'
          });
          continue;
        }

        const record = database.publish.create({
          commodityId: item.commodityId,
          rewriteId: rewrite.id,
          status: 'pending'
        });

        results.queued.push({
          commodityId: item.commodityId,
          recordId: record.lastInsertRowid
        });

        // 异步执行发布
        (async () => {
          try {
            database.publish.updateStatus(record.lastInsertRowid, 'processing');

            await publishService.publishNote({
              commodity,
              rewrite: {
                ...rewrite,
                imagePrompts: JSON.parse(rewrite.image_prompts || '[]')
              }
            });

            database.publish.updateStatus(record.lastInsertRowid, 'completed');
            database.commodity.updateStatus(item.commodityId, 'published');
          } catch (error) {
            database.publish.updateStatus(record.lastInsertRowid, 'failed', error.message);
          }
        })();

        // 避免发布过于频繁
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (err) {
        results.failed.push({
          commodityId: item.commodityId,
          error: err.message
        });
      }
    }

    res.json({
      success: true,
      data: results,
      message: `已加入 ${results.queued.length} 个发布任务`
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/publish/records
 * 获取发布记录列表
 */
router.get('/records', (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  const records = database.publish.getAll({
    status,
    limit: parseInt(limit),
    offset
  });

  res.json({
    success: true,
    data: {
      items: records,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    }
  });
});

/**
 * GET /api/publish/records/:id
 * 获取单个发布记录详情
 */
router.get('/records/:id', (req, res) => {
  const { id } = req.params;
  const record = database.publish.getById(id);

  if (!record) {
    return res.status(404).json({
      success: false,
      error: '发布记录不存在'
    });
  }

  res.json({
    success: true,
    data: record
  });
});

/**
 * POST /api/publish/login-status
 * 检查登录状态
 */
router.post('/login-status', async (req, res, next) => {
  try {
    const status = await publishService.checkLoginStatus();

    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/publish/login
 * 触发登录流程
 */
router.post('/login', async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: '请在打开的浏览器窗口中完成登录',
      data: {
        status: 'login_required',
        instruction: '系统将打开浏览器窗口，请完成小红书登录后返回确认'
      }
    });

    // 异步执行登录
    (async () => {
      try {
        await publishService.triggerLogin();
      } catch (error) {
        console.error('登录流程异常:', error);
      }
    })();
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/publish/logout
 * 退出登录
 */
router.post('/logout', async (req, res, next) => {
  try {
    await publishService.logout();

    res.json({
      success: true,
      message: '已退出登录'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/publish/records/:id
 * 删除发布记录
 */
router.delete('/records/:id', (req, res) => {
  // 发布记录只能查看，不能删除以保留历史
  res.status(403).json({
    success: false,
    error: '发布记录不支持删除'
  });
});

/**
 * POST /api/publish/retry/:id
 * 重新发布失败的记录
 */
router.post('/retry/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const record = database.publish.getById(id);

    if (!record) {
      return res.status(404).json({
        success: false,
        error: '发布记录不存在'
      });
    }

    if (record.status !== 'failed') {
      return res.status(400).json({
        success: false,
        error: '只有失败的记录可以重试'
      });
    }

    const commodity = database.commodity.getById(record.commodity_id);
    const rewrite = database.rewrite.getById(record.rewrite_id);

    if (!commodity || !rewrite) {
      return res.status(400).json({
        success: false,
        error: '商品或改写记录不存在'
      });
    }

    // 异步重试发布
    (async () => {
      try {
        database.publish.updateStatus(id, 'processing');

        await publishService.publishNote({
          commodity,
          rewrite: {
            ...rewrite,
            imagePrompts: JSON.parse(rewrite.image_prompts || '[]')
          }
        });

        database.publish.updateStatus(id, 'completed');
        database.commodity.updateStatus(commodity.id, 'published');
      } catch (error) {
        database.publish.updateStatus(id, 'failed', error.message);
      }
    })();

    res.json({
      success: true,
      message: '重试任务已加入队列'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/publish/stats
 * 获取发布统计
 */
router.get('/stats', (req, res) => {
  const db = database.getDb();

  const stats = {
    total: 0,
    pending: 0,
    processing: 0,
    completed: 0,
    failed: 0
  };

  const counts = db.prepare(`
    SELECT status, COUNT(*) as count 
    FROM publish_records 
    GROUP BY status
  `).all();

  counts.forEach(item => {
    stats[item.status] = item.count;
    stats.total += item.count;
  });

  res.json({
    success: true,
    data: stats
  });
});

/**
 * POST /api/publish/create
 * 创建发布任务
 */
router.post('/create', async (req, res, next) => {
  try {
    const { commodityId, rewriteId, count = 1, interval = 5 } = req.body;

    if (!commodityId) {
      return res.status(400).json({
        success: false,
        error: '商品ID不能为空'
      });
    }

    const commodity = database.commodity.getById(commodityId);
    if (!commodity) {
      return res.status(404).json({
        success: false,
        error: '商品不存在'
      });
    }

    let rewrite = null;
    if (rewriteId) {
      rewrite = database.rewrite.getById(rewriteId);
    } else {
      rewrite = database.rewrite.getLatestByCommodityId(commodityId);
    }

    if (!rewrite) {
      return res.status(400).json({
        success: false,
        error: '请先进行AI改写'
      });
    }

    const record = database.publish.create({
      commodityId,
      rewriteId: rewrite.id,
      status: 'pending'
    });

    res.json({
      success: true,
      data: {
        recordId: record.lastInsertRowid,
        message: '发布任务已创建'
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/publish/:id/execute
 * 执行发布任务
 */
router.post('/:id/execute', async (req, res, next) => {
  try {
    const { id } = req.params;
    const record = database.publish.getById(id);

    if (!record) {
      return res.status(404).json({
        success: false,
        error: '发布记录不存在'
      });
    }

    const commodity = database.commodity.getById(record.commodity_id);
    const rewrite = database.rewrite.getById(record.rewrite_id);

    if (!commodity || !rewrite) {
      return res.status(400).json({
        success: false,
        error: '商品或改写记录不存在'
      });
    }

    // 异步执行发布
    (async () => {
      try {
        database.publish.updateStatus(id, 'processing');
        database.publish.markStarted(id);

        await publishService.publishNote({
          commodity,
          rewrite: {
            ...rewrite,
            imagePrompts: JSON.parse(rewrite.image_prompts || '[]')
          }
        });

        database.publish.updateStatus(id, 'completed');
        database.publish.markCompleted(id);
        database.commodity.updateStatus(commodity.id, 'published');
      } catch (error) {
        database.publish.updateStatus(id, 'failed', error.message);
        database.publish.markCompleted(id, error.message);
      }
    })();

    res.json({
      success: true,
      message: '发布任务已开始执行'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/publish/:id
 * 删除发布记录
 */
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    database.publish.delete(id);
    res.json({
      success: true,
      message: '发布记录已删除'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
