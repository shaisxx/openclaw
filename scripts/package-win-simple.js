#!/usr/bin/env node

/**
 * OpenClaw Windows 简化打包脚本
 *
 * 创建一个自包含的、可分发的 Windows 包
 * 避免 pkg 的复杂性问题，使用预构建 + 精简依赖方案
 */

import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, copyFileSync, writeFileSync, rmSync, readFileSync, cpSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST_WIN = join(ROOT, 'dist-win-openclaw');
const DIST = join(ROOT, 'dist');

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function exec(command, options = {}) {
  log(`> ${command}`, colors.dim);
  return execSync(command, { stdio: 'pipe', ...options }).toString();
}

function step(message) {
  log(`\n${colors.bright}🦞 ${message}${colors.reset}`, colors.cyan);
}

function error(message) {
  log(`❌ ${message}`, colors.red);
}

function success(message) {
  log(`✅ ${message}`, colors.green);
}

function info(message) {
  log(`ℹ️  ${message}`, colors.blue);
}

// 获取版本号
const getPackageVersion = () => {
  try {
    const pkgPath = join(ROOT, 'package.json');
    if (existsSync(pkgPath)) {
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
      return pkg.version || '0.0.0';
    }
  } catch (e) {
    return '0.0.0';
  }
  return '0.0.0';
};

const packageVersion = getPackageVersion();

step(`开始创建 OpenClaw v${packageVersion} Windows 包`);

// 检查是否在 Windows 上运行
const isWindows = process.platform === 'win32';
if (!isWindows) {
  log(`⚠️  注意：当前不在 Windows 系统上`, colors.yellow);
  log(`此方案在任何平台都可运行，但输出是针对 Windows 的`, colors.yellow);

  const continueAnyway = process.argv.includes('--force');
  if (!continueAnyway) {
    log(`如需强制继续，请添加 --force 参数`, colors.yellow);
  }
}

try {
  // 步骤 1: 检查构建产物
  step('步骤 1/5: 检查构建产物...');

  if (!existsSync(DIST)) {
    error('dist/ 目录不存在，请先运行 pnpm build');
    process.exit(1);
  }
  success('dist/ 目录存在');

  // 步骤 2: 清理并创建输出目录
  step('步骤 2/5: 清理输出目录...');

  if (existsSync(DIST_WIN)) {
    rmSync(DIST_WIN, { recursive: true, force: true });
    info('已清理旧的输出目录');
  }

  mkdirSync(DIST_WIN, { recursive: true });
  success('输出目录已创建');

  // 步骤 3: 复制必要文件
  step('步骤 3/5: 复制文件...');

  // 复制核心文件
  const coreFiles = [
    'openclaw.mjs',
    'package.json',
    'README.md',
    'LICENSE',
  ];

  for (const file of coreFiles) {
    const srcPath = join(ROOT, file);
    const destPath = join(DIST_WIN, file);
    if (existsSync(srcPath)) {
      copyFileSync(srcPath, destPath);
      log(`  ✓ ${file}`, colors.dim);
    }
  }

  // 复制 dist 目录
  log('  ✓ dist/', colors.dim);
  cpSync(DIST, join(DIST_WIN, 'dist'), { recursive: true });

  // 复制 skills 目录
  if (existsSync(join(ROOT, 'skills'))) {
    log('  ✓ skills/', colors.dim);
    cpSync(join(ROOT, 'skills'), join(DIST_WIN, 'skills'), { recursive: true });
  }

  // 复制 assets 目录
  if (existsSync(join(ROOT, 'assets'))) {
    log('  ✓ assets/', colors.dim);
    cpSync(join(ROOT, 'assets'), join(DIST_WIN, 'assets'), { recursive: true });
  }

  // 复制 docs 目录（可选，用于本地文档）
  if (existsSync(join(ROOT, 'docs'))) {
    log('  ✓ docs/', colors.dim);
    cpSync(join(ROOT, 'docs'), join(DIST_WIN, 'docs'), { recursive: true });
  }

  success('文件复制完成');

  // 步骤 4: 复制 node_modules（不重新安装）
  step('步骤 4/5: 复制 node_modules...');

  // 直接复制现有的 node_modules
  const srcNodeModules = join(ROOT, 'node_modules');
  const destNodeModules = join(DIST_WIN, 'node_modules');

  if (existsSync(srcNodeModules)) {
    info('正在复制 node_modules (这可能需要一些时间)...');
    cpSync(srcNodeModules, destNodeModules, { recursive: true });
    success('node_modules 复制完成');
  } else {
    error('node_modules 不存在，请先运行 pnpm install');
    process.exit(1);
  }

  // 步骤 5: 创建启动脚本
  step('步骤 5/5: 创建启动脚本...');

  // Windows 批处理启动脚本
  const winLauncher = `@echo off
setlocal

set NODE_EXE=node.exe
set OPENCLAW_ROOT=%~dp0

REM 设置 Node.js 最大内存
set NODE_OPTIONS=--max-old-space-size=4096

%NODE_EXE% "%OPENCLAW_ROOT%openclaw.mjs" %*
`;

  writeFileSync(join(DIST_WIN, 'openclaw.cmd'), winLauncher);
  success('Windows 启动脚本已创建');

  // 安装脚本
  const installScript = `@echo off
setlocal EnableDelayedExpansion

echo.
echo ============================================
echo   OpenClaw 快速安装
echo   版本：${packageVersion}
echo ============================================
echo.

set INSTALL_DIR=%ProgramFiles%\\OpenClaw

if exist "%INSTALL_DIR%" (
    echo 检测到旧安装，正在移除...
    rmdir /S /Q "%INSTALL_DIR%"
)

echo 创建安装目录...
mkdir "%INSTALL_DIR%"

echo 复制文件...
xcopy /E /Y /Q /H "%~dp0*" "%INSTALL_DIR%\\*" >nul
xcopy /E /Y /Q /H "%~dp0dist" "%INSTALL_DIR%\\dist" >nul
xcopy /E /Y /Q /H "%~dp0node_modules" "%INSTALL_DIR%\\node_modules" >nul
xcopy /E /Y /Q /H "%~dp0skills" "%INSTALL_DIR%\\skills" >nul
xcopy /E /Y /Q /H "%~dp0assets" "%INSTALL_DIR%\\assets" >nul
xcopy /E /Y /Q /H "%~dp0docs" "%INSTALL_DIR%\\docs" >nul

echo.
echo 创建快捷方式...
set SCRIPTS_DIR=%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\OpenClaw
mkdir "%SCRIPTS_DIR%" 2>nul

(
echo @echo off
echo "%INSTALL_DIR%\\openclaw.cmd" %%*
) > "%SCRIPTS_DIR%\\OpenClaw.lnk.cmd"

echo.
echo ============================================
echo   安装完成!
echo   安装目录：%INSTALL_DIR%
echo ============================================
echo.
echo 使用方法:
echo   1. 添加 "%INSTALL_DIR%" 到系统 PATH
echo   2. 或从开始菜单运行 OpenClaw
echo.
echo 按任意键继续...
pause >nul
`;

  writeFileSync(join(DIST_WIN, 'install.bat'), installScript);
  success('安装脚本已创建');

  // 卸载脚本
  const uninstallScript = `@echo off
setlocal

echo.
echo ============================================
echo   OpenClaw 卸载程序
echo ============================================
echo.

set INSTALL_DIR=%ProgramFiles%\\OpenClaw

echo 删除安装目录...
rmdir /S /Q "%INSTALL_DIR%"

echo 移除开始菜单快捷方式...
rmdir /S /Q "%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\OpenClaw"

echo.
echo ============================================
echo   卸载完成!
echo ============================================
echo.
pause
`;

  writeFileSync(join(DIST_WIN, 'uninstall.bat'), uninstallScript);
  success('卸载脚本已创建');

  // README
  const readme = `# OpenClaw v${packageVersion} - Windows 包

## 快速安装

1. 运行 \`install.bat\` 进行安装
2. 将 \`C:\\Program Files\\OpenClaw\` 添加到系统 PATH
3. 运行 \`openclaw --version\` 验证安装

## 手动安装

1. 复制整个目录到 \`C:\\Program Files\\OpenClaw\`
2. 添加 \`C:\\Program Files\\OpenClaw\` 到系统 PATH
3. 运行 \`openclaw --version\`

## 使用方法

\`\`\`bash
# 查看帮助
openclaw --help

# 运行网关
openclaw gateway run

# 运行 onboard
openclaw onboard

# 发送消息
openclaw message send --to <phone> --message "Hello"
\`\`\`

## 卸载

运行 \`uninstall.bat\`

## 系统要求

- Windows 10/11
- 4GB+ RAM
- 2GB+ 磁盘空间

## 问题反馈

- GitHub: https://github.com/openclaw/openclaw/issues
- Discord: https://discord.gg/clawd
- 文档：https://docs.openclaw.ai
`;

  writeFileSync(join(DIST_WIN, 'INSTALL.md'), readme);
  success('安装说明已创建');

  // 输出总结
  console.log('');
  log('═══════════════════════════════════════════════════════', colors.cyan);
  success('Windows 打包完成!');
  log('═══════════════════════════════════════════════════════', colors.cyan);
  console.log('');
  log(`📦 输出目录：${DIST_WIN}`, colors.blue);
  console.log('');

  // 计算目录大小
  const getSize = (dir) => {
    let size = 0;
    try {
      const entries = readFileSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const path = join(dir, entry.name);
        size += entry.isDirectory() ? getSize(path) : entry.size;
      }
    } catch {
      // Ignore errors
    }
    return size;
  };

  const getDirSize = (dir) => {
    let size = 0;
    try {
      const entries = readFileSync(dir, { encoding: 'utf8' });
      const items = JSON.parse(entries);
      for (const item of items) {
        const path = join(dir, item.name);
        if (item.isDirectory()) {
          size += getDirSize(path);
        } else {
          size += item.size || 0;
        }
      }
    } catch {
      // Fallback: simple count
      try {
        const { execSync } = require('child_process');
        const output = execSync(`dir "${dir}" /s`, { encoding: 'utf8' });
        const match = output.match(/(\d+) file\(s\)/);
        if (match) {
          size = parseInt(match[1], 10);
        }
      } catch {
        size = -1;
      }
    }
    return size;
  };

  log('文件列表:', colors.bright);
  log(`  - openclaw.cmd            (Windows 启动脚本)`, colors.dim);
  log(`  - install.bat             (安装脚本)`, colors.dim);
  log(`  - uninstall.bat           (卸载脚本)`, colors.dim);
  log(`  - dist/                   (构建产物)`, colors.dim);
  log(`  - node_modules/           (依赖)`, colors.dim);
  log(`  - skills/                 (技能文件)`, colors.dim);
  log(`  - assets/                 (资源文件)`, colors.dim);
  log(`  - docs/                   (文档)`, colors.dim);
  console.log('');

  info(`目录大小：约 ${(getDirSize(DIST_WIN) / 1024 / 1024).toFixed(1)} MB`);
  console.log('');

  log('使用方法:', colors.bright);
  log(`  1. 运行 install.bat 进行安装`, colors.dim);
  log(`  2. 或直接运行 openclaw.cmd --version 测试`, colors.dim);
  log(`  3. 运行 openclaw onboard 完成初始配置`, colors.dim);
  console.log('');

  log('下一步 (可选):', colors.bright);
  log(`  - 压缩目录创建 ZIP 分发包`, colors.dim);
  log(`  - 运行 pnpm package:win:nsis 生成 NSIS 安装程序`, colors.dim);
  log(`  - 对可执行文件进行代码签名`, colors.dim);
  console.log('');

} catch (err) {
  error(`打包失败：${err.message}`);
  console.error(err);
  process.exit(1);
}
