#!/usr/bin/env node

/**
 * OpenClaw Windows EXE 打包 - 使用 pkg 直接打包 openclaw.mjs
 *
 * 这个方法直接打包 CLI 入口文件，避免复杂的 ESM 转换问题
 */

import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST_EXE = join(ROOT, 'dist-exe');

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function step(message) {
  log(`\n${colors.bright}🦞 ${message}${colors.reset}`, colors.cyan);
}

function success(message) {
  log(`✅ ${message}`, colors.green);
}

function error(message) {
  log(`❌ ${message}`, colors.red);
}

function info(message) {
  log(`ℹ️  ${message}`, colors.blue);
}

const packageVersion = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;

step(`开始打包 OpenClaw v${packageVersion} EXE`);

try {
  // 步骤 1: 创建输出目录
  step('步骤 1/5: 准备输出目录...');

  if (existsSync(DIST_EXE)) {
    rmSync(DIST_EXE, { recursive: true, force: true });
  }
  mkdirSync(DIST_EXE, { recursive: true });
  success('输出目录已创建');

  // 步骤 2: 复制必要的资源文件
  step('步骤 2/5: 复制资源文件...');

  // 复制 dist 目录
  const srcDist = join(ROOT, 'dist');
  const destDist = join(DIST_EXE, 'dist');
  if (existsSync(srcDist)) {
    execSync(`xcopy /E /I /H /Y "${srcDist}" "${destDist}"`, { stdio: 'pipe' });
    log('  ✓ dist/', colors.dim);
  }

  // 复制 skills 目录
  const srcSkills = join(ROOT, 'skills');
  const destSkills = join(DIST_EXE, 'skills');
  if (existsSync(srcSkills)) {
    execSync(`xcopy /E /I /H /Y "${srcSkills}" "${destSkills}"`, { stdio: 'pipe' });
    log('  ✓ skills/', colors.dim);
  }

  // 复制 assets 目录
  const srcAssets = join(ROOT, 'assets');
  const destAssets = join(DIST_EXE, 'assets');
  if (existsSync(srcAssets)) {
    execSync(`xcopy /E /I /H /Y "${srcAssets}" "${destAssets}"`, { stdio: 'pipe' });
    log('  ✓ assets/', colors.dim);
  }

  // 复制 openclaw.mjs
  copyFileSync(join(ROOT, 'openclaw.mjs'), join(DIST_EXE, 'openclaw.mjs'));
  log('  ✓ openclaw.mjs', colors.dim);

  // 复制 package.json
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const minPkg = {
    name: pkg.name,
    version: pkg.version,
    type: 'module',
    bin: { openclaw: './openclaw.mjs' },
  };
  writeFileSync(join(DIST_EXE, 'package.json'), JSON.stringify(minPkg, null, 2));
  log('  ✓ package.json', colors.dim);

  success('资源文件复制完成');

  // 步骤 3: 创建 pkg 入口文件
  step('步骤 3/5: 创建 pkg 入口文件...');

  // 创建一个简化的入口文件
  const entryContent = `#!/usr/bin/env node
/**
 * OpenClaw - 打包入口
 * 直接导入 openclaw.mjs 内容
 */

import './openclaw.mjs';
`;

  const entryPath = join(DIST_EXE, 'entry-pkg.js');
  writeFileSync(entryPath, entryContent);
  success('pkg 入口文件已创建');

  // 步骤 4: 运行 pkg 打包
  step('步骤 4/5: 运行 pkg 打包...');

  info('pkg 打包可能需要几分钟...');

  try {
    const output = execSync(
      `npx pkg entry-pkg.js --targets node22-win-x64 --output openclaw.exe --no-bytecode`,
      {
        cwd: DIST_EXE,
        stdio: 'pipe',
        env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=4096' },
        timeout: 300000
      }
    ).toString();

    console.log(output);
  } catch (e) {
    // pkg 可能有警告但仍然成功
    console.log(e.stdout?.toString() || e.message);
  }

  // 检查输出
  const exePath = join(DIST_EXE, 'openclaw.exe');
  if (existsSync(exePath)) {
    success(`EXE 已生成：${exePath}`);
    const stats = readFileSync(exePath); // Just check it exists
    info(`文件大小：${(stats.length / 1024 / 1024).toFixed(1)} MB`);
  } else {
    error('EXE 生成失败');
    info('尝试使用备用方案...');

    // 备用方案：创建一个包含 Node 运行时的批处理文件
    const batContent = `@echo off
setlocal
set NODE_OPTIONS=--max-old-space-size=4096
node "%~dp0openclaw.mjs" %*
`;
    writeFileSync(join(DIST_EXE, 'openclaw.bat'), batContent);
    success('创建备用启动脚本 openclaw.bat');

    info('备用方案：使用系统 Node.js 运行');
  }

  // 步骤 5: 创建辅助文件
  step('步骤 5/5: 创建辅助文件...');

  // 安装脚本
  const installBat = `@echo off
echo Installing OpenClaw...
xcopy /E /Y /Q "%~dp0*" "%ProgramFiles%\\OpenClaw\\"
echo OpenClaw installed to %ProgramFiles%\\OpenClaw
echo Add this directory to your PATH to use openclaw command
pause
`;
  writeFileSync(join(DIST_EXE, 'install.bat'), installBat);

  // README
  const readme = `# OpenClaw v${packageVersion} - Windows EXE

## 使用方法

### 如果有 openclaw.exe:
\`\`\`
openclaw.exe --version
openclaw.exe gateway run
\`\`\`

### 如果只有 openclaw.bat:
\`\`\`
openclaw.bat --version
\`\`\`

### 或直接用 Node.js:
\`\`\`
node openclaw.mjs --version
\`\`\`

## 安装

1. 复制整个目录到 \`C:\\Program Files\\OpenClaw\`
2. 添加 \`C:\\Program Files\\OpenClaw\` 到系统 PATH
3. 运行 \`openclaw --version\` 验证

## 系统要求

- Windows 10/11
- Node.js 22+ (如果没有打包进 exe)
- 2GB+ 磁盘空间
`;

  writeFileSync(join(DIST_EXE, 'README-EXE.md'), readme);

  success('辅助文件已创建');

  // 总结
  console.log('');
  log('═══════════════════════════════════════════════════════', colors.cyan);
  success('打包完成!');
  log('═══════════════════════════════════════════════════════', colors.cyan);
  console.log('');
  log(`📦 输出目录：${DIST_EXE}`, colors.blue);
  console.log('');

  // 列出文件
  const { readdirSync } = await import('node:fs');
  log('生成的文件:', colors.bright);
  const files = readdirSync(DIST_EXE);
  for (const file of files) {
    const path = join(DIST_EXE, file);
    const stat = readdirSync(path, { withFileTypes: true });
    const isDir = stat[0]?.isDirectory();
    log(`  - ${file}${isDir ? '/' : ''}`, colors.dim);
  }
  console.log('');

  log('测试:', colors.bright);
  log(`  cd ${DIST_EXE}`, colors.dim);
  log(`  .\\openclaw.bat --version`, colors.dim);
  console.log('');

} catch (err) {
  error(`打包失败：${err.message}`);
  console.error(err.stack);
  process.exit(1);
}
