#!/bin/bash

echo "🍠 小红书自动化运营系统 - 启动脚本"
echo "===================================="

# 检查是否安装了依赖
if [ ! -d "backend/node_modules" ]; then
    echo "📦 安装后端依赖..."
    cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "📦 安装前端依赖..."
    cd frontend && npm install && cd ..
fi

# 检查 .env 文件
if [ ! -f "backend/.env" ] || [ "$(grep -c 'your_dashscope_api_key_here' backend/.env)" -eq 1 ] && [ "$(grep -c 'your_openai_api_key_here' backend/.env)" -eq 1 ]; then
    echo "⚠️  请先配置 backend/.env 文件，填入你的阿里云百练 API Key（或 OpenAI API Key）"
    echo "   编辑文件: backend/.env"
    echo ""
    echo "推荐使用阿里云百练（免费额度）："
    echo "   获取地址: https://dashscope.console.aliyun.com/"
    exit 1
fi

# 启动后端服务
echo "🚀 启动后端服务..."
cd backend && npm run dev &
BACKEND_PID=$!

# 等待后端启动
sleep 3

# 启动前端服务
echo "🎨 启动前端服务..."
cd ../frontend && npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ 服务已启动!"
echo "   前端: http://localhost:5173"
echo "   后端: http://localhost:3000"
echo ""
echo "按 Ctrl+C 停止所有服务"

# 等待用户中断
wait
