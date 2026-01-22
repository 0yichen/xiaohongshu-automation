#!/bin/bash

echo "🍠 小红书自动化运营系统 - 安装脚本"
echo "========================================"

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未检测到 Node.js"
    echo ""
    echo "请先安装 Node.js："
    echo "1. 打开 https://nodejs.org/"
    echo "2. 点击 Download Node.js (LTS版本)"
    echo "3. 安装完成后重新运行此脚本"
    exit 1
fi

echo "✅ Node.js 版本: $(node -v)"

# 安装后端依赖
echo ""
echo "📦 安装后端依赖..."
cd backend
if [ ! -d "node_modules" ]; then
    npm install --registry=https://registry.npmmirror.com
else
    echo "✅ 后端依赖已存在"
fi

# 安装前端依赖
echo ""
echo "📦 安装前端依赖..."
cd ../frontend
if [ ! -d "node_modules" ]; then
    npm install --registry=https://registry.npmmirror.com
else
    echo "✅ 前端依赖已存在"
fi

cd ..

echo ""
echo "========================================"
echo "✅ 安装完成！"
echo "========================================"
echo ""
echo "下一步："
echo "1. 运行: bash start.sh"
echo "2. 打开浏览器访问 http://localhost:5173"
echo ""
