@echo off
chcp 65001 >nul
color 0a
mode con: cols=80 lines=25

echo.
echo =========================================
echo    🍠 小红书自动化系统 - GitHub 上传工具
echo =========================================
echo.

REM 检查是否安装了 Git
git --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Git，请先安装：
    echo.
    echo    1. 下载地址: https://git-scm.com/download/win
    echo    2. 双击安装，全部选择默认选项
    echo    3. 安装完成后重启此脚本
    echo.
    pause
    exit /b 1
)

echo [✓] Git 已安装: %gitver%
echo.

REM 检查是否在项目目录
if not exist "backend" (
    echo [错误] 请将本脚本放到 "xiaohongshu-automation" 文件夹中运行！
    echo.
    pause
    exit /b 1
)

REM 初始化 Git 仓库
if not exist ".git" (
    echo [1/5] 初始化 Git 仓库...
    git init >nul 2>&1
    git config user.name "0yichen"
    git config user.email "0yichen@github.com"
    echo [✓] Git 仓库初始化完成
) else (
    echo [✓] Git 仓库已存在
)

REM 添加文件
echo.
echo [2/5] 正在添加文件...
git add -A >nul 2>&1
echo [✓] 文件添加完成

REM 提交文件
echo.
echo [3/5] 正在提交...
git commit -m "🍠 小红书自动化系统初始版本" >nul 2>&1
echo [✓] 提交完成

REM 重命名分支为 main
echo.
echo [4/5] 正在配置...
git branch -M main >nul 2>&1
echo [✓] 配置完成

REM 提示用户创建仓库
echo.
echo =========================================
echo    🎉 准备完成！
echo =========================================
echo.
echo    下一步：创建 GitHub 仓库
echo.
echo    请按以下步骤操作：
echo.
echo    [步骤 1] 打开浏览器，访问：
echo            https://github.com/new
echo.
echo    [步骤 2] 填写仓库信息：
echo.
echo            Repository name: xiaohongshu-automation
echo            Description: 小红书自动化运营系统
echo            ☐ Public (建议选择公开)
echo            ☐ 不要勾选 "Add a README file"
echo.
echo    [步骤 3] 点击 "Create repository"
echo.
echo    [步骤 4] 复制仓库地址（类似于）：
echo            https://github.com/0yichen/xiaohongshu-automation.git
echo.
echo =========================================

set /p repo_url="[粘贴仓库地址后按回车]: "

if "%repo_url%"=="" (
    echo.
    echo [跳过] 你可以选择稍后手动上传
    echo.
    echo    手动上传命令：
    echo    git remote add origin 你的仓库地址
    echo    git push -u origin main
    echo.
    pause
    exit /b 1
)

echo.
echo [5/5] 正在上传到 GitHub...
echo.
echo [提示] 如果要求输入密码，请使用 GitHub Token
echo        获取地址: https://github.com/settings/tokens
echo.

git remote add origin "%repo_url%" 2>nul
git push -u origin main

if errorlevel 1 (
    echo.
    echo [错误] 上传失败！
    echo.
    echo [可能原因]
    echo    1. 仓库地址错误
    echo    2. Token 权限不足
    echo    3. 网络连接问题
    echo.
    echo [解决方法]
    echo    1. 确认仓库地址正确
    echo    2. 打开 https://github.com/settings/tokens
    echo    3. 生成新的 Token，勾选 "repo" 权限
    echo    4. 使用 Token 作为密码
    echo.
) else (
    echo.
    echo ========================================
    echo    ✅ 🎉 上传成功！
    echo ========================================
    echo.
    echo [项目地址]
    echo    https://github.com/0yichen/xiaohongshu-automation
    echo.
    echo [下载方法]
    echo    1. 打开上述链接
    echo    2. 点击绿色的 "Code" 按钮
    echo    3. 选择 "Download ZIP"
    echo.
)

echo.
pause
