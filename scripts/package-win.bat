@echo off
REM OpenClaw Windows 打包快速启动脚本
REM 在 Windows 上运行此脚本将自动完成打包流程

setlocal EnableDelayedExpansion

echo.
echo ============================================
echo   OpenClaw Windows 打包工具
echo ============================================
echo.

REM 检查 Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] Node.js 未安装
    echo 请从 https://nodejs.org/ 安装 Node.js 22+
    pause
    exit /b 1
)

REM 检查 pnpm
pnpm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [警告] pnpm 未安装，正在安装...
    npm install -g pnpm
    if %errorlevel% neq 0 (
        echo [错误] pnpm 安装失败
        pause
        exit /b 1
    )
)

REM 检查 Git
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [警告] Git 未安装，部分功能可能不可用
)

echo.
echo [信息] 当前分支:
git branch --show-current 2>nul

echo.
echo 请选择打包选项:
echo.
echo   1. 完整打包 (pkg + NSIS 安装程序)
echo   2. 仅 pkg 打包 (可执行文件)
echo   3. 仅 NSIS 安装程序 (需要先运行选项 2)
echo   4. 退出
echo.
set /p choice="请输入选项 (1-4): "

if "%choice%"=="1" (
    echo.
    echo [信息] 开始完整打包...
    pnpm package:win:full
    goto :end
)

if "%choice%"=="2" (
    echo.
    echo [信息] 开始 pkg 打包...
    pnpm package:win
    goto :end
)

if "%choice%"=="3" (
    echo.
    echo [信息] 生成 NSIS 安装程序...
    pnpm package:win:nsis
    goto :end
)

if "%choice%"=="4" (
    echo.
    echo [信息] 已退出
    goto :end
)

echo.
echo [错误] 无效的选项
pause
exit /b 1

:end
echo.
echo ============================================
echo   打包完成!
echo ============================================
echo.
echo 输出目录：dist\win\
echo.
if exist "dist\win\openclaw-win-x64.exe" (
    echo [成功] openclaw-win-x64.exe 已生成
)
if exist "dist\openclaw-installer.exe" (
    echo [成功] openclaw-installer.exe 已生成
)
echo.
pause
