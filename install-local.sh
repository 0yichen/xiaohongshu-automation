#!/bin/bash

echo "🍠 小红书自动化运营系统 - 本地安装脚本"
echo "========================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查 Node.js
echo "📋 检查环境..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js 未安装，请先安装 Node.js (v18+)${NC}"
    echo "   下载地址: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js 版本过低，需要 v18+，当前版本: $(node -v)${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js 版本: $(node -v)${NC}"

# 安装后端依赖
echo ""
echo "📦 安装后端依赖..."
cd backend
if [ ! -d "node_modules" ]; then
    npm install --registry=https://registry.npmmirror.com
    if [ $? -ne 0 ]; then
        echo -e "${YELLOW}⚠️  npm install 失败，尝试使用 npm install${NC}"
        npm install
    fi
else
    echo -e "${GREEN}✅ 后端依赖已存在${NC}"
fi
cd ..

# 安装前端依赖
echo ""
echo "📦 安装前端依赖..."
cd frontend
if [ ! -d "node_modules" ]; then
    npm install --registry=https://registry.npmmirror.com
    if [ $? -ne 0 ]; then
        echo -e "${YELLOW}⚠️  npm install 失败，尝试使用 npm install${NC}"
        npm install
    fi
else
    echo -e "${GREEN}✅ 前端依赖已存在${NC}"
fi
cd ..

# 检查配置文件
echo ""
echo "⚙️  检查配置文件..."
if [ ! -f "backend/.env" ]; then
    echo -e "${YELLOW}⚠️  未找到 .env 文件，创建默认配置...${NC}"
    cp backend/.env.example backend/.env
    echo ""
    echo -e "${YELLOW}⚠️  请编辑 backend/.env 文件，填入你的阿里云百练 API Key${NC}"
    echo "   编辑命令: nano backend/.env"
fi

echo ""
echo -e "${GREEN}✅ 安装完成！${NC}"
echo ""
echo "========================================"
echo "🚀 启动系统"
echo "========================================"
echo ""
echo "运行以下命令启动："
echo ""
echo "  bash start.sh"
echo ""
echo "或分别启动："
echo "  # 终端1 - 启动后端"
echo "  cd backend && npm run dev"
echo ""
echo "  # 终端2 - 启动前端"
echo "  cd frontend && npm run dev"
echo ""
echo "访问: http://localhost:5173"
echo ""
