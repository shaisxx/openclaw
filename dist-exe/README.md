# OpenClaw Windows 运行说明

## 方法 1: 直接运行 (推荐)

如果你有 `dist-win-openclaw/` 目录：

```bash
# 使用 Node.js 运行
node dist-win-openclaw/openclaw.mjs --version

# 或使用批处理
dist-win-openclaw/openclaw.bat --version
```

## 方法 2: 使用 dist-exe 目录

```bash
# 确保系统安装了 Node.js 22+
node --version  # 应该显示 v22.x.x

# 运行
dist-exe/openclaw.bat --version
```

## 安装到系统

### 步骤 1: 复制文件

将 `dist-win-openclaw/` 或 `dist-exe/` 目录复制到：
```
C:\Program Files\OpenClaw\
```

### 步骤 2: 添加到 PATH

1. 打开"系统属性" → "高级" → "环境变量"
2. 在"系统变量"中找到 `Path`
3. 点击"编辑" → "新建"
4. 添加：`C:\Program Files\OpenClaw\`
5. 点击"确定"保存

### 步骤 3: 验证安装

打开新的命令提示符窗口：
```cmd
openclaw --version
```

## 系统要求

- **操作系统**: Windows 10/11
- **Node.js**: 22.0.0 或更高版本
- **内存**: 4GB+ RAM
- **磁盘**: 2GB+ 可用空间

## 安装 Node.js

如果系统没有 Node.js 22+：

### 方法 A: 使用 winget (推荐)
```powershell
winget install OpenJS.NodeJS.22
```

### 方法 B: 使用 nvm-windows
```powershell
# 安装 nvm-windows
# 从 https://github.com/coreybutler/nvm-windows/releases 下载并安装

# 安装 Node.js 22
nvm install 22.22.2
nvm use 22.22.2
```

### 方法 C: 手动安装
从 https://nodejs.org/ 下载 Node.js 22 LTS 安装包

## 常见问题

### "找不到 node.exe"
确保 Node.js 已正确安装并添加到 PATH。运行：
```cmd
where node
```

### "版本错误"
OpenClaw 需要 Node.js 22+。检查版本：
```cmd
node --version
```

### 内存不足
编辑 `openclaw.bat`，调整 `NODE_OPTIONS`：
```batch
set NODE_OPTIONS=--max-old-space-size=8192
```

## 卸载

1. 删除安装目录（默认：`C:\Program Files\OpenClaw\`）
2. 从 PATH 中移除该目录
3. 删除用户数据（可选）：
   ```
   %USERPROFILE%\.openclaw\
   ```

## 获取帮助

- 文档：https://docs.openclaw.ai
- GitHub: https://github.com/openclaw/openclaw/issues
- Discord: https://discord.gg/clawd
