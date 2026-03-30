# OpenClaw Windows 打包指南

本目录包含用于 Windows 平台的打包配置和脚本。

## 快速开始

### 前置要求

1. **Node.js 22+** - [下载地址](https://nodejs.org/)
2. **pnpm** - `npm install -g pnpm`
3. **NSIS** (可选，用于生成安装程序) - [下载地址](https://nsis.sourceforge.io/Download)

### 打包步骤

#### 方法 1: 完整打包 (推荐)

```bash
# 安装依赖
pnpm install

# 运行完整打包流程 (包括 NSIS 安装程序)
pnpm package:win:full
```

#### 方法 2: 仅打包可执行文件

```bash
# 仅使用 pkg 打包，不生成安装程序
pnpm package:win
```

#### 方法 3: 仅生成 NSIS 安装程序

```bash
# 假设已经运行过 pnpm package:win
pnpm package:win:nsis
```

## 输出文件

打包完成后，会在 `dist/` 目录生成以下文件：

```
dist/
├── win/
│   ├── openclaw-win-x64.exe       # x64 架构可执行文件
│   ├── openclaw-win-arm64.exe     # ARM64 架构可执行文件
│   ├── openclaw.cmd               # Windows 启动脚本
│   ├── install.bat                # 简易安装脚本
│   └── uninstall.bat              # 简易卸载脚本
└── openclaw-installer.exe         # NSIS 专业安装程序 (可选)
```

## 使用方法

### 使用简易安装包

1. 将 `dist/win/` 目录复制到目标机器
2. 运行 `install.bat` 进行安装
3. 打开新的命令行终端，运行 `openclaw --version` 验证安装
4. 运行 `openclaw onboard` 完成初始配置

### 使用 NSIS 安装程序

1. 运行 `dist/openclaw-installer.exe`
2. 按照安装向导完成安装
3. 安装完成后会自动创建桌面和开始菜单快捷方式

## 故障排除

### pkg 打包失败

确保已安装 `pkg`：

```bash
pnpm add -D @yao-pkg/pkg
```

### NSIS 编译失败

确保 NSIS 已正确安装并添加到 PATH：

```bash
# 验证 NSIS 安装
makensis /VERSION
```

### 可执行文件被 SmartScreen 拦截

这是未签名程序的正常行为。用户需要点击"更多信息" -> "仍要运行"。

要消除 SmartScreen 警告，需要对可执行文件进行代码签名：

```bash
# 使用 SignTool (需要代码签名证书)
signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 \
  dist\win\openclaw-win-x64.exe
```

## 高级配置

### 自定义 pkg 配置

编辑 `pkg.config.json`：

```json
{
  "pkg": {
    "targets": [
      "node22-win-x64",
      "node22-win-arm64"
    ],
    "outputPath": "dist/win"
  }
}
```

### 自定义 NSIS 安装程序

编辑 `installer.nsi` 文件，可以修改：
- 安装界面文本
- 安装目录
- 快捷方式位置
- 注册表项

### 交叉编译 (在非 Windows 系统上)

可以使用 Docker 进行交叉编译：

```bash
# 构建 Docker 镜像
docker build -f Dockerfile.windows -t openclaw-win-builder .

# 运行打包
docker run --rm -v $(pwd)/dist:/app/dist openclaw-win-builder
```

## 架构说明

### x64 vs ARM64

- **x64**: 适用于绝大多数 Intel/AMD Windows 电脑
- **ARM64**: 适用于高通 Snapdragon X Elite/Plus 等 ARM 架构 Windows 设备

## 安全检查

打包前建议运行：

```bash
# 安全审计
pnpm audit
node scripts/audit-seams.mjs

# 依赖检查
pnpm check
```

## 相关文件

- `scripts/package-win.js` - 主打包脚本
- `pkg.config.json` - pkg 打包配置
- `installer.nsi` - NSIS 安装脚本
- `package.json` - npm scripts 定义

## 技术支持

遇到问题？

- GitHub Issues: https://github.com/openclaw/openclaw/issues
- Discord: https://discord.gg/clawd
- 文档：https://docs.openclaw.ai
