@echo off
setlocal EnableDelayedExpansion

REM OpenClaw Windows Launcher
REM 这个批处理文件创建一个自包含的运行环境

set SCRIPT_DIR=%~dp0
set OPENCLAW_ROOT=%SCRIPT_DIR%

REM 设置 Node.js 选项
set NODE_OPTIONS=--max-old-space-size=4096

REM 检查 Node.js 是否可用
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found in PATH
    echo Please install Node.js 22+ from https://nodejs.org
    pause
    exit /b 1
)

REM 检查 Node.js 版本
for /f "tokens=2 delims=v" %%i in ('node --version 2^>nul') do set NODE_VERSION=%%i
for /f "tokens=1 delims=." %%i in ("%NODE_VERSION%") do set NODE_MAJOR=%%i

if %NODE_MAJOR% LSS 22 (
    echo WARNING: Node.js version %NODE_VERSION% found, but Node.js 22+ is recommended
    echo Continuing anyway...
)

REM 运行 OpenClaw
node "%OPENCLAW_ROOT%openclaw.mjs" %*
