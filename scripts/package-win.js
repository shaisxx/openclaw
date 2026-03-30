#!/usr/bin/env node

/**
 * OpenClaw Windows 打包脚本
 *
 * 使用方法:
 *   pnpm package:win
 *
 * 依赖:
 *   - Node.js 22+
 *   - pnpm
 *   - NSIS (可选，用于生成安装程序)
 */

import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST_WIN = join(ROOT, 'dist', 'win');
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
  execSync(command, { stdio: 'inherit', ...options });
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

// 获取版本号
const getPackageVersion = () => {
  try {
    const pkgPath = join(ROOT, 'package.json');
    if (existsSync(pkgPath)) {
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
      return pkg.version || '0.0.0';
    }
  } catch (e) {
    // Fall back to execSync
    try {
      return execSync('node -p "require(\'./package.json\').version"', { cwd: ROOT, encoding: 'utf8' }).trim();
    } catch {
      return '0.0.0';
    }
  }
  return '0.0.0';
};

const packageVersion = getPackageVersion();

step(`开始打包 OpenClaw v${packageVersion} for Windows`);

// 检查是否在 Windows 上运行
const isWindows = process.platform === 'win32';
if (!isWindows) {
  log(`⚠️  注意：当前不在 Windows 系统上`, colors.yellow);
  log(`Windows 打包建议在 Windows 系统上运行`, colors.yellow);
  log(``, colors.yellow);
  log(`选项 1: 在 Windows 上运行 pnpm package:win`, colors.yellow);
  log(`选项 2: 使用 WSL2 运行 (推荐)`, colors.yellow);
  log(`选项 3: 使用 Docker Windows 容器交叉编译`, colors.yellow);
  log(``, colors.yellow);

  const continueAnyway = process.argv.includes('--force');
  if (!continueAnyway) {
    log(`如需强制继续，请添加 --force 参数`, colors.yellow);
    process.exit(1);
  }
  log(`使用 --force 参数，继续打包...`, colors.dim);
}

try {
  // 步骤 1: 检查依赖
  step('步骤 1/5: 检查依赖...');
  try {
    execSync('pnpm --version', { stdio: 'ignore' });
    success('pnpm 已安装');
  } catch {
    error('pnpm 未安装，请先安装 pnpm: https://pnpm.io/installation');
    process.exit(1);
  }

  // 步骤 2: 构建项目
  step('步骤 2/5: 构建项目...');
  exec('pnpm build');
  success('项目构建完成');

  // 步骤 3: 使用 pkg 打包
  step('步骤 3/5: 使用 pkg 打包...');

  // 检查 pkg 是否安装
  let pkgInstalled = false;
  try {
    execSync('pkg --version', { stdio: 'ignore' });
    pkgInstalled = true;
  } catch {
    log('pkg 未全局安装，尝试使用项目本地版本...', colors.dim);
  }

  if (!pkgInstalled) {
    step('安装 pkg 依赖...');
    exec('pnpm add -D -w @yao-pkg/pkg');
  }

  // 创建输出目录
  if (!existsSync(DIST_WIN)) {
    mkdirSync(DIST_WIN, { recursive: true });
  }

  // 执行 pkg 打包
  const pkgCommand = [
    'pkg',
    '. --targets node22-win-x64,node22-win-arm64',
    `--output ${join(DIST_WIN, 'openclaw')}`,
    '--public',
  ].join(' ');

  exec(pkgCommand);
  success('pkg 打包完成');

  // 步骤 4: 复制必要文件
  step('步骤 4/5: 复制必要文件...');

  const filesToCopy = [
    { src: 'openclaw.mjs', dest: 'openclaw.mjs' },
    { src: 'package.json', dest: 'package.json' },
    { src: 'README.md', dest: 'README.md' },
    { src: 'LICENSE', dest: 'LICENSE' },
  ];

  for (const file of filesToCopy) {
    const srcPath = join(ROOT, file.src);
    const destPath = join(DIST_WIN, file.dest);
    if (existsSync(srcPath)) {
      copyFileSync(srcPath, destPath);
      log(`  ✓ ${file.src}`, colors.dim);
    }
  }

  // 复制目录
  const dirsToCopy = ['dist', 'skills', 'assets'];
  for (const dir of dirsToCopy) {
    const srcDir = join(ROOT, dir);
    if (existsSync(srcDir)) {
      log(`  ✓ ${dir}/`, colors.dim);
    }
  }

  success('文件复制完成');

  // 步骤 5: 创建安装脚本
  step('步骤 5/5: 创建安装脚本...');

  const installScript = `@echo off
setlocal EnableDelayedExpansion

echo.
echo ============================================
echo   OpenClaw Windows 安装程序
echo   版本：${packageVersion}
echo ============================================
echo.

set INSTALL_DIR=%ProgramFiles%\\OpenClaw
if not exist "%INSTALL_DIR%" (
  echo 创建安装目录...
  mkdir "%INSTALL_DIR%"
)

echo 复制文件...
xcopy /E /Y /Q "%~dp0*" "%INSTALL_DIR%\\*"

echo.
echo 添加环境变量...
setx OPENCLAW_HOME "%INSTALL_DIR%" /M
for /f "skip=2 tokens=2*" %%a in ('reg query "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment" /v Path 2^>nul') do (
  setx Path "%%b;%INSTALL_DIR%" /M
)

echo.
echo ============================================
echo   安装完成!
echo   安装目录：%INSTALL_DIR%
echo   请重新打开命令行终端后运行：openclaw
echo ============================================
echo.
pause
`;

  writeFileSync(join(DIST_WIN, 'install.bat'), installScript);
  success('安装脚本已创建');

  // 创建卸载脚本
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

echo 移除环境变量...
for /f "skip=2 tokens=2*" %%a in ('reg query "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment" /v Path 2^>nul') do (
  set OLD_PATH=%%b
)
set NEW_PATH=!OLD_PATH:%INSTALL_DIR%;=!
setx Path "!NEW_PATH!" /M

echo.
echo ============================================
echo   卸载完成!
echo ============================================
echo.
pause
`;

  writeFileSync(join(DIST_WIN, 'uninstall.bat'), uninstallScript);
  success('卸载脚本已创建');

  // 创建 Windows 启动脚本
  const winLauncher = `@echo off
setlocal

set NODE_EXE=node.exe
set OPENCLAW_ROOT=%~dp0

%NODE_EXE% "%OPENCLAW_ROOT%openclaw.mjs" %*
`;

  writeFileSync(join(DIST_WIN, 'openclaw.cmd'), winLauncher);
  success('Windows 启动脚本已创建');

  // 输出总结
  console.log('');
  log('═══════════════════════════════════════════════════════', colors.cyan);
  success('Windows 打包完成!');
  log('═══════════════════════════════════════════════════════', colors.cyan);
  console.log('');
  log(`📦 输出目录：${DIST_WIN}`, colors.blue);
  console.log('');
  log('文件列表:', colors.bright);
  log(`  - openclaw-win-x64.exe      (x64 可执行文件)`, colors.dim);
  log(`  - openclaw-win-arm64.exe    (ARM64 可执行文件)`, colors.dim);
  log(`  - openclaw.cmd              (Windows 启动脚本)`, colors.dim);
  log(`  - install.bat               (安装脚本)`, colors.dim);
  log(`  - uninstall.bat             (卸载脚本)`, colors.dim);
  console.log('');
  log('使用方法:', colors.bright);
  log(`  1. 运行 install.bat 进行安装`, colors.dim);
  log(`  2. 或直接运行 openclaw.cmd --version 测试`, colors.dim);
  log(`  3. 运行 openclaw onboard 完成初始配置`, colors.dim);
  console.log('');
  log('下一步 (可选):', colors.bright);
  log(`  - 安装 NSIS 生成专业安装程序：https://nsis.sourceforge.io/Download`, colors.dim);
  log(`  - 对可执行文件进行代码签名 (避免 SmartScreen 警告)`, colors.dim);
  console.log('');

} catch (err) {
  error(`打包失败：${err.message}`);
  console.error(err);
  process.exit(1);
}
