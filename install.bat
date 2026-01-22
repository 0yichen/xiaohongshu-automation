@echo off
chcp 65001 >nul
echo ========================================
echo 🍠 小红书自动化运营系统 - 安装程序
echo ========================================
echo.

REM 检查 Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 未检测到 Node.js
    echo.
    echo 请先安装 Node.js：
    echo 1. 打开 https://nodejs.org/
    echo 2. 点击 Download Node.js (LTS版本)
    echo 3. 安装完成后关闭此窗口，重新运行此脚本
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js 已安装

REM 安装后端依赖
echo.
echo 📦 安装后端依赖...
cd /d "%~dp0backend"
if not exist "node_modules" (
    npm install --registry=https://registry.npmmirror.com
) else (
    echo ✅ 后端依赖已存在
)

REM 安装前端依赖
echo.
echo 📦 安装前端依赖...
cd /d "%~dp0frontend"
if not exist "node_modules" (
    npm install --registry=https://registry.npmmirror.com
) else (
    echo ✅ 前端依赖已存在
)

cd /d "%~dp0"

echo.
echo ========================================
echo ✅ 安装完成！
echo ========================================
echo.
echo 下一步：
echo 1. 双击运行 "start.bat" 启动系统
echo 2. 打开浏览器访问 http://localhost:5173
echo.
pause
