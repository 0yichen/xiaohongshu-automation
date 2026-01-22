<template>
  <div class="settings">
    <div class="page-header">
      <h2>系统设置</h2>
      <el-button type="primary" :loading="saving" @click="saveSettings">
        <el-icon><Check /></el-icon>
        保存设置
      </el-button>
    </div>

    <!-- Settings Form -->
    <div class="settings-content">
      <!-- AI API Settings -->
      <div class="card">
        <div class="card-header">
          <h3>🤖 AI 服务配置</h3>
        </div>

        <!-- AI Provider Selection -->
        <el-form-item label="AI 提供商" required>
          <el-radio-group v-model="settings.ai.provider" @change="onProviderChange">
            <el-radio label="dashscope">
              🟣 阿里云百练
            </el-radio>
            <el-radio label="openai">
              🟢 OpenAI
            </el-radio>
            <el-radio label="anthropic">
              🟠 Anthropic Claude
            </el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- DashScope Configuration -->
        <template v-if="settings.ai.provider === 'dashscope'">
          <el-form-item label="API Key" required>
            <el-input
              v-model="settings.ai.dashscopeApiKey"
              type="password"
              show-password
              placeholder="sk-..."
            />
            <div class="form-tip">
              获取地址：<a href="https://dashscope.console.aliyun.com/" target="_blank">阿里云百练控制台 → API-KEY</a>
            </div>
          </el-form-item>
          <el-form-item label="模型">
            <el-select v-model="settings.ai.dashscopeModel" style="width: 100%;">
              <el-option label="通义千问 Long (qwen-long) - 推荐" value="qwen-long" />
              <el-option label="通义千问 Plus (qwen-plus)" value="qwen-plus" />
              <el-option label="通义千问 Turbo (qwen-turbo)" value="qwen-turbo" />
              <el-option label="通义千问 VL Max (qwen-vl-max-latest)" value="qwen-vl-max-latest" />
            </el-select>
          </el-form-item>
        </template>

        <!-- OpenAI Configuration -->
        <template v-if="settings.ai.provider === 'openai'">
          <el-form-item label="API Key" required>
            <el-input
              v-model="settings.ai.openaiApiKey"
              type="password"
              show-password
              placeholder="sk-..."
            />
          </el-form-item>
          <el-form-item label="模型">
            <el-select v-model="settings.ai.openaiModel" style="width: 100%;">
              <el-option label="GPT-4" value="gpt-4" />
              <el-option label="GPT-4 Turbo" value="gpt-4-turbo" />
              <el-option label="GPT-3.5 Turbo" value="gpt-3.5-turbo" />
            </el-select>
          </el-form-item>
        </template>

        <!-- Anthropic Configuration -->
        <template v-if="settings.ai.provider === 'anthropic'">
          <el-form-item label="API Key" required>
            <el-input
              v-model="settings.ai.anthropicApiKey"
              type="password"
              show-password
              placeholder="sk-ant-api03-..."
            />
          </el-form-item>
          <el-form-item label="模型">
            <el-select v-model="settings.ai.anthropicModel" style="width: 100%;">
              <el-option label="Claude 3 Sonnet" value="claude-3-sonnet-20240229" />
              <el-option label="Claude 3 Haiku" value="claude-3-haiku-20240307" />
              <el-option label="Claude 3 Opus" value="claude-3-opus-20240229" />
            </el-select>
          </el-form-item>
        </template>

        <el-form-item label="测试连接">
          <el-button @click="testAiConnection" :loading="testingAi">
            <el-icon><Connection /></el-icon>
            测试连接
          </el-button>
          <span v-if="testResult" :class="['test-result', testResult.success ? 'success' : 'error']">
            {{ testResult.message }}
          </span>
        </el-form-item>

        <el-alert
          v-if="currentProviderInfo"
          :title="`当前使用的 AI: ${currentProviderInfo.name}`"
          :type="currentProviderInfo.ready ? 'success' : 'warning'"
          :description="currentProviderInfo.model ? `模型: ${currentProviderInfo.model}` : ''"
          show-icon
          :closable="false"
          style="margin-top: 10px;"
        />
      </div>

      <!-- Xiaohongshu API Settings -->
      <div class="card">
        <div class="card-header">
          <h3>🍠 小红书 API 配置</h3>
        </div>
        <el-form :model="settings.xiaohongshu" label-width="120px">
          <el-form-item label="API URL">
            <el-input v-model="settings.xiaohongshu.apiUrl" />
          </el-form-item>
          <el-form-item label="App Key">
            <el-input v-model="settings.xiaohongshu.appKey" />
          </el-form-item>
          <el-form-item label="App Secret">
            <el-input
              v-model="settings.xiaohongshu.appSecret"
              type="password"
              show-password
            />
          </el-form-item>
        </el-form>
      </div>

      <!-- Browser Settings -->
      <div class="card">
        <div class="card-header">
          <h3>🌐 浏览器设置</h3>
        </div>
        <el-form :model="settings.browser" label-width="120px">
          <el-form-item label="浏览器类型">
            <el-select v-model="settings.browser.type">
              <el-option label="Chromium" value="chromium" />
              <el-option label="Firefox" value="firefox" />
              <el-option label="WebKit" value="webkit" />
            </el-select>
          </el-form-item>
          <el-form-item label="运行模式">
            <el-switch
              v-model="settings.browser.headless"
              active-text="无头模式"
              inactive-text="可视化模式"
            />
          </el-form-item>
          <el-form-item label="窗口宽度">
            <el-input-number v-model="settings.browser.width" :min="800" :max="1920" />
          </el-form-item>
          <el-form-item label="窗口高度">
            <el-input-number v-model="settings.browser.height" :min="600" :max="1080" />
          </el-form-item>
        </el-form>
      </div>

      <!-- Server Settings -->
      <div class="card">
        <div class="card-header">
          <h3>⚙️ 服务器设置</h3>
        </div>
        <el-form :model="settings.server" label-width="120px">
          <el-form-item label="端口">
            <el-input-number v-model="settings.server.port" :min="1024" :max="65535" />
          </el-form-item>
          <el-form-item label="环境">
            <el-select v-model="settings.server.env">
              <el-option label="开发环境" value="development" />
              <el-option label="生产环境" value="production" />
            </el-select>
          </el-form-item>
        </el-form>
      </div>

      <!-- System Info -->
      <div class="card">
        <div class="card-header">
          <h3>ℹ️ 系统信息</h3>
        </div>
        <div class="system-info">
          <div class="info-row">
            <span class="label">版本</span>
            <span class="value">1.0.0</span>
          </div>
          <div class="info-row">
            <span class="label">Node.js</span>
            <span class="value">{{ nodeVersion }}</span>
          </div>
          <div class="info-row">
            <span class="label">数据库</span>
            <span class="value">SQLite</span>
          </div>
          <div class="info-row">
            <span class="label">AI 提供商</span>
            <span class="value">{{ currentProviderInfo?.name || '未配置' }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import api from '@/api'

const saving = ref(false)
const testingAi = ref(false)
const testResult = ref(null)
const nodeVersion = ref('')

const settings = reactive({
  ai: {
    provider: 'dashscope',
    dashscopeApiKey: '',
    dashscopeModel: 'qwen-long',
    openaiApiKey: '',
    openaiModel: 'gpt-4',
    anthropicApiKey: '',
    anthropicModel: 'claude-3-sonnet-20240229'
  },
  xiaohongshu: {
    apiUrl: 'https://creator.xiaohongshu.com',
    appKey: '',
    appSecret: ''
  },
  browser: {
    type: 'chromium',
    headless: false,
    width: 1280,
    height: 800
  },
  server: {
    port: 3000,
    env: 'development'
  }
})

const currentProviderInfo = computed(() => {
  const provider = settings.ai.provider
  switch (provider) {
    case 'dashscope':
      return {
        name: '阿里云百练 (DashScope)',
        model: settings.ai.dashscopeModel,
        ready: !!settings.ai.dashscopeApiKey
      }
    case 'openai':
      return {
        name: 'OpenAI',
        model: settings.ai.openaiModel,
        ready: !!settings.ai.openaiApiKey
      }
    case 'anthropic':
      return {
        name: 'Anthropic Claude',
        model: settings.ai.anthropicModel,
        ready: !!settings.ai.anthropicApiKey
      }
    default:
      return { name: '未知', ready: false }
  }
})

const onProviderChange = () => {
  testResult.value = null
}

const fetchSettings = async () => {
  try {
    const res = await api.get('/config')
    if (res.success && res.data) {
      // Merge saved settings
      if (res.data.dashscopeApiKey) {
        settings.ai.dashscopeApiKey = res.data.dashscopeApiKey
      }
      if (res.data.dashscopeModel) {
        settings.ai.dashscopeModel = res.data.dashscopeModel
      }
      if (res.data.openaiApiKey) {
        settings.ai.openaiApiKey = res.data.openaiApiKey
      }
      if (res.data.openaiModel) {
        settings.ai.openaiModel = res.data.openaiModel
      }
      if (res.data.anthropicApiKey) {
        settings.ai.anthropicApiKey = res.data.anthropicApiKey
      }
      if (res.data.anthropicModel) {
        settings.ai.anthropicModel = res.data.anthropicModel
      }
    }
  } catch (error) {
    // Config not found, use defaults
  }
}

const testAiConnection = async () => {
  testingAi.value = true
  testResult.value = null
  try {
    const res = await api.post('/config/test-ai')
    if (res.success) {
      testResult.value = {
        success: true,
        message: res.message || '连接测试成功！'
      }
      ElMessage.success('AI 连接测试成功！')
    } else {
      testResult.value = {
        success: false,
        message: res.error || '连接测试失败'
      }
      ElMessage.error('AI 连接测试失败: ' + res.error)
    }
  } catch (error) {
    testResult.value = {
      success: false,
      message: error.response?.data?.error || error.message || '连接测试失败'
    }
    ElMessage.error('测试失败: ' + (error.response?.data?.error || error.message))
  } finally {
    testingAi.value = false
  }
}

const saveSettings = async () => {
  saving.value = true
  try {
    // 只保存当前选择提供商的相关配置
    const configToSave = {
      provider: settings.ai.provider
    }

    if (settings.ai.provider === 'dashscope') {
      configToSave.dashscopeApiKey = settings.ai.dashscopeApiKey
      configToSave.dashscopeModel = settings.ai.dashscopeModel
    } else if (settings.ai.provider === 'openai') {
      configToSave.openaiApiKey = settings.ai.openaiApiKey
      configToSave.openaiModel = settings.ai.openaiModel
    } else if (settings.ai.provider === 'anthropic') {
      configToSave.anthropicApiKey = settings.ai.anthropicApiKey
      configToSave.anthropicModel = settings.ai.anthropicModel
    }

    const res = await api.post('/config', { ai: configToSave })
    if (res.success) {
      ElMessage.success('设置保存成功')
    } else {
      ElMessage.error('保存失败: ' + res.error)
    }
  } catch (error) {
    ElMessage.error('保存失败: ' + error.message)
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  nodeVersion.value = process.version
  await fetchSettings()
})
</script>

<style scoped>
.settings-content {
  max-width: 800px;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
}

.form-tip a {
  color: #409eff;
}

.test-result {
  margin-left: 10px;
  font-size: 13px;
}

.test-result.success {
  color: #67c23a;
}

.test-result.error {
  color: #f56c6c;
}

.system-info {
  padding: 10px 0;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
}

.info-row:last-child {
  border-bottom: none;
}

.info-row .label {
  color: #909399;
}

.info-row .value {
  color: #303133;
  font-weight: 500;
}
</style>
