@echo off
chcp 65001 >nul
echo ========================================
echo 🍠 小红书自动化系统 - 自动安装程序
echo ========================================
echo.

REM 检查是否已安装 Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo 📥 正在下载 Node.js...
    echo 请稍候，这可能需要几分钟...

    REM 下载 Node.js
    curl -L -o nodejs.zip https://nodejs.org/dist/v18.19.0/node-v18.19.0-win-x64.zip

    echo 📦 正在解压 Node.js...
    tar -xf nodejs.zip

    echo ✅ Node.js 安装完成！
    echo.
) else (
    echo ✅ Node.js 已安装: %NODE%
)

echo ========================================
echo ✅ 安装完成！
echo ========================================
echo.
echo 下一步：
echo 1. 双击运行 "start.bat"
echo 2. 打开浏览器访问 http://localhost:5173
echo.
pause
