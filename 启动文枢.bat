@echo off
chcp 65001 >nul
title 文枢 · AI 古诗词深读学伴 本地服务
cd /d "%~dp0"

echo.
echo   ============================================
echo    文枢 · AI 古诗词深读学伴
echo    本地服务启动中...
echo   ============================================
echo.
echo   启动后请在浏览器打开:  http://127.0.0.1:3000
echo   停止服务: 按 Ctrl+C
echo   注意: 本窗口必须保持开启，关闭后网页无法访问
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo   [错误] 没有找到 Node.js
  echo   请先安装 Node.js 18 或更高版本: https://nodejs.org
  echo.
  pause
  exit /b 1
)

node server.js

echo.
echo   服务已停止。网页将无法访问。
pause
