# ssh-cloud-dev — DeepSeek Harness 云端 SSH 开发插件（代码模式）

在 DeepSeek Harness（DSH）里获得一套 **VSCode 风格**的云端开发体验：

- 双击顶栏 **「代码模式」** 按钮 → 弹出服务器选择窗口（自动读取本机 **VSCode SSH config**，即 `~/.ssh/config`）→ 点选即连接
- 连接后页面变为 **左对话 + 右代码** 双栏：右侧是文件树、代码编辑器（语法高亮）、交互式 Linux 终端
- 左侧对话中的智能体通过 `ssh_*` 工具直接操作你的服务器——**改代码、跑训练、看日志**，一句话搞定
- 任务完成后再双击按钮退出代码模式，断开连接恢复纯对话界面

![overview](docs/screenshot.png)

## 功能特性

### 代码模式入口（常驻）
- 顶栏会话标题右侧「代码模式」按钮（**双击**进入/退出）
- 左侧边栏底部「⚡ 代码模式」入口（任何会话/新会话都显示，单击进入）
- 进入 = 弹出服务器选择；退出 = 断开 SSH、收起面板

### 服务器连接
- **自动读取 VSCode SSH config**（`%USERPROFILE%\.ssh\config`），解析 `Host/HostName/User/Port/IdentityFile`，支持 `~` 展开、跳过 `Host *` 通配块
- 密钥认证（推荐）/ 密码认证（PTY 应答）
- 弹窗内也可「手动连接」填写任意服务器

### 右侧代码面板（VSCode Dark+ 风格）
- **文件树**：SVG 图标、目录优先排序、单击选中/双击打开、右键菜单（新建文件/文件夹、重命名、删除、刷新）、拖拽调整面板宽度、半透明背景透出壁纸
- **代码编辑器**：单层 contenteditable 渲染（无重影、光标精确对齐）、语法高亮（Python/JS/TS/C/C++/Java/Go/Rust/Shell/JSON/YAML/Dockerfile…，VSCode Dark+ 配色）、行号（点击选中整行）、Tab 缩进、Ctrl+Z 撤销、Ctrl+S 保存、中键关闭标签、未保存关闭确认、光标行列显示
- **命令**页：执行任意 shell 命令，支持后台任务（PID/日志/检查/终止）
- **终端**页：交互式 Linux 终端（node-pty + ConPTY），ANSI 彩色渲染、提示符、Ctrl+C/Tab/↑↓、清屏、重启
- **设置**页：手动连接配置

### 智能体工具（ssh_*）
插件为每个会话的智能体注册 11 个工具：`ssh_connect`、`ssh_status`、`ssh_exec`、`ssh_exec_bg`、`ssh_proc_check`、`ssh_proc_kill`、`ssh_read_file`、`ssh_write_file`、`ssh_list_dir`、`ssh_mkdir`、`ssh_delete`。连接服务器后，直接对对话说需求即可。

## 环境要求

- Windows 10/11（终端依赖 node-pty + ConPTY；Linux 支持未完整验证）
- DeepSeek Harness（`dsh web` 部署，web 前端）
- OpenSSH 客户端（Windows 自带，`C:\Windows\System32\OpenSSH\ssh.exe`）

## 安装

1. 将本项目复制到 DSH profile 的插件目录：

   ```powershell
   # 把整个项目（含 lib/、package.json）复制到：
   $env:USERPROFILE\.dsh\profiles\web\plugins\ssh-cloud-dev
   ```

2. 把插件注册到 DSH web 依赖（二选一）：

   **方式 A（推荐，声明式）**：在 `%USERPROFILE%\.dsh\profiles\web\package.json` 的 `dependencies` 中加入：

   ```json
   "ssh-cloud-dev": "file:plugins/ssh-cloud-dev"
   ```

   然后在 `%USERPROFILE%\.dsh\profiles\web\` 执行 `pnpm install`。

   **方式 B（免安装）**：把插件目录复制一份到已解析的 node_modules：

   ```powershell
   Copy-Item "$env:USERPROFILE\.dsh\profiles\web\plugins\ssh-cloud-dev" `
             "$env:USERPROFILE\.dsh\profiles\web\node_modules\ssh-cloud-dev" -Recurse -Force
   ```

3. 在 `%USERPROFILE%\.dsh\profiles\web\cordis.patch.yml` 末尾追加（参见 `cordis.patch.example.yml`）：

   ```yaml
   - insert:
       - id: ssh-cloud-dev
         name: ssh-cloud-dev
         config: {}
   ```

4. 重启 DSH（`dsh web`），强刷页面（Ctrl+F5）。顶栏出现「代码模式」按钮、侧边栏底部出现「⚡ 代码模式」即安装成功（面板左上角显示版本号）。

### 卸载

删除 `cordis.patch.yml` 中对应的 insert 块，移除 package.json 依赖（或 node_modules 副本），重启 DSH 即可。

## 使用方法

1. **进入代码模式**：双击顶栏「代码模式」或点击侧边栏「⚡ 代码模式」→ 弹窗列出 VSCode SSH config 中的服务器 → 点选连接（或「手动连接…」）
2. **浏览代码**：文件页展开目录树，双击文件在右侧编辑器打开（语法高亮、可编辑保存）
3. **运行命令**：命令页执行命令；长时间任务勾选「后台」，用 PID/日志跟踪
4. **交互式终端**：终端页直接使用（`ls`、`python`、`nvidia-smi`…），彩色输出
5. **让智能体干活**：连接后直接在左侧对话里说，比如 *"把 train.py 的 batch size 改成 64，重新训练一轮并看日志"*
6. **退出**：再双击「退出代码模式」，断开连接恢复单栏

## 架构

```
浏览器 (client.js)                  DSH 进程 (index.js)
┌──────────────────────┐    RPC    ┌──────────────────────────────┐
│ 顶栏/侧边栏按钮       │ ────────► │ /dsh-ssh-api/rpc (HTTP JSON) │
│ 服务器选择弹窗        │           │  SSH 引擎（系统 ssh 客户端）  │
│ 文件树 / 编辑器/终端  │ ◄──────── │  node-pty (ConPTY 终端)      │
│ ssh_* 工具结果展示    │  fetch    │  ssh_* 模型工具（tools 注册） │
└──────────────────────┘           │  系统提示词段                │
                                   └──────────────────────────────┘
```

- **Host**（`lib/index.js`）：SSH 引擎（spawn 系统 ssh、密钥/密码认证、文件读写 base64 传输）、交互式终端（node-pty + ConPTY，Windows 下必须传 ssh 绝对路径）、HTTP JSON RPC（`/dsh-ssh-api/rpc`）、11 个 `ssh_*` 模型工具、系统提示词段
- **Client**（`lib/client.js`）：`window.__ModuleLoader__.load` 格式的浏览器插件，注册顶栏/侧边栏/浮层插槽；编辑器为单层 contenteditable（高亮即内容，无叠影）；终端 ANSI 彩色渲染

## 安全说明

- 密码仅保存在插件运行内存中，不回显到页面
- 文件读写默认上限 1MB（可调），二进制文件自动识别
- 删除操作有二次确认；智能体删除工具需显式 `recursive` 参数
- 插件不会上传任何数据，SSH 连接全部由本机 OpenSSH 客户端发起

## 常见问题

**终端提示「会话已退出」**：确认服务器可达、密钥正确；Windows 下 node-pty 需要 ssh 的绝对路径（插件已自动解析，一般无需处理）。

**面板左侧出现重复文字**：浏览器缓存了旧版插件脚本，`Ctrl+F5` 强刷（面板左上角应显示 v1.8+）。

**修改文件后未生效**：编辑器中 Ctrl+S（或点「保存」）写回服务器；保存后状态栏显示「已保存」。

**智能体工具不可用**：确认已连接服务器（`ssh_status`），工具只对已连接会话生效。

## License

[MIT](LICENSE)
