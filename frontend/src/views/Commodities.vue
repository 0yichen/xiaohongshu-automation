<template>
  <div class="commodities">
    <div class="page-header">
      <h2>商品管理</h2>
      <div class="page-header-btns">
        <el-button @click="showBatchDialog = true">
          <el-icon><DocumentAdd /></el-icon>
          批量添加
        </el-button>
        <el-button type="primary" :loading="loading" @click="refreshList">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>
    </div>

    <!-- Filter -->
    <div class="card">
      <el-form :inline="true" :model="filters">
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部" clearable>
            <el-option label="待处理" value="pending" />
            <el-option label="已改写" value="rewritten" />
            <el-option label="已发布" value="published" />
          </el-select>
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="filters.category" placeholder="全部" clearable>
            <el-option label="美妆护肤" value="beauty" />
            <el-option label="服饰穿搭" value="clothing" />
            <el-option label="美食零食" value="food" />
            <el-option label="数码电子" value="electronics" />
            <el-option label="家居生活" value="home" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="refreshList">搜索</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- Commodity Grid -->
    <div v-if="loading && commodities.length === 0" class="loading-container">
      <el-icon class="is-loading" :size="40"><Loading /></el-icon>
    </div>

    <div v-else-if="commodities.length > 0" class="commodity-grid">
      <div
        v-for="item in commodities"
        :key="item.id"
        class="commodity-card"
        @click="showDetail(item)"
      >
        <img
          :src="item.image_url || defaultImage"
          class="commodity-image"
          @error="handleImageError"
        />
        <div class="commodity-info">
          <h3 class="commodity-title">{{ item.title }}</h3>
          <div class="commodity-price">¥{{ item.price }}</div>
          <div class="commodity-footer">
            <el-tag :type="getStatusType(item.status)" size="small">
              {{ getStatusText(item.status) }}
            </el-tag>
            <span class="commodity-date">{{ formatDate(item.created_at) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="empty-state">
      <el-icon><Box /></el-icon>
      <p>暂无商品</p>
      <el-button type="primary" @click="showBatchDialog = true">
        添加商品
      </el-button>
    </div>

    <!-- Pagination -->
    <div v-if="pagination.pages > 1" class="pagination">
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.limit"
        :page-sizes="[12, 24, 48]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="refreshList"
        @current-change="refreshList"
      />
    </div>

    <!-- Batch Add Dialog -->
    <el-dialog v-model="showBatchDialog" title="批量添加商品" width="600px">
      <el-form label-width="100px">
        <el-form-item label="商品链接">
          <el-input
            v-model="batchUrls"
            type="textarea"
            :rows="10"
            placeholder="每行一个链接"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showBatchDialog = false">取消</el-button>
        <el-button type="primary" :loading="batchAdding" @click="batchAdd">
          添加
        </el-button>
      </template>
    </el-dialog>

    <!-- Detail Dialog -->
    <el-dialog v-model="showDetailDialog" title="商品详情" width="700px">
      <div v-if="selectedCommodity" class="commodity-detail">
        <div class="detail-header">
          <img
            :src="selectedCommodity.image_url || defaultImage"
            class="detail-image"
          />
          <div class="detail-info">
            <h3>{{ selectedCommodity.title }}</h3>
            <p class="detail-price">¥{{ selectedCommodity.price }}</p>
            <p class="detail-desc">{{ selectedCommodity.description }}</p>
            <div class="detail-tags">
              <el-tag
                v-for="tag in (selectedCommodity.tags || '').split(',').filter(Boolean)"
                :key="tag"
                size="small"
              >
                {{ tag }}
              </el-tag>
            </div>
          </div>
        </div>

        <el-divider />

        <div class="detail-actions">
          <el-button type="primary" @click="rewriteCommodity">
            <el-icon><Edit /></el-icon>
            AI 改写
          </el-button>
          <el-button @click="syncCommodity">
            <el-icon><Refresh /></el-icon>
            同步信息
          </el-button>
          <el-button type="danger" @click="deleteCommodity">
            <el-icon><Delete /></el-icon>
            删除
          </el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '@/api'

const router = useRouter()
const loading = ref(false)
const batchAdding = ref(false)
const showBatchDialog = ref(false)
const showDetailDialog = ref(false)
const batchUrls = ref('')
const selectedCommodity = ref(null)

const commodities = ref([])
const pagination = reactive({
  page: 1,
  limit: 12,
  total: 0,
  pages: 0
})

const filters = reactive({
  status: '',
  category: ''
})

const defaultImage = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"%3E%3Crect fill="%23f5f7fa" width="200" height="200"/%3E%3Ctext fill="%23c0c4cc" font-family="sans-serif" font-size="14" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3E%E5%9B%BE%E7%89%87%3C/text%3E%3C/svg%3E'

const getStatusType = (status) => {
  const map = { pending: 'info', rewritten: 'success', published: 'warning', failed: 'danger' }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = { pending: '待处理', rewritten: '已改写', published: '已发布', failed: '失败' }
  return map[status] || status
}

const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleDateString('zh-CN')
}

const handleImageError = (e) => {
  e.target.src = defaultImage
}

const refreshList = async () => {
  loading.value = true
  try {
    const res = await api.get('/commodities', {
      params: {
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      }
    })
    if (res.success) {
      commodities.value = res.data.items
      Object.assign(pagination, res.data.pagination)
    }
  } catch (error) {
    ElMessage.error('获取商品列表失败')
  } finally {
    loading.value = false
  }
}

const batchAdd = async () => {
  const urls = batchUrls.value.split('\n').map(u => u.trim()).filter(Boolean)
  if (urls.length === 0) {
    ElMessage.warning('请输入商品链接')
    return
  }

  batchAdding.value = true
  try {
    const res = await api.post('/commodities/batch-add', { urls })
    if (res.success) {
      ElMessage.success(res.data.message)
      showBatchDialog.value = false
      batchUrls.value = ''
      refreshList()
    }
  } catch (error) {
    ElMessage.error('批量添加失败')
  } finally {
    batchAdding.value = false
  }
}

const showDetail = (item) => {
  selectedCommodity.value = item
  showDetailDialog.value = true
}

const rewriteCommodity = () => {
  if (selectedCommodity.value) {
    showDetailDialog.value = false
    router.push({ path: '/rewrites', query: { commodityId: selectedCommodity.value.id } })
  }
}

const syncCommodity = async () => {
  try {
    const res = await api.post(`/commodities/${selectedCommodity.value.id}/sync`)
    if (res.success) {
      ElMessage.success('同步成功')
      refreshList()
    }
  } catch (error) {
    ElMessage.error('同步失败')
  }
}

const deleteCommodity = async () => {
  try {
    await ElMessageBox.confirm('确定要删除此商品吗？', '确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await api.delete(`/commodities/${selectedCommodity.value.id}`)
    if (res.success) {
      ElMessage.success('删除成功')
      showDetailDialog.value = false
      refreshList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

onMounted(() => {
  refreshList()
})
</script>

<style scoped>
.commodity-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

.commodity-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
}

.commodity-date {
  font-size: 12px;
  color: #909399;
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.commodity-detail .detail-header {
  display: flex;
  gap: 20px;
}

.detail-image {
  width: 200px;
  height: 200px;
  object-fit: cover;
  border-radius: 8px;
}

.detail-info {
  flex: 1;
}

.detail-info h3 {
  font-size: 18px;
  margin-bottom: 10px;
}

.detail-price {
  font-size: 24px;
  color: #ff6b6b;
  font-weight: bold;
  margin-bottom: 10px;
}

.detail-desc {
  color: #606266;
  margin-bottom: 15px;
  line-height: 1.6;
}

.detail-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-actions {
  display: flex;
  gap: 10px;
}

@media (max-width: 1200px) {
  .commodity-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 992px) {
  .commodity-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 576px) {
  .commodity-grid {
    grid-template-columns: 1fr;
  }
}
</style>
