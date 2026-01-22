@echo off
chcp 65001 >nul
color 0a
title 🍠 小红书自动化系统 - GitHub 上传工具

echo.
echo ==========================================
echo 🍠 小红书自动化系统 - GitHub 上传工具
echo ==========================================
echo.

REM 检查是否安装了 Git
git --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 未检测到 Git，请先安装 Git：
    echo.
    echo 下载地址: https://git-scm.com/download/win
    echo.
    echo 安装说明：
    echo 1. 下载后双击安装
    echo 2. 全部选择默认选项
    echo 3. 安装完成后需要重启此窗口
    echo.
    pause
    exit /b 1
)

echo ✅ Git 版本: %gitver%
echo.

REM 检查是否在项目目录
if not exist "backend" (
    echo ❌ 请将此脚本放到 xiaohongshu-automation 文件夹中运行！
    echo.
    pause
    exit /b 1
)

REM 初始化 Git 仓库
if not exist ".git" (
    echo 📦 初始化 Git 仓库...
    git init
    echo.
)

REM 检查用户名配置
git config user.name >nul 2>&1
if errorlevel 1 (
    echo ⚙️  首次使用，需要配置 Git 用户信息
    echo.
    set /p username="请输入你的 GitHub 用户名: "
    set /p email="请输入你的邮箱: "

    git config user.name "%username%"
    git config user.email "%email%"
    echo ✅ Git 配置完成
    echo.
)

echo 📝 准备添加文件...
git add .
echo.

REM 检查是否有文件需要提交
git diff --cached --quiet
if errorlevel 1 (
    echo 📝 请输入提交说明（直接回车使用默认说明）：
    set /p commit_msg=""
    if "%commit_msg%"=="" set commit_msg=小红书自动化系统-%date:~0,4%-%date:~5,2%-%date:~8,2%
    echo.
    echo 💾 提交文件...
    git commit -m "%commit_msg%"
) else (
    echo ❌ 没有需要提交的文件
    echo.
    goto push
)

:push
echo.
echo ==========================================
echo ✅ 准备完成！
echo ==========================================
echo.
echo 下一步：
echo.
echo 1️⃣  创建 GitHub 仓库
echo    打开: https://github.com/new
echo.
echo 2️⃣  填写仓库信息
echo    - Repository name: xiaohongshu-automation
echo    - Description: 小红书自动化运营系统
echo    - Public/Private: 选择 Public
echo    - 不要勾选 'Add a README file'
echo    - 点击 'Create repository'
echo.
echo 3️⃣  复制仓库地址（类似以下格式）：
echo    https://github.com/你的用户名/xiaohongshu-automation.git
echo.
echo 4️⃣  粘贴仓库地址：
set /p repo_url="请粘贴仓库地址: "

if "%repo_url%"=="" (
    echo.
    echo ❌ 未提供仓库地址
    echo.
    echo 💡 提示：稍后可使用以下命令：
    echo    git remote add origin 你的仓库地址
    echo    git push -u origin main
    pause
    exit /b 1
)

echo.
echo 🔗 添加远程仓库...
git remote add origin "%repo_url%" 2>nul
if errorlevel 1 (
    git remote set-url origin "%repo_url%"
)

echo.
echo 🚀 正在上传到 GitHub...
echo    (需要输入用户名和 Personal Access Token)
echo.
echo 💡 提示：如果要求输入密码，请使用 GitHub Token 代替
echo    Token 获取: https://github.com/settings/tokens
echo.
git branch -M main
git push -u origin main

if errorlevel 1 (
    echo.
    echo ❌ 上传失败！可能原因：
    echo    1. 用户名或 Token 错误
    echo    2. 网络连接问题
    echo.
    echo 💡 解决方案：
    echo    1. 打开 https://github.com/settings/tokens
    echo    2. 生成新的 Token（勾选 repo 权限）
    echo    3. 使用 Token 作为密码
    echo.
) else (
    echo.
    echo ==========================================
    echo ✅ 🎉 上传成功！
    echo ==========================================
    echo.
    echo 📦 项目已上传到 GitHub！
    echo.
    echo 🔗 下载地址：
    echo    %repo_url%
    echo.
    echo 💡 下载方法：点击 'Code' -> 'Download ZIP'
    echo.
)

echo.
pause
