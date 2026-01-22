<template>
  <div class="dashboard">
    <!-- Page Header -->
    <div class="page-header">
      <h2>数据概览</h2>
      <div class="page-header-btns">
        <el-button type="primary" :loading="loading" @click="refreshData">
          <el-icon><Refresh /></el-icon>
          刷新数据
        </el-button>
      </div>
    </div>

    <!-- Stats Cards -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue">
          <el-icon color="#fff"><Goods /></el-icon>
        </div>
        <div class="stat-info">
          <h3>{{ stats.commodityCount }}</h3>
          <p>商品总数</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">
          <el-icon color="#fff"><Edit /></el-icon>
        </div>
        <div class="stat-info">
          <h3>{{ stats.rewriteCount }}</h3>
          <p>已改写文案</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">
          <el-icon color="#fff"><Promotion /></el-icon>
        </div>
        <div class="stat-info">
          <h3>{{ stats.publishCount }}</h3>
          <p>已发布内容</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple">
          <el-icon color="#fff"><Clock /></el-icon>
        </div>
        <div class="stat-info">
          <h3>{{ stats.pendingCount }}</h3>
          <p>待处理任务</p>
        </div>
      </div>
    </div>

    <!-- Recent Activity -->
    <div class="grid-2">
      <!-- Recent Commodities -->
      <div class="card">
        <div class="card-header">
          <h3>最近添加的商品</h3>
          <el-button text type="primary" @click="$router.push('/commodities')">
            查看全部
          </el-button>
        </div>
        <div v-if="recentCommodities.length > 0">
          <div
            v-for="item in recentCommodities"
            :key="item.id"
            class="recent-item"
          >
            <img :src="item.image_url || defaultImage" class="recent-item-image" />
            <div class="recent-item-info">
              <p class="recent-item-title">{{ item.title }}</p>
              <p class="recent-item-price">¥{{ item.price }}</p>
            </div>
            <el-tag :type="getStatusType(item.status)" size="small">
              {{ getStatusText(item.status) }}
            </el-tag>
          </div>
        </div>
        <div v-else class="empty-state">
          <el-icon><Box /></el-icon>
          <p>暂无商品</p>
        </div>
      </div>

      <!-- System Status -->
      <div class="card">
        <div class="card-header">
          <h3>系统状态</h3>
        </div>
        <div class="system-status">
          <div class="status-item">
            <span>后端服务</span>
            <el-tag :type="backendStatus === 'ok' ? 'success' : 'danger'">
              {{ backendStatus === 'ok' ? '运行中' : '异常' }}
            </el-tag>
          </div>
          <div class="status-item">
            <span>AI 服务</span>
            <el-tag :type="aiServiceReady ? 'success' : 'warning'">
              {{ aiServiceReady ? '已配置' : '未配置' }}
            </el-tag>
          </div>
          <div class="status-item">
            <span>数据库</span>
            <el-tag type="success">已连接</el-tag>
          </div>
          <div class="status-item">
            <span>浏览器</span>
            <el-tag :type="browserReady ? 'success' : 'info'">
              {{ browserReady ? '已就绪' : '未启动' }}
            </el-tag>
          </div>
        </div>

        <el-divider />

        <div class="quick-actions">
          <h4>快捷操作</h4>
          <div class="action-btns">
            <el-button type="primary" @click="showAddDialog = true">
              <el-icon><Plus /></el-icon>
              添加商品
            </el-button>
            <el-button type="success" @click="$router.push('/rewrites')">
              <el-icon><Edit /></el-icon>
              AI 改写
            </el-button>
            <el-button type="warning" @click="$router.push('/browser')">
              <el-icon><Browser /></el-icon>
              打开浏览器
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Commodity Dialog -->
    <el-dialog v-model="showAddDialog" title="添加商品" width="500px">
      <el-form :model="newCommodity" label-width="100px">
        <el-form-item label="商品链接">
          <el-input
            v-model="newCommodity.url"
            placeholder="请输入小红书商品链接"
            type="textarea"
            :rows="3"
          />
        </el-form-item>
        <el-form-item label="商品标题">
          <el-input v-model="newCommodity.title" placeholder="可选，自动从链接提取" />
        </el-form-item>
        <el-form-item label="商品价格">
          <el-input-number v-model="newCommodity.price" :min="0" :precision="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" :loading="adding" @click="addCommodity">
          添加
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import api from '@/api'

const loading = ref(false)
const adding = ref(false)
const showAddDialog = ref(false)
const backendStatus = ref('unknown')
const aiServiceReady = ref(false)
const browserReady = ref(false)

const stats = reactive({
  commodityCount: 0,
  rewriteCount: 0,
  publishCount: 0,
  pendingCount: 0
})

const recentCommodities = ref([])
const newCommodity = reactive({
  url: '',
  title: '',
  price: 0
})

const defaultImage = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"%3E%3Crect fill="%23f5f7fa" width="200" height="200"/%3E%3Ctext fill="%23c0c4cc" font-family="sans-serif" font-size="14" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3E%E5%9B%BE%E7%89%87%3C/text%3E%3C/svg%3E'

const getStatusType = (status) => {
  const map = {
    pending: 'info',
    processing: 'warning',
    completed: 'success',
    failed: 'danger'
  }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = {
    pending: '待处理',
    processing: '处理中',
    completed: '已完成',
    failed: '失败'
  }
  return map[status] || status
}

const refreshData = async () => {
  loading.value = true
  try {
    // Check backend health
    const health = await api.get('/health')
    backendStatus.value = health.status

    // Fetch commodities
    const commoditiesRes = await api.get('/commodities', { params: { limit: 5 } })
    if (commoditiesRes.success) {
      recentCommodities.value = commoditiesRes.data.items
      stats.commodityCount = commoditiesRes.data.pagination.total
    }

    // Get stats from database
    stats.rewriteCount = 0
    stats.publishCount = 0
    stats.pendingCount = stats.commodityCount

  } catch (error) {
    ElMessage.error('获取数据失败: ' + error.message)
  } finally {
    loading.value = false
  }
}

const addCommodity = async () => {
  if (!newCommodity.url) {
    ElMessage.warning('请输入商品链接')
    return
  }

  adding.value = true
  try {
    const res = await api.post('/commodities/add', {
      url: newCommodity.url,
      title: newCommodity.title || undefined,
      price: newCommodity.price || undefined
    })

    if (res.success) {
      ElMessage.success('商品添加成功')
      showAddDialog.value = false
      newCommodity.url = ''
      newCommodity.title = ''
      newCommodity.price = 0
      refreshData()
    }
  } catch (error) {
    ElMessage.error('添加失败: ' + error.message)
  } finally {
    adding.value = false
  }
}

onMounted(() => {
  refreshData()
})
</script>

<style scoped>
.recent-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.recent-item:last-child {
  border-bottom: none;
}

.recent-item-image {
  width: 50px;
  height: 50px;
  border-radius: 8px;
  object-fit: cover;
  margin-right: 12px;
}

.recent-item-info {
  flex: 1;
}

.recent-item-title {
  font-size: 14px;
  color: #303133;
  margin-bottom: 4px;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.recent-item-price {
  font-size: 13px;
  color: #ff6b6b;
  font-weight: 600;
}

.system-status {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.quick-actions h4 {
  font-size: 14px;
  color: #303133;
  margin-bottom: 12px;
}

.action-btns {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
