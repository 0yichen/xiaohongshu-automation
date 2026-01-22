#!/bin/bash

# 🍠 小红书自动化系统 - GitHub 上传脚本
# 作者: Matrix Agent
# 用途: 一键将项目上传到 GitHub

echo "=========================================="
echo "🍠 小红书自动化系统 - GitHub 上传工具"
echo "=========================================="
echo ""

# 检查是否安装了 Git
if ! command -v git &> /dev/null; then
    echo "❌ 未检测到 Git，请先安装 Git："
    echo "   Windows: https://git-scm.com/download/win"
    echo "   Mac: brew install git"
    echo "   Linux: sudo apt install git"
    exit 1
fi

echo "✅ Git 版本: $(git --version)"
echo ""

# 检查是否为 Git 仓库
if [ ! -d ".git" ]; then
    echo "📦 初始化 Git 仓库..."
    git init
fi

# 配置 Git（如果未配置）
if [ -z "$(git config user.name)" ]; then
    echo ""
    echo "⚙️  首次使用，需要配置 Git 用户信息："
    read -p "请输入你的 GitHub 用户名: " username
    read -p "请输入你的邮箱 (建议使用 GitHub 绑定邮箱): " email

    git config user.name "$username"
    git config user.email "$email"
    echo "✅ Git 配置完成"
fi

echo ""
echo "📝 准备上传文件..."

# 添加所有文件
git add .

# 检查是否有文件需要提交
if git diff --cached --quiet; then
    echo "❌ 没有需要提交的文件"
    exit 1
fi

# 获取提交信息
echo ""
echo "📝 请输入提交说明（直接回车使用默认说明）："
read -p "> " commit_message

if [ -z "$commit_message" ]; then
    commit_message="🍠 小红书自动化系统 - $(date '+%Y-%m-%d %H:%M:%S')"
fi

echo ""
echo "💾 提交文件..."
git commit -m "$commit_message"

echo ""
echo "=========================================="
echo "✅ 准备完成！"
echo "=========================================="
echo ""
echo "下一步（请在浏览器中操作）："
echo ""
echo "1️⃣  创建 GitHub 仓库："
echo "   打开: https://github.com/new"
echo ""
echo "2️⃣  填写仓库信息："
echo "   - Repository name: xiaohongshu-automation"
echo "   - Description: 🍠 小红书自动化运营系统 - AI文案生成与发布工具"
echo "   - Public/Private: 建议选择 Public（公开）"
echo "   - 不要勾选 'Add a README file'"
echo "   - 点击 'Create repository'"
echo ""
echo "3️⃣  复制仓库地址（类似于以下格式）："
echo "   https://github.com/你的用户名/xiaohongshu-automation.git"
echo ""
echo "4️⃣  粘贴仓库地址："
read -p "请粘贴仓库地址: " repo_url

if [ -z "$repo_url" ]; then
    echo "❌ 未提供仓库地址，上传取消"
    echo ""
    echo "💡 提示：你可以稍后使用以下命令上传："
    echo "   git remote add origin 你的仓库地址"
    echo "   git branch -M main"
    echo "   git push -u origin main"
    exit 1
fi

# 添加远程仓库
echo ""
echo "🔗 添加远程仓库..."
git remote add origin "$repo_url" 2>/dev/null || git remote set-url origin "$repo_url"

# 推送代码
echo ""
echo "🚀 正在上传到 GitHub..."
echo "   （可能需要输入 GitHub 用户名和密码/Token）"
echo ""

git branch -M main
git push -u origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "=========================================="
    echo "✅ 🎉 上传成功！"
    echo "=========================================="
    echo ""
    echo "📦 你的项目已上传到 GitHub！"
    echo ""
    echo "🔗 访问地址："
    echo "   https://github.com$(echo "$repo_url" | sed 's|https://github.com||' | sed 's|\.git$||')"
    echo ""
    echo "💡 下载方法："
    echo "   方法1: 点击页面上的 'Code' -> 'Download ZIP'"
    echo "   方法2: 运行命令: git clone $repo_url"
    echo ""
else
    echo ""
    echo "❌ 上传失败，可能的原因："
    echo "   1. 用户名或密码错误"
    echo "   2. 需要使用 Personal Access Token 代替密码"
    echo "   3. 网络连接问题"
    echo ""
    echo "💡 解决方案："
    echo "   1. 打开 https://github.com/settings/tokens"
    echo "   2. 生成一个新的 Token (勾选 repo 权限)"
    echo "   3. 使用 Token 作为密码进行 push"
fi

echo ""
echo "按回车键退出..."
read
