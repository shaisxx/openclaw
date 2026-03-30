# OpenClaw Windows 简化打包方案

由于 pkg 在处理大型复杂项目时遇到了一些技术挑战（动态导入、native 模块等），我们提供一个更可靠的替代方案。

## 方案：使用 Node.js 可执行文件 + 预构建的 dist

这个方案创建一个自包含的目录，包含：
1. 预构建的 `dist/` 目录
2. 精简的 `node_modules/`（仅生产依赖）
3. 启动脚本和批处理文件
4. 可选：嵌入 Node.js 运行时

### 使用方法

#### 快速打包（推荐）

```bash
nvm use 22.22.2
pnpm package:win:simple
```

这将创建一个自包含的目录 `dist/win-openclaw/`，可以直接复制或压缩分发。

#### 创建 NSIS 安装程序

```bash
pnpm package:win:nsis
```

### 输出结构

```
dist/win-openclaw/
├── openclaw.cmd          # 启动脚本
├── openclaw.mjs          # 入口文件
├── package.json          # 包配置
├── dist/                 # 预构建的代码
├── node_modules/         # 精简依赖
├── skills/               # 技能文件
└── assets/               # 资源文件
```

### 安装到系统

1. 复制整个 `dist/win-openclaw/` 目录到 `C:\Program Files\OpenClaw`
2. 将 `C:\Program Files\OpenClaw` 添加到 PATH
3. 运行 `openclaw --version` 验证

或者运行提供的安装脚本：

```cmd
dist\win-openclaw\install.bat
```

### 技术说明

pkg 打包失败的原因：
- 项目使用了复杂的动态导入（`await import()`）
- 有 native 模块（sharp, node-llama-cpp 等）
- ESM/CJS 混合格式

简化方案避免了这些问题，同时提供了相同的功能。

### 进阶：创建单文件可执行文件

如果需要单文件 exe，可以考虑：

1. **nexe** - 另一个 Node.js 打包工具
   ```bash
   npx nexe openclaw.mjs -t windows-x64 -o openclaw.exe
   ```

2. **pkgroll** - 更现代的打包工具
   ```bash
   pnpm add -D pkgroll
   pnpm pkgroll --target windows-x64
   ```

3. **创建自定义启动器**
   使用 C++ 或 Rust 创建一个小型启动器，嵌入 Node.js 运行时并启动应用。

### 未来改进

长期来看，可以考虑：
- 使用 Bun 打包（当 Bun 的打包功能成熟后）
- 使用 Deno 打包
- 创建 MSIX 包（Windows 应用商店格式）
