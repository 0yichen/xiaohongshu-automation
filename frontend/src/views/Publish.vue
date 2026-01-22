<template>
  <div class="publish">
    <div class="page-header">
      <h2>内容发布</h2>
      <div class="page-header-btns">
        <el-button type="primary" @click="showPublishDialog = true">
          <el-icon><Promotion /></el-icon>
          新建发布
        </el-button>
      </div>
    </div>

    <!-- Publish Records -->
    <div class="card">
      <div class="card-header">
        <h3>发布记录</h3>
        <el-button text type="primary" :loading="loading" @click="fetchPublishRecords">
          刷新
        </el-button>
      </div>

      <div v-if="loading" class="loading-container">
        <el-icon class="is-loading" :size="40"><Loading /></el-icon>
      </div>

      <el-table v-else :data="publishRecords" stripe style="width: 100%">
        <el-table-column prop="commodity_title" label="商品" min-width="200" />
        <el-table-column prop="rewritten_title" label="改写标题" min-width="250">
          <template #default="{ row }">
            {{ row.rewritten_title || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="published_at" label="发布时间" width="120">
          <template #default="{ row }">
            {{ row.published_at ? formatDate(row.published_at) : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="120">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button-group>
              <el-button size="small" @click="viewRecord(row)">查看</el-button>
              <el-button
                size="small"
                type="primary"
                :loading="row.status === 'processing'"
                @click="publishNow(row)"
              >
                发布
              </el-button>
              <el-button size="small" type="danger" @click="deleteRecord(row)">
                删除
              </el-button>
            </el-button-group>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Publish Dialog -->
    <el-dialog v-model="showPublishDialog" title="新建发布任务" width="600px">
      <el-form :model="publishForm" label-width="100px">
        <el-form-item label="选择商品" required>
          <el-select v-model="publishForm.commodityId" placeholder="请选择商品" filterable>
            <el-option
              v-for="item in commodities"
              :key="item.id"
              :label="item.title"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="选择改写" required>
          <el-select v-model="publishForm.rewriteId" placeholder="请选择改写内容">
            <el-option
              v-for="item in rewrites"
              :key="item.id"
              :label="item.rewritten_title"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="发布数量">
          <el-input-number v-model="publishForm.count" :min="1" :max="10" />
        </el-form-item>
        <el-form-item label="发布间隔">
          <el-input-number v-model="publishForm.interval" :min="1" :max="60" />
          <span style="margin-left: 8px;">分钟</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showPublishDialog = false">取消</el-button>
        <el-button type="primary" :loading="publishing" @click="startPublish">
          开始发布
        </el-button>
      </template>
    </el-dialog>

    <!-- View Dialog -->
    <el-dialog v-model="showViewDialog" title="发布详情" width="700px">
      <div v-if="currentRecord" class="publish-detail">
        <div class="detail-section">
          <h4>商品信息</h4>
          <p>{{ currentRecord.commodity_title }}</p>
        </div>

        <div class="detail-section">
          <h4>改写标题</h4>
          <p>{{ currentRecord.rewritten_title }}</p>
        </div>

        <div v-if="currentRecord.publish_url" class="detail-section">
          <h4>发布链接</h4>
          <a :href="currentRecord.publish_url" target="_blank">{{ currentRecord.publish_url }}</a>
        </div>

        <div v-if="currentRecord.error_message" class="detail-section">
          <h4>错误信息</h4>
          <p class="error">{{ currentRecord.error_message }}</p>
        </div>

        <div class="detail-section">
          <h4>状态</h4>
          <el-tag :type="getStatusType(currentRecord.status)">
            {{ getStatusText(currentRecord.status) }}
          </el-tag>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '@/api'

const loading = ref(false)
const publishing = ref(false)
const showPublishDialog = ref(false)
const showViewDialog = ref(false)

const publishRecords = ref([])
const commodities = ref([])
const rewrites = ref([])
const currentRecord = ref(null)

const publishForm = reactive({
  commodityId: '',
  rewriteId: '',
  count: 1,
  interval: 5
})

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
    pending: '待发布',
    processing: '发布中',
    completed: '已发布',
    failed: '失败'
  }
  return map[status] || status
}

const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleDateString('zh-CN')
}

const fetchPublishRecords = async () => {
  loading.value = true
  try {
    const res = await api.get('/publish/records')
    if (res.success) {
      publishRecords.value = res.data.items
    }
  } catch (error) {
    ElMessage.error('获取发布记录失败')
  } finally {
    loading.value = false
  }
}

const fetchCommodities = async () => {
  const res = await api.get('/commodities', { params: { limit: 100 } })
  if (res.success) {
    commodities.value = res.data.items
  }
}

const fetchRewrites = async () => {
  const res = await api.get('/ai/rewrites', { params: { limit: 100 } })
  if (res.success) {
    rewrites.value = res.data.items.filter(r => r.status === 'completed')
  }
}

const startPublish = async () => {
  if (!publishForm.commodityId) {
    ElMessage.warning('请选择商品')
    return
  }
  if (!publishForm.rewriteId) {
    ElMessage.warning('请选择改写内容')
    return
  }

  publishing.value = true
  try {
    const res = await api.post('/publish/create', {
      commodityId: publishForm.commodityId,
      rewriteId: publishForm.rewriteId,
      count: publishForm.count,
      interval: publishForm.interval
    })

    if (res.success) {
      ElMessage.success('发布任务已创建')
      showPublishDialog.value = false
      fetchPublishRecords()
    }
  } catch (error) {
    ElMessage.error('创建发布任务失败')
  } finally {
    publishing.value = false
  }
}

const viewRecord = (record) => {
  currentRecord.value = record
  showViewDialog.value = true
}

const publishNow = async (record) => {
  try {
    const res = await api.post(`/publish/${record.id}/execute`)
    if (res.success) {
      ElMessage.success('发布任务已开始')
      fetchPublishRecords()
    }
  } catch (error) {
    ElMessage.error('发布失败')
  }
}

const deleteRecord = async (record) => {
  try {
    await ElMessageBox.confirm('确定要删除此发布记录吗？', '确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await api.delete(`/publish/${record.id}`)
    if (res.success) {
      ElMessage.success('删除成功')
      fetchPublishRecords()
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

onMounted(() => {
  fetchPublishRecords()
  fetchCommodities()
  fetchRewrites()
})
</script>

<style scoped>
.publish-detail .detail-section {
  margin-bottom: 20px;
}

.publish-detail .detail-section h4 {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.publish-detail .detail-section p {
  color: #303133;
  line-height: 1.6;
}

.publish-detail .detail-section a {
  color: #409eff;
}

.publish-detail .detail-section .error {
  color: #f56c6c;
}
</style>
