@echo off
chcp 65001 >nul
echo ========================================
echo 🍠 小红书自动化运营系统 - 启动程序
echo ========================================
echo.

REM 启动后端
echo 🚀 启动后端服务...
cd /d "%~dp0backend"
start cmd /c "npm run dev"

REM 等待后端启动
timeout /t 3 /nobreak >nul

REM 启动前端
echo 🎨 启动前端服务...
cd /d "%~dp0frontend"
start cmd /c "npm run dev"

echo.
echo ========================================
echo ✅ 系统启动中...
echo ========================================
echo.
echo 请在浏览器打开：
echo http://localhost:5173
echo.
echo 按任意键退出...
pause >nul
