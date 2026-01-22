# 🍠 小红书自动化运营系统

一个基于 AI 的小红书商品运营自动化系统，支持商品管理、AI 文案改写、内容发布等功能。

## ✨ 功能特性

- **📦 商品管理**：批量添加商品、分类管理、状态跟踪
- **✍️ AI 改写**：使用阿里云百练（DashScope）生成小红书风格的种草文案
- **🏷️ 智能标签**：自动生成热门话题标签
- **🖼️ 配图生成**：AI 生成配图提示词
- **📤 内容发布**：自动化发布到小红书创作后台
- **🌐 浏览器管理**：可视化浏览器操作界面

## 🚀 快速开始

### 1. 安装依赖

```bash
# 安装后端依赖
cd backend && npm install

# 安装前端依赖
cd ../frontend && npm install
```

### 2. 配置环境变量

编辑 `backend/.env` 文件，填入必要的配置：

```env
# 阿里云百练 DashScope API Key（推荐 - 有免费额度）
DASHSCOPE_API_KEY=sk-xxx
DASHSCOPE_MODEL=qwen-long

# 可选：OpenAI API Key
# OPENAI_API_KEY=sk-xxx

# 可选：Anthropic Claude
# ANTHROPIC_API_KEY=sk-ant-xxx
```

### 3. 启动服务

```bash
# 终端 1 - 启动后端
cd backend && npm run dev

# 终端 2 - 启动前端
cd frontend && npm run dev
```

或者使用启动脚本：

**Windows:**
```
双击 start.bat
```

**Mac/Linux:**
```bash
chmod +x start.sh
./start.sh
```

### 4. 访问系统

打开浏览器访问：**http://localhost:5173**

## 📁 项目结构

```
xiaohongshu-automation/
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── routes/         # API 路由
│   │   │   ├── ai.js       # AI 改写接口
│   │   │   ├── browser.js  # 浏览器管理
│   │   │   ├── commodity.js # 商品管理
│   │   │   ├── config.js   # 系统配置
│   │   │   └── publish.js  # 发布管理
│   │   ├── services/       # 业务逻辑
│   │   │   ├── aiService.js
│   │   │   ├── publishService.js
│   │   │   └── xiaohongshuApi.js
│   │   ├── database.js     # 数据库操作
│   │   └── server.js       # 服务器入口
│   ├── data/               # 数据库文件
│   ├── uploads/            # 上传文件
│   ├── .env               # 环境配置
│   └── package.json
├── frontend/              # 前端应用
│   ├── src/
│   │   ├── views/         # 页面组件
│   │   ├── stores/        # Pinia 状态管理
│   │   ├── api/           # API 调用
│   │   └── router/        # 路由配置
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## 📡 API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/health` | GET | 健康检查 |
| `/api/commodities` | GET | 商品列表 |
| `/api/commodities` | POST | 添加商品 |
| `/api/ai/rewrite` | POST | AI 改写 |
| `/api/ai/rewrites` | GET | 改写列表 |
| `/api/ai/generate-images` | POST | 生成图片 |
| `/api/publish/records` | GET | 发布记录 |
| `/api/browser/status` | GET | 浏览器状态 |
| `/api/config` | GET/POST | 系统配置 |

## 🛠️ 技术栈

- **前端**: Vue 3 + Vite + Pinia + Element Plus
- **后端**: Node.js + Express
- **数据库**: SQLite (sql.js)
- **AI**: 阿里云百练（DashScope）/ OpenAI GPT / Anthropic Claude
- **浏览器**: Playwright

## ⚠️ 注意事项

1. **API Key**：必须配置有效的 API Key 才能使用 AI 改写功能
   - 推荐使用阿里云百练（有免费额度）：https://dashscope.console.aliyun.com/
   - 或使用 OpenAI API Key
2. **发布功能**：需要在小红书创作后台完成登录授权
3. **数据安全**：所有数据存储在本地的 SQLite 数据库中

## 📝 License

MIT License
