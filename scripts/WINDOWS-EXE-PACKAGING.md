# OpenClaw Windows EXE 打包方案

## 现状说明

由于 OpenClaw 项目的复杂性（ESM 模块、动态导入、native 模块等），使用 pkg 打包为单文件 exe 会遇到以下问题：

1. **ESM/CJS 混合格式** - tsdown 构建的输出包含 top-level await 和 export 语句，pkg 无法正确转换
2. **动态导入** - 项目使用 `await import()` 进行懒加载，pkg 无法静态分析
3. **Native 模块** - sharp、node-llama-cpp、matrix-sdk-crypto 等 native 依赖无法打包
4. **资源文件** - 大量静态资源需要正确包含

## 推荐方案：简化打包 (已实现)

使用 `pnpm package:win:simple` 命令创建一个完整的、可运行的包：

```bash
nvm use 22.22.2
pnpm build
pnpm package:win:simple
```

输出：`dist-win-openclaw/` 目录结构
- `openclaw.bat` - 启动脚本
- `install.bat` - 安装脚本
- `dist/` - 预构建代码
- `node_modules/` - 依赖
- `skills/`, `assets/`, `docs/` - 资源文件

测试：
```bash
node dist-win-openclaw/openclaw.mjs --version
# OpenClaw 2026.3.28
```

## 创建单文件 exe 的替代方案

如果确实需要单文件 exe，有以下选择：

### 方案 1: 使用第三方工具打包

使用工具如：
- **Enigma Virtual Box** (免费) - 将目录打包为单文件 exe
- **MoleBox** - 商业打包工具
- **WinRAR SFX** - 创建自解压压缩包

示例（使用 Enigma Virtual Box）：
1. 运行 `pnpm package:win:simple`
2. 下载 Enigma Virtual Box
3. 输入文件：`dist-win-openclaw/openclaw.bat`
4. 输出文件：`openclaw-single.exe`
5. 添加整个 `dist-win-openclaw` 目录到文件列表

### 方案 2: 使用 pkg 打包简化版本

创建一个极度简化的入口文件：

```bash
npx pkg openclaw-pkg.js --targets node22-win-x64 --output openclaw.exe
```

但这种方式无法处理复杂依赖，仅适用于简单场景。

### 方案 3: 使用 Docker 创建 Windows 容器

```bash
docker build -f Dockerfile.windows -t openclaw-builder .
docker run --rm -v $(pwd)/dist:/app/dist openclaw-builder
```

### 方案 4: 创建 MSIX 包 (Windows 应用商店格式)

使用 `makeappx.exe` 创建 MSIX 包：

```powershell
makeappx pack /d dist-win-openclaw /p openclaw.msix
```

## 当前最佳实践

1. 使用 `pnpm package:win:simple` 创建包
2. 使用 NSIS 创建安装程序 (`installer.nsi`)
3. 压缩为 ZIP 分发

## 未来改进

长期来看，可以考虑：
- 使用 Bun 打包 (当 Bun 打包功能成熟时)
- 使用 Deno 打包
- 重构代码以更好地支持 pkg 打包
