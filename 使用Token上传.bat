@echo off
chcp 65001 >nul
color 0a

echo.
echo ========================================
echo    GitHub Token 上传工具
echo ========================================
echo.

set /p token="请粘贴你的 GitHub Token (ghp_xxxxx): "

if "%token%"=="" (
    echo [错误] Token 不能为空！
    echo.
    pause
    exit /b 1
)

echo.
echo [1/3] 正在添加文件...
git add -A >nul 2>&1
git commit -m "上传小红书自动化系统" >nul 2>&1

echo [2/3] 正在配置认证...
git remote set-url origin "https://%token%@github.com/0yichen/xiaohongshu-automation.git" >nul 2>&1

echo [3/3] 正在上传...
git push -u origin main

if errorlevel 1 (
    echo.
    echo [错误] 上传失败！
    echo 请检查 Token 是否正确。
    echo.
) else (
    echo.
    echo ========================================
    echo    ✅ 上传成功！
    echo ========================================
    echo.
    echo 项目地址：
    echo https://github.com/0yichen/xiaohongshu-automation
    echo.
)

pause
