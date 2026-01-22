<template>
  <div class="browser-manager">
    <div class="page-header">
      <h2>浏览器管理</h2>
      <div class="page-header-btns">
        <el-button type="primary" :loading="browserStarting" @click="startBrowser">
          <el-icon><VideoPlay /></el-icon>
          启动浏览器
        </el-button>
        <el-button @click="refreshStatus">
          <el-icon><Refresh /></el-icon>
          刷新状态
        </el-button>
      </div>
    </div>

    <!-- Browser Status -->
    <div class="card">
      <div class="card-header">
        <h3>浏览器状态</h3>
        <el-tag :type="browserStatus === 'running' ? 'success' : 'info'">
          {{ browserStatus === 'running' ? '运行中' : '未启动' }}
        </el-tag>
      </div>

      <div v-if="browserStatus === 'running'" class="browser-content">
        <div class="browser-info">
          <div class="info-item">
            <span class="label">浏览器类型</span>
            <span class="value">{{ browserInfo.type }}</span>
          </div>
          <div class="info-item">
            <span class="label">运行模式</span>
            <span class="value">{{ browserInfo.headless ? '无头模式' : '可视化模式' }}</span>
          </div>
          <div class="info-item">
            <span class="label">活动页面</span>
            <span class="value">{{ browserInfo.pages || 0 }} 个</span>
          </div>
        </div>

        <el-divider />

        <div class="browser-actions">
          <h4>常用操作</h4>
          <div class="action-grid">
            <el-button @click="navigateTo('https://creator.xiaohongshu.com')">
              <el-icon><Link /></el-icon>
              小红书创作后台
            </el-button>
            <el-button @click="navigateTo('https://www.xiaohongshu.com')">
              <el-icon><Link /></el-icon>
              小红书首页
            </el-button>
            <el-button @click="clearCookies">
              <el-icon><Delete /></el-icon>
              清除Cookie
            </el-button>
            <el-button @click="takeScreenshot">
              <el-icon><Camera /></el-icon>
              截图
            </el-button>
          </div>
        </div>

        <el-divider />

        <div class="browser-logs">
          <h4>运行日志</h4>
          <el-input
            type="textarea"
            :rows="10"
            :model-value="browserLogs"
            readonly
            class="logs-area"
          />
        </div>
      </div>

      <div v-else class="browser-empty">
        <el-icon><VideoCamera /></el-icon>
        <p>浏览器未启动</p>
        <el-button type="primary" :loading="browserStarting" @click="startBrowser">
          启动浏览器
        </el-button>
      </div>
    </div>

    <!-- Task Queue -->
    <div class="card">
      <div class="card-header">
        <h3>任务队列</h3>
        <span class="task-count">{{ taskQueue.length }} 个任务</span>
      </div>

      <div v-if="taskQueue.length > 0">
        <div v-for="task in taskQueue" :key="task.id" class="task-item">
          <div class="task-info">
            <span class="task-type">{{ getTaskTypeText(task.task_type) }}</span>
            <span class="task-commodity">{{ task.commodity_id }}</span>
          </div>
          <el-tag :type="getTaskStatusType(task.status)" size="small">
            {{ getTaskStatusText(task.status) }}
          </el-tag>
        </div>
      </div>

      <div v-else class="empty-state">
        <p>暂无待执行任务</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import api from '@/api'

const browserStatus = ref('stopped')
const browserStarting = ref(false)
const browserInfo = reactive({
  type: 'chromium',
  headless: false,
  pages: 0
})
const browserLogs = ref('')
const taskQueue = ref([])

const getTaskTypeText = (type) => {
  const map = {
    publish: '发布任务',
    sync: '同步任务',
    fetch: '采集任务'
  }
  return map[type] || type
}

const getTaskStatusType = (status) => {
  const map = {
    pending: 'info',
    processing: 'warning',
    completed: 'success',
    failed: 'danger'
  }
  return map[status] || 'info'
}

const getTaskStatusText = (status) => {
  const map = {
    pending: '待执行',
    processing: '执行中',
    completed: '已完成',
    failed: '失败'
  }
  return map[status] || status
}

const refreshStatus = async () => {
  try {
    const res = await api.get('/browser/status')
    if (res.success) {
      browserStatus.value = res.data.status
      Object.assign(browserInfo, res.data.info)
      browserLogs.value = res.data.logs || ''
      taskQueue.value = res.data.taskQueue || []
    }
  } catch (error) {
    // Browser not started yet
    browserStatus.value = 'stopped'
  }
}

const startBrowser = async () => {
  browserStarting.value = true
  try {
    const res = await api.post('/browser/start')
    if (res.success) {
      ElMessage.success('浏览器启动成功')
      browserStatus.value = 'running'
      refreshStatus()
    }
  } catch (error) {
    ElMessage.error('启动浏览器失败: ' + (error.response?.data?.error || error.message))
  } finally {
    browserStarting.value = false
  }
}

const navigateTo = async (url) => {
  if (browserStatus.value !== 'running') {
    ElMessage.warning('请先启动浏览器')
    return
  }

  try {
    const res = await api.post('/browser/navigate', { url })
    if (res.success) {
      ElMessage.success('导航成功')
    }
  } catch (error) {
    ElMessage.error('导航失败')
  }
}

const clearCookies = async () => {
  try {
    const res = await api.post('/browser/clear-cookies')
    if (res.success) {
      ElMessage.success('Cookie已清除')
    }
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

const takeScreenshot = async () => {
  try {
    const res = await api.post('/browser/screenshot')
    if (res.success) {
      ElMessage.success('截图已保存')
    }
  } catch (error) {
    ElMessage.error('截图失败')
  }
}

onMounted(() => {
  refreshStatus()
})
</script>

<style scoped>
.browser-content {
  padding: 20px 0;
}

.browser-info {
  display: flex;
  gap: 40px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-item .label {
  font-size: 13px;
  color: #909399;
}

.info-item .value {
  font-size: 16px;
  color: #303133;
  font-weight: 500;
}

.browser-actions h4,
.browser-logs h4 {
  font-size: 14px;
  color: #303133;
  margin-bottom: 15px;
}

.action-grid {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.logs-area {
  font-family: monospace;
  font-size: 12px;
}

.browser-empty {
  text-align: center;
  padding: 60px 20px;
  color: #909399;
}

.browser-empty .el-icon {
  font-size: 64px;
  color: #c0c4cc;
  margin-bottom: 20px;
}

.browser-empty p {
  margin-bottom: 20px;
}

.task-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.task-item:last-child {
  border-bottom: none;
}

.task-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.task-type {
  font-size: 14px;
  color: #303133;
}

.task-commodity {
  font-size: 12px;
  color: #909399;
}

.task-count {
  font-size: 13px;
  color: #909399;
}
</style>
