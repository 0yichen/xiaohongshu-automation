<template>
  <div class="rewrites">
    <div class="page-header">
      <h2>AI 改写</h2>
      <div class="page-header-btns">
        <el-button type="primary" :loading="generating" @click="showRewriteDialog = true">
          <el-icon><Edit /></el-icon>
          新建改写
        </el-button>
      </div>
    </div>

    <!-- Stats -->
    <div class="stats-grid" style="margin-bottom: 20px;">
      <div class="stat-card">
        <div class="stat-icon blue">
          <el-icon color="#fff"><Document /></el-icon>
        </div>
        <div class="stat-info">
          <h3>{{ totalRewrites }}</h3>
          <p>改写总数</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">
          <el-icon color="#fff"><CircleCheck /></el-icon>
        </div>
        <div class="stat-info">
          <h3>{{ completedRewrites }}</h3>
          <p>已完成</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">
          <el-icon color="#fff"><EditPen /></el-icon>
        </div>
        <div class="stat-info">
          <h3>{{ draftRewrites }}</h3>
          <p>草稿</p>
        </div>
      </div>
    </div>

    <!-- Rewrite List -->
    <div class="card">
      <div class="card-header">
        <h3>改写记录</h3>
        <el-button text type="primary" :loading="loading" @click="fetchRewrites">
          刷新
        </el-button>
      </div>

      <div v-if="loading" class="loading-container">
        <el-icon class="is-loading" :size="40"><Loading /></el-icon>
      </div>

      <el-table v-else :data="rewrites" stripe style="width: 100%">
        <el-table-column prop="commodity_title" label="商品名称" min-width="200">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 10px;">
              <img
                :src="row.image_url || defaultImage"
                style="width: 50px; height: 50px; border-radius: 6px; object-fit: cover;"
              />
              <span>{{ row.commodity_title }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="rewritten_title" label="改写标题" min-width="250">
          <template #default="{ row }">
            <span>{{ row.rewritten_title || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="120">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button-group>
              <el-button size="small" @click="viewRewrite(row)">查看</el-button>
              <el-button size="small" type="primary" @click="editRewrite(row)">编辑</el-button>
              <el-button size="small" type="danger" @click="deleteRewrite(row)">删除</el-button>
            </el-button-group>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- New Rewrite Dialog -->
    <el-dialog v-model="showRewriteDialog" title="新建 AI 改写" width="600px">
      <el-form :model="rewriteForm" label-width="100px">
        <el-form-item label="选择商品" required>
          <el-select v-model="rewriteForm.commodityId" placeholder="请选择商品" filterable>
            <el-option
              v-for="item in availableCommodities"
              :key="item.id"
              :label="item.title"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="改写风格" required>
          <el-select v-model="rewriteForm.style" placeholder="请选择风格">
            <el-option
              v-for="style in styles"
              :key="style.id"
              :label="`${style.icon} ${style.name}`"
              :value="style.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="自定义提示">
          <el-input
            v-model="rewriteForm.customPrompt"
            type="textarea"
            :rows="3"
            placeholder="可选的自定义提示词"
          />
        </el-form-item>
        <el-form-item label="生成配图">
          <el-switch v-model="rewriteForm.generateImages" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showRewriteDialog = false">取消</el-button>
        <el-button type="primary" :loading="generating" @click="startRewrite">
          开始改写
        </el-button>
      </template>
    </el-dialog>

    <!-- View Rewrite Dialog -->
    <el-dialog v-model="showViewDialog" title="改写详情" width="800px">
      <div v-if="currentRewrite" class="rewrite-detail">
        <div class="rewrite-section">
          <h4>📝 标题</h4>
          <p class="rewrite-content">{{ currentRewrite.rewritten_title }}</p>
        </div>

        <div class="rewrite-section">
          <h4>📖 正文</h4>
          <p class="rewrite-content">{{ currentRewrite.rewritten_desc }}</p>
        </div>

        <div class="rewrite-section">
          <h4>🏷️ 标签</h4>
          <div class="hashtags">
            <el-tag
              v-for="tag in parseHashtags(currentRewrite.hashtags)"
              :key="tag"
              type="danger"
              size="small"
            >
              #{{ tag }}
            </el-tag>
          </div>
        </div>

        <div class="rewrite-section">
          <h4>💡 小贴士</h4>
          <ul class="tips-list">
            <li v-for="(tip, index) in parseTips(currentRewrite.tips)" :key="index">
              {{ tip }}
            </li>
          </ul>
        </div>

        <div class="rewrite-section">
          <h4>🎨 AI 配图提示词</h4>
          <div class="image-prompts">
            <el-input
              v-for="(prompt, index) in parsePrompts(currentRewrite.image_prompts)"
              :key="index"
              type="textarea"
              :rows="2"
              :model-value="prompt"
              readonly
              style="margin-bottom: 10px;"
            />
          </div>
          <el-button
            type="primary"
            :loading="generatingImages"
            :disabled="!currentRewrite.image_prompts"
            @click="generateImages"
          >
            <el-icon><Picture /></el-icon>
            生成配图
          </el-button>
        </div>

        <!-- Generated Images -->
        <div v-if="generatedImages.length > 0" class="generated-images">
          <h4>🖼️ 生成的配图</h4>
          <div class="image-grid">
            <img
              v-for="(url, index) in generatedImages"
              :key="index"
              :src="url"
              class="generated-image"
            />
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '@/api'

const route = useRoute()

const loading = ref(false)
const generating = ref(false)
const generatingImages = ref(false)
const showRewriteDialog = ref(false)
const showViewDialog = ref(false)

const rewrites = ref([])
const availableCommodities = ref([])
const styles = ref([])
const currentRewrite = ref(null)
const generatedImages = ref([])

const rewriteForm = reactive({
  commodityId: route.query.commodityId || '',
  style: 'xhs_popular',
  customPrompt: '',
  generateImages: true
})

const defaultImage = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"%3E%3Crect fill="%23f5f7fa" width="200" height="200"/%3E%3Ctext fill="%23c0c4cc" font-family="sans-serif" font-size="14" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3E%E5%9B%BE%E7%89%87%3C/text%3E%3C/svg%3E'

const totalRewrites = computed(() => rewrites.value.length)
const completedRewrites = computed(() => rewrites.value.filter(r => r.status === 'completed').length)
const draftRewrites = computed(() => rewrites.value.filter(r => r.status === 'draft').length)

const getStatusType = (status) => {
  const map = { draft: 'info', processing: 'warning', completed: 'success', failed: 'danger' }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = { draft: '草稿', processing: '处理中', completed: '已完成', failed: '失败' }
  return map[status] || status
}

const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleDateString('zh-CN')
}

const parseHashtags = (tags) => {
  if (!tags) return []
  return tags.split(',').filter(Boolean)
}

const parseTips = (tips) => {
  if (!tips) return []
  return tips.split('\n').filter(Boolean)
}

const parsePrompts = (prompts) => {
  if (!prompts) return []
  try {
    return JSON.parse(prompts)
  } catch {
    return []
  }
}

const fetchRewrites = async () => {
  loading.value = true
  try {
    const res = await api.get('/ai/rewrites')
    if (res.success) {
      rewrites.value = res.data.items
    }
  } catch (error) {
    ElMessage.error('获取改写列表失败')
  } finally {
    loading.value = false
  }
}

const fetchCommodities = async () => {
  const res = await api.get('/commodities', { params: { limit: 100 } })
  if (res.success) {
    availableCommodities.value = res.data.items.filter(item => !item.latestRewrite)
  }
}

const fetchStyles = async () => {
  const res = await api.get('/ai/styles')
  if (res.success) {
    styles.value = res.data
  }
}

const startRewrite = async () => {
  if (!rewriteForm.commodityId) {
    ElMessage.warning('请选择商品')
    return
  }

  generating.value = true
  try {
    const res = await api.post('/ai/rewrite', {
      commodityId: rewriteForm.commodityId,
      style: rewriteForm.style,
      customPrompt: rewriteForm.customPrompt || undefined,
      generateImages: rewriteForm.generateImages
    })

    if (res.success) {
      ElMessage.success('AI 改写完成！')
      showRewriteDialog.value = false
      fetchRewrites()
      rewriteForm.commodityId = ''
      rewriteForm.customPrompt = ''
    }
  } catch (error) {
    ElMessage.error('改写失败: ' + (error.response?.data?.error || error.message))
  } finally {
    generating.value = false
  }
}

const viewRewrite = (row) => {
  currentRewrite.value = row
  generatedImages.value = []
  showViewDialog.value = true
}

const editRewrite = (row) => {
  currentRewrite.value = row
  showViewDialog.value = true
}

const deleteRewrite = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除此改写记录吗？', '确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await api.delete(`/ai/rewrite/${row.id}`)
    if (res.success) {
      ElMessage.success('删除成功')
      fetchRewrites()
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const generateImages = async () => {
  if (!currentRewrite.value) return

  generatingImages.value = true
  try {
    const res = await api.post('/ai/generate-images', {
      rewriteId: currentRewrite.value.id,
      count: 4
    })

    if (res.success) {
      generatedImages.value = res.data.images
      ElMessage.success(`成功生成 ${res.data.images.length} 张图片`)
    }
  } catch (error) {
    ElMessage.error('生成图片失败: ' + (error.response?.data?.error || error.message))
  } finally {
    generatingImages.value = false
  }
}

onMounted(() => {
  fetchRewrites()
  fetchCommodities()
  fetchStyles()
})
</script>

<style scoped>
.rewrite-section {
  margin-bottom: 20px;
}

.rewrite-section h4 {
  font-size: 14px;
  color: #303133;
  margin-bottom: 10px;
}

.rewrite-content {
  color: #606266;
  line-height: 1.8;
  white-space: pre-wrap;
}

.hashtags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tips-list {
  padding-left: 20px;
  color: #606266;
}

.tips-list li {
  margin-bottom: 5px;
}

.generated-images {
  margin-top: 20px;
}

.generated-images h4 {
  margin-bottom: 15px;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
}

.generated-image {
  width: 100%;
  border-radius: 8px;
  object-fit: cover;
}
</style>
