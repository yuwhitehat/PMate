# macOS 零基础教程：从安装 Codex 到在飞书里使用 AI PM 助手

版本：v2.3 macOS 原生运行稿（国内网络默认版）  
日期：2026-08-16  
适合：不会打开命令行、没有写过代码的同学

## 先说结果：做完以后，你会得到什么

你会在一台 Mac 上完成下面这条链路：

```text
Mac
  → 在“终端”里安装 Codex
  → 用阿里云百炼或 DeepSeek 给 Codex 提供模型
  → 打开从 XiaoPaw 下载的 AI PM 助手 Workspace
  → 创建自己的飞书测试组织和机器人
  → 在 Mac 本机安装 Git、Go 和 MySQL
  → 在 Mac 本机启动 Codex Workspace Bot
  → 在飞书里给 AI PM 助手发消息并收到回复
```

这一版已经补齐 macOS 原生初始化器和 `launchd` 控制器，所以不再需要 Multipass、Ubuntu 或 Docker。Codex、Workspace、Bot 和 MySQL 都在同一个 Mac 用户环境中运行，前面配置过的模型和 AI PM 目录可以直接复用。

预计用时：第一次配置约 2～3 小时。  
建议电脑：macOS 14 或更高；至少 8 GB 内存，最好 16 GB；至少留出 15 GB 空间。

## 三条安全规则

1. API Key、飞书 App Secret、数据库密码都像银行卡密码，不要发到群里，不要截图，不要粘贴进飞书文档。
2. 优先使用官方地址、阿里系 npmmirror 和项目自己的 GitHub 仓库。只有 GitHub 确实无法访问时，才使用教程标注的临时代理，并且必须回验文件哈希。
3. 每一步结束都做“本步检查”。检查没有通过，就先停下排错。

## 先认识“终端”

终端就是一个可以输入文字命令的窗口。你不用背命令，只要复制本教程里的命令。

打开方法：

1. 同时按 `Command + 空格`。
2. 输入“终端”或 `Terminal`。
3. 按回车。

以后看到“在 Mac 终端执行”，就是把命令粘贴进这个窗口，再按回车。

---

# 第 1 步：在 Mac 上安装 Codex

## 1.1 先走 OpenAI 官方安装路线

在 Mac 终端执行：

```bash
curl -fsSL https://chatgpt.com/codex/install.sh | sh
```

安装完成后，关闭终端，再重新打开终端。执行：

```bash
codex --version
```

只要看到类似下面的版本号就算成功：

```text
codex-cli 0.147.0
```

你的版本可能更高，不要求和示例完全相同。

## 1.2 国内网络备用路线

如果官方安装器提示无法连接 `chatgpt.com`、`releases.openai.com` 或 GitHub，需要先安装 Node.js。

1. 浏览器打开 [Node.js 官方下载页](https://nodejs.org/en/download)。
2. 下载标有 `LTS` 的 macOS 安装包。
3. 双击 `.pkg` 文件，按提示安装。
4. 如果公司网络打不开 Node.js 官网，可使用 [npmmirror 的 Node.js 镜像](https://npmmirror.com/mirrors/node/)，或向 IT/课程方索要可信离线安装包。

重新打开终端，检查：

```bash
node --version
```

```bash
npm --version
```

两条都有版本号后，执行：

```bash
sudo npm install -g @openai/codex --registry=https://registry.npmmirror.com
```

它会让你输入 Mac 登录密码。输入时屏幕不会显示字符，输入完按回车。

最后检查：

```bash
codex --version
```

npmmirror 只能解决 npm 包下载，不能替公司网络放行模型 API、飞书和 GitHub。如果这些地址也被封锁，请联系 IT，不要下载来路不明的 Codex 程序。

## 第 1 步检查

在 Mac 终端执行：

```bash
sw_vers
```

```bash
codex --version
```

你应该看到 macOS 信息和 `codex-cli` 版本号。

如果出现 `codex: command not found`：

1. 关闭终端后重新打开。
2. 仍然不行，执行第 1.2 节的 npm 镜像安装命令。
3. npm 安装报权限错误时，确认命令最前面有 `sudo`。

---

# 第 2 步：给 Codex 接上百炼或 DeepSeek

只选择一种。课堂全流程建议先使用方案 A 的阿里云百炼。方案 B 是 DeepSeek 官方直连。

## 方案 A：阿里云百炼 Token Plan 个人版（课堂推荐）

### 2A.1 注册并获取 API Key

1. 浏览器打开 [阿里云百炼 Token Plan 个人版](https://bailian.console.aliyun.com/cn-beijing?tab=plan)。
2. 登录或注册阿里云账号，并按页面要求完成必要的实名认证。
3. 查看当前价格、额度、续费方式和数据条款后，再决定是否购买个人版套餐。
4. 进入“我的订阅”或 Token Plan 管理页。
5. 找到“API Key”，点击复制。

Token Plan 个人版专属 Key、团队版 Key、Coding Plan Key 和按量计费 Key 不能混用。本教程只使用 Token Plan 个人版专属 Key。

### 2A.2 安全保存 Key

在 Mac 终端整段执行：

```bash
printf '请粘贴百炼 Token Plan API Key，然后按回车：'
read -s AIPM_BAILIAN_KEY
printf '\n'
printf 'export %s=%q\n' 'OPENAI_API_KEY' "$AIPM_BAILIAN_KEY" >> ~/.zshrc
unset AIPM_BAILIAN_KEY
source ~/.zshrc
```

粘贴时不会显示 Key，这是正常的。

不要执行 `echo $OPENAI_API_KEY`。用下面的命令只检查“有没有值”：

```bash
test -n "$OPENAI_API_KEY" && echo 'API Key 已写入' || echo 'API Key 还没有写入'
```

### 2A.3 创建百炼模型说明文件

执行：

```bash
mkdir -p ~/.codex
nano ~/.codex/model-catalog.local.json
```

把下面全部内容粘贴进去：

```json
{
  "models": [
    {
      "slug": "qwen3.8-max",
      "display_name": "qwen3.8-max",
      "description": "Alibaba Cloud Model Studio model",
      "default_reasoning_level": "xhigh",
      "supported_reasoning_levels": [
        {"effort": "low", "description": "更快"},
        {"effort": "medium", "description": "平衡"},
        {"effort": "xhigh", "description": "最深入"}
      ],
      "context_window": 983616,
      "effective_context_window_percent": 95,
      "supports_parallel_tool_calls": false,
      "supports_image_detail_original": true,
      "input_modalities": ["text", "image"],
      "shell_type": "default",
      "visibility": "list",
      "supported_in_api": true,
      "priority": 1,
      "base_instructions": "",
      "support_verbosity": false,
      "supports_reasoning_summaries": false,
      "experimental_supported_tools": [],
      "truncation_policy": {
        "mode": "bytes",
        "limit": 10000
      }
    }
  ]
}
```

保存方法：按 `Control + O`，按回车，再按 `Control + X`。

### 2A.4 创建 Codex 配置

执行：

```bash
nano ~/.codex/config.toml
```

粘贴：

```toml
model = "qwen3.8-max"
model_provider = "bailian_token_plan_personal"
model_reasoning_effort = "medium"
model_catalog_json = "~/.codex/model-catalog.local.json"

[model_providers.bailian_token_plan_personal]
name = "Bailian Token Plan Personal"
base_url = "https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1"
env_key = "OPENAI_API_KEY"
wire_api = "responses"
```

按 `Control + O`、回车、`Control + X` 保存。

### 2A.5 验证百炼

```bash
codex doctor --summary
```

```bash
mkdir -p ~/Documents/codex-first-test
cd ~/Documents/codex-first-test
codex
```

进入 Codex 后输入：

```text
请告诉我当前目录在哪里，并说明你现在使用的模型名称。先不要修改任何文件。
```

能正常回答就说明接通。输入 `/exit`，或按 `Control + C`，可以退出。

百炼常见错误：

- `401 Unauthorized`：Key 不完整，或 Key 类型和地址不匹配。
- `404 Not Found`：Base URL 或模型名写错。
- `429`：请求过快或套餐额度用尽。
- `wire_api = "chat" is no longer supported`：使用了旧配置；最新版 Codex 主路线要用 Responses 模型。

## 方案 B：DeepSeek 官方直连

DeepSeek 当前官方文档已经明确支持 Codex 所需的 Responses API。

### 2B.1 注册并获取 Key

1. 打开 [DeepSeek 开放平台](https://platform.deepseek.com/)。
2. 注册并登录。
3. 按页面要求完成充值或开通。
4. 打开 [API Keys 页面](https://platform.deepseek.com/api_keys)。
5. 创建并复制一个 Key。

### 2B.2 运行 DeepSeek 官方配置脚本

在 Mac 终端执行：

```bash
bash <(curl -fsSL https://cdn.deepseek.com/api-docs/codex-deepseek-setup-en.sh)
```

按菜单选择 `deepseek-v4-flash` 或 `deepseek-v4-pro`。第一次建议选 flash。

官方脚本会备份旧配置、写模型目录、写 Responses 配置并检查格式。DeepSeek Key 会被写进本机 Codex 配置，所以再执行：

```bash
chmod 600 ~/.codex/config.toml
```

验证：

```bash
cd ~/Documents/codex-first-test
codex
```

启动页显示你选择的 DeepSeek 模型就算成功。要切回原配置，再运行同一脚本，选择恢复原配置的菜单项。

## 第 2 步检查

- `codex doctor --summary` 能读取配置。
- Codex 能通过百炼或 DeepSeek 回答测试问题。
- API Key 没有出现在截图、聊天或文档里。

---

# 第 3 步：下载并打开 AI PM 助手 Workspace

使用态运行包通常包含：

```text
README.md
workspace/   AI PM 助手本身，尽量不要改
user/        你的资料、记忆和新产物
```

本教程根据 XiaoPaw 当前导出合同和代码完成文字 Review，但没有在本轮擅自进入 Prod 重新导出。实际按钮和文件名以你当时看到的线上页面为准。

## 3.1 下载运行包

1. 浏览器登录 XiaoPaw。
2. 进入“我的使用”。
3. 找到“AI PM 助手”。
4. 点击“运行包 / 本地运行与迁移”。
5. 没有包时点击“生成运行包”。
6. 等待“运行包已就绪”。
7. 点击“下载 ZIP”。

## 3.2 解压并移动到固定位置

1. 打开 Finder 的“下载”文件夹。
2. 双击刚下载的 ZIP。
3. 把解压出来的文件夹改名为 `aipm-assistant`。
4. 把它拖到 Finder 左侧的“文稿”目录。

在 Mac 终端执行：

```bash
ls ~/Documents/aipm-assistant
```

应该看到 `README.md`、`workspace` 和 `user`。

## 3.3 保留平台配置，换成本机配置

执行：

```bash
export PACKAGE_ROOT="$HOME/Documents/aipm-assistant"
export WORKSPACE_DIR="$PACKAGE_ROOT/workspace"
export USER_DIR="$PACKAGE_ROOT/user"
export RUNTIME_HOME="$USER_DIR/runtime-home"
```

检查：

```bash
test -f "$RUNTIME_HOME/config.toml" && echo '找到平台配置' || echo '没有找到平台配置，请先停下'
```

显示“找到平台配置”后执行：

```bash
cp -n "$RUNTIME_HOME/config.toml" "$RUNTIME_HOME/config.xiaopaw-platform.toml"
cp "$HOME/.codex/config.toml" "$RUNTIME_HOME/config.toml"
chmod 600 "$RUNTIME_HOME/config.toml"
```

百炼用户再执行：

```bash
cp "$HOME/.codex/model-catalog.local.json" "$RUNTIME_HOME/model-catalog.local.json"
```

不要删除 `config.xiaopaw-platform.toml`。它只用来留档，不能直接在本机运行，因为可能包含 `xiaopaw_proxy`、平台内网地址或凭据引用。

## 3.4 修正本地多角色路径

整段执行：

```bash
if [ -d "$WORKSPACE_DIR/agents" ]; then
  printf '\n[agents]\nmax_depth = 1\n' >> "$RUNTIME_HOME/config.toml"
  for AIPM_AGENT_FILE in "$WORKSPACE_DIR"/agents/*.toml; do
    [ -e "$AIPM_AGENT_FILE" ] || continue
    AIPM_AGENT_NAME=$(basename "$AIPM_AGENT_FILE" .toml)
    printf '\n[agents.%s]\nconfig_file = "%s"\n' "$AIPM_AGENT_NAME" "$AIPM_AGENT_FILE" >> "$RUNTIME_HOME/config.toml"
  done
fi
```

## 3.5 在 Mac 终端启动 AI PM 助手

执行：

```bash
export CODEX_HOME="$RUNTIME_HOME"
export AIPM_MOUNT_WORKSPACE_DIR="$WORKSPACE_DIR"
export AIPM_MOUNT_USER_DIR="$USER_DIR"
export AIPM_STATE=use
export SANDBOX_STATE=use
cd "$WORKSPACE_DIR"
codex --sandbox workspace-write --ask-for-approval on-request
```

进入后输入：

```text
请先阅读当前 Workspace 的入口规则，告诉我你是谁、你能帮我做什么，以及我的个人产物应该写到哪个目录。先不要修改任何文件。
```

本机基础模式不能像线上容器一样强制锁住 `workspace/`。把它当作应用本体，不要随意修改；新资料和新产物写到 `user/`。

检查完成后输入：

```text
/exit
```

确认重新看到终端提示符，再进入第 4、5 步。不要把 `git` 或 `./scripts/...` 命令输入 Codex 对话框。

## 第 3 步检查

- 解压目录有 `README.md`、`workspace/`、`user/`。
- 平台配置已备份成 `config.xiaopaw-platform.toml`。
- `CODEX_HOME="$RUNTIME_HOME" codex doctor --summary` 能读取配置。
- 在 Workspace 中启动 Codex 后，AI PM 助手能介绍自己。

如果提示平台 Adapter、平台代理或 `127.0.0.1` 连接失败，这是正常差异。ZIP 不包含 XiaoPaw 的模型代理、积分、Trace、后台任务和所有平台工具。

---

# 第 4 步：创建飞书测试组织和机器人

“创建企业”在这里指创建一个飞书组织空间，不是工商注册公司。可以只给自己测试。

## 4.1 创建飞书组织

没有飞书账号时：

1. 从 [飞书官网](https://www.feishu.cn/) 下载并安装飞书。
2. 用 `+86` 中国大陆手机号注册。
3. 角色选择“企业/团队/组织负责人”。
4. 点击“开启飞书之旅”。
5. 组织名称可写“你的名字 + AI 测试”。

已经有飞书账号时：

1. 点击左上角头像。
2. 点击“登录更多账号”。
3. 点击“创建新账号”。
4. 用手机号验证，选择“企业/团队/组织负责人”。

完成后，你是这个测试组织的第一位超级管理员。

## 4.2 创建企业自建应用

1. 浏览器打开 [飞书开放平台开发者后台](https://open.feishu.cn/app)。
2. 确认右上角选中刚创建的测试组织。
3. 点击“创建企业自建应用”。
4. 名称填 `AI PM 助手`。
5. 描述填 `通过本机 Codex Workspace Bot 使用 AI PM 助手`。
6. 上传图标，点击“创建”。

## 4.3 添加机器人能力

进入应用后：

1. 点击“应用能力 > 添加应用能力”。
2. 找到“机器人”。
3. 点击“添加”。

## 4.4 开通四项基础权限

进入“开发配置 > 权限管理”，点击“开通权限”，逐个搜索并开通应用身份权限：

1. `读取用户发给机器人的单聊消息`  
   `im:message.p2p_msg:readonly`
2. `接收群聊中@机器人消息事件`  
   `im:message.group_at_msg:readonly`
3. `以应用的身份发消息`  
   `im:message:send_as_bot`
4. `创建和更新流式卡片`  
   `cardkit:card:write`

前三项负责机器人收发消息；第四项是因为当前 Bot 使用流式卡片展示处理进度。文档、云盘、图片和文件属于扩展能力，初次跑通时不要一次开所有敏感权限。

## 4.5 配置长连接和消息事件

1. 进入“事件与回调”或“事件订阅”。
2. 选择“使用长连接接收事件”。
3. 点击“添加事件”。
4. 添加“接收消息 v2.0”。
5. 确认事件标识是 `im.message.receive_v1`。

长连接不需要公网 IP、域名或内网穿透，但这台 Mac 必须保持联网，公司网络要允许 WebSocket。

## 4.6 保存 App ID 和 App Secret

1. 进入“基础信息 > 凭证与基础信息”。
2. 复制以 `cli_` 开头的 App ID。
3. 查看并复制 App Secret。
4. 存进自己的密码管理器或本机安全记事处。

不要把 App Secret 发到飞书、课程作业或 GitHub。

## 4.7 发布应用

1. 进入“应用发布 > 版本管理与发布”。
2. 点击“创建版本”。
3. 版本号填 `1.0.0`。
4. 更新说明填 `首次接入本机 Codex Workspace Bot`。
5. 可用范围至少包含你自己。
6. 保存、提交并完成管理员审核或免审发布。

修改能力、权限或事件后，需要重新发布新版本。

## 第 4 步检查

- 有机器人能力。
- 四项基础权限已开通，包括当前流式卡片所需的 `cardkit:card:write`。
- 已使用长连接并订阅 `im.message.receive_v1`。
- 应用已发布，可用范围包含你。
- App ID 和 App Secret 已安全保存。

---


# 第 5 步：在 Mac 本机运行 Codex Workspace Bot

这一版不再创建 Ubuntu，也不需要 Multipass 或 Docker。Bot、MySQL、Codex 和 AI PM Workspace 都直接运行在当前 Mac 上。

最终结构是：

```text
飞书
  ↕ 长连接
Mac 本机的 Codex Workspace Bot
  ├─ 调用 Mac 本机的 Codex
  ├─ 读取 ~/Documents/aipm-assistant/workspace
  ├─ 把个人资料写入 ~/Documents/aipm-assistant/user
  └─ 把 App、会话和任务状态保存到本机 MySQL
```

## 5.1 安装 Git

先在 Mac 终端执行：

```bash
git --version
```

如果看到 `git version ...`，直接进入下一节。

如果弹出“需要命令行开发者工具”：

1. 点击“安装”。
2. 等待安装完成。
3. 关闭终端，重新打开。
4. 再执行一次 `git --version`。

没有弹窗但仍提示找不到 Git 时，执行：

```bash
xcode-select --install
```

## 5.2 安装 Homebrew

Homebrew 用来安装 Go 和 MySQL。零基础用户建议使用官方 `.pkg` 安装器，不要复制来源不明的一键脚本。

1. 浏览器打开 [Homebrew 官方安装页](https://brew.sh/)。
2. 进入官方安装说明，下载最新 `.pkg`。
3. 双击安装，按提示完成。
4. 安装结束后，按安装器给出的提示把 Homebrew 加入 PATH。
5. 关闭终端并重新打开。

检查：

```bash
brew --version
```

看到版本号就算成功。

## 5.3 下载 Codex Workspace Bot

先走项目官方 GitHub：

```bash
cd "$HOME"
git clone --branch main --single-branch https://github.com/kid0317/codex_workspace_bot.git
cd "$HOME/codex_workspace_bot"
ls
```

应该看到：

```text
README.md
config.yaml.template
macos_bot_controller.sh
scripts/macos_native_setup.sh
scripts/macos_native_add_workspace.sh
```

### 国内网络临时备用

项目目前没有已经确认的 Gitee/GitCode 官方同步仓库。第三方 GitHub 代理会增加供应链风险，所以只在官方地址确实无法访问时临时使用。

截至 2026-08-16，下面的代理路径已实测可以读取项目；它不是 GitHub 或课程方官方服务：

```bash
cd "$HOME"
git clone --branch main --single-branch \
  https://gh-proxy.com/https://github.com/kid0317/codex_workspace_bot.git
cd "$HOME/codex_workspace_bot"
git remote set-url origin https://github.com/kid0317/codex_workspace_bot.git
```

下载后必须回验三个 macOS 原生核心脚本：

```bash
shasum -a 256 scripts/macos_native_setup.sh scripts/macos_native_add_workspace.sh macos_bot_controller.sh
```

本教程对应的主干提交是 `6927c85bd85accfe574b77d481b151c1fbe343bb`，三个核心脚本哈希是：

```text
1afdc85361dde11e4d199d0cf0668e2c0a2d6ce1aee31cc2682efe393ae4d983  scripts/macos_native_setup.sh
89b6bd4368f90e02b20e8931f0c6a219786f3de310f25d8fa42fd434c79b63c0  scripts/macos_native_add_workspace.sh
3383ee5c0ec0923b3ec418d8806819556505220087a8069b188aa83acb283709  macos_bot_controller.sh
```

三行必须完全一致。只要不一致，就不要运行脚本，改用课程方提供的同版本 ZIP。

> 以上提交和哈希已于 2026-08-17 从公开 GitHub `main` 分支回读并复核。后续主干更新时，应以课程当期公布的提交和哈希为准。

Git 仓库下载完成后，Go 依赖在国内仍可能很慢。后面的初始化器会默认使用 `goproxy.cn,direct`，不需要现在手工修改。

## 5.4 先做一次只读检查

进入 Bot 目录：

```bash
cd "$HOME/codex_workspace_bot"
./scripts/macos_native_setup.sh --check
```

它只做本机文件与命令检查，不会调用 Homebrew、访问网络、安装软件、修改 MySQL 或写入凭据。

如果你拿到的是较早版本，并且检查停在 `[OK] curl` 后面，请先更新主干再重试：

```bash
cd "$HOME/codex_workspace_bot"
git pull --ff-only origin main
./scripts/macos_native_setup.sh --check
```

常见结果：

- `git`、`brew`、`codex` 已经有了。
- `go` 或 `mysql@8.4` 还缺少，这是正常的，下一节由初始化器安装。
- 如果缺少 `codex`，先回到教程第 1 步。

## 5.5 运行交互式初始化

在 Bot 目录执行：

```bash
cd "$HOME/codex_workspace_bot"
./scripts/macos_native_setup.sh
```

脚本会一步一步问问题。你只需要按下面的表填写：

| 屏幕上的问题 | 应该怎么选 |
|---|---|
| 是否安装 Go / MySQL | 选 `Y` |
| AI PM 运行包目录 | 直接回车，默认是 `~/Documents/aipm-assistant` |
| 是否写入当前 `OPENAI_API_KEY` | 百炼用户选 `Y`；DeepSeek 官方脚本已经把凭据写入 Codex 配置时，可按实际提示处理 |
| Bot 名称 | 直接回车，使用 `aipm-assistant` |
| 飞书 App ID | 粘贴第 4 步保存的 `cli_...` |
| 飞书 App Secret | 粘贴第 4 步保存的 Secret；输入时屏幕不显示 |
| 模型名称 | 一般直接回车，沿用 Runtime 配置中的模型 |
| 推理强度 | 一般直接回车，沿用 Runtime 配置 |
| 是否现在启动 Bot | 选 `Y` |

这个脚本会自动完成：

1. 用 Homebrew 安装 Go 和 `mysql@8.4`。
2. 启动本机 MySQL。
3. 创建 `codex_workspace_bot` 数据库和本机专用数据库账号。
4. 生成数据库密码和四个稳定的本机加密 Key。
5. 把秘密信息写进不会提交 Git 的 `.env`，权限设为 `600`。
6. 把 `CODEX_HOME` 指向第 3 步准备好的 Runtime HOME。
7. 把 AI PM 的 `workspace` 和 `user` 目录写入运行环境。
8. 通过 `appctl` 把飞书 App 和 Workspace 写入 MySQL。
9. 构建 Bot。
10. 用 macOS 自带的 `launchd` 启动 Bot。

网络配置不需要再选择。脚本默认关闭 Homebrew 安装前的自动更新，使用清华 TUNA 的 Homebrew API/Bottle 镜像，并为 Go 使用 `goproxy.cn,direct`。这些设置只对本次初始化进程及其子进程生效，不会改写你的 Shell 配置文件；已经设置自定义镜像或 `GOPROXY` 的用户会继续使用自己的地址。

脚本不会：

- 把 App Secret 打印出来。
- 把 Secret 放进执行命令参数。
- 把 MySQL root 密码长期保存。
- 手工改业务数据库表。
- 创建 Ubuntu、Docker 或虚拟机。

## 5.6 看懂“初始化成功”

成功时会看到类似：

```text
MySQL 已启动。
数据库和本机应用账号已就绪。
updated aipm-assistant
飞书 App 与 Workspace 已写入本机 MySQL。
built .../runtime/codex_workspace_bot
service ready
launchd: loaded
healthz: ok
```

再手工检查一次：

```bash
cd "$HOME/codex_workspace_bot"
./macos_bot_controller.sh status
```

`healthz: ok` 表示进程活着。`readyz` 里不应出现 `failed` 或 `disconnected`。

检查 App 与 Workspace：

```bash
cd "$HOME/codex_workspace_bot"
./runtime/safedotenv exec --file ./.env -- ./runtime/appctl list --config ./config.yaml
```

应该看到 `aipm-assistant`、飞书 App ID 和你的 `.../aipm-assistant/workspace` 路径。`list` 不会显示 App Secret。不要用 `. ./.env` 或 `source .env` 直接执行配置文件；现在由 `safedotenv` 把它当作纯数据读取。

## 5.7 在飞书完成真实验收

1. 打开飞书，确认切到第 4 步创建的测试组织。
2. 搜索并打开“AI PM 助手”，或把机器人加入测试群。
3. 群聊里先 `@AI PM 助手`。
4. 发送：

```text
/status
```

5. 再发送：

```text
请介绍一下你是谁，以及你可以帮助产品经理完成哪些工作。先不要创建文件。
```

6. 最后发一个会生成文件的测试：

```text
请在我的用户目录中创建一个“本机验收记录.md”，写明今天已经通过飞书连接到本机 AI PM 助手。不要修改 Workspace 应用目录。
```

收到回复后，在 Mac 终端检查：

```bash
find "$HOME/Documents/aipm-assistant/user" -name '本机验收记录.md' -print
```

真实消息有回复，文件也落在 `user` 而不是 `workspace`，才算整条链路跑通。

## 5.8 以后怎么启动、停止和看日志

进入 Bot 目录：

```bash
cd "$HOME/codex_workspace_bot"
```

查看状态：

```bash
./macos_bot_controller.sh status
```

修改配置或更新代码后重启：

```bash
./macos_bot_controller.sh restart
```

查看最近日志：

```bash
./macos_bot_controller.sh logs
```

安全停止：

```bash
./macos_bot_controller.sh stop
```

重新启动：

```bash
./macos_bot_controller.sh start
```

LaunchAgent 文件在：

```text
~/Library/LaunchAgents/com.kid0317.codex-workspace-bot.plist
```

它不保存 API Key、App Secret 或数据库密码。秘密仍只在 Bot 仓库的 `.env`。

## 5.9 在同一台 Mac 上添加第 2 个 Workspace

你不需要为每个 Workspace 再安装一遍 Codex、MySQL 和 Bot。同一套 Bot 可以管理多个 Workspace。

但要记住一条规则：

```text
1 个 Workspace = 1 个独立的飞书企业自建应用
```

例如：

```text
“AI PM 助手”机器人 ↔ aipm-assistant Workspace
“调研助手”机器人 ↔ research-assistant Workspace
```

不要让两个 Workspace 共用同一个飞书 App ID。

### 5.9.1 先准备第 2 个 Workspace 和飞书应用

1. 按第 3 步的方法，下载、解压并检查第 2 份 Workspace。
2. 把它放在一个固定目录。例如：

```text
~/Documents/research-assistant/workspace
```

3. 按第 4 步的方法，再创建一个飞书企业自建应用。
4. 给新应用添加机器人、权限和消息事件，并发布版本。
5. 把新应用的 App ID 和 App Secret 保存在密码管理器中。

### 5.9.2 运行“添加 Workspace”交互脚本

打开“终端”，复制下面两行，每行后按一次回车：

```bash
cd "$HOME/codex_workspace_bot"
./scripts/macos_native_add_workspace.sh
```

脚本会一个问题一个问题地询问。你需要准备的答案是：

| 脚本问什么 | 你应该填什么 |
|---|---|
| 唯一 App 名称 | 一个没用过的英文名，例如 `research-assistant` |
| Workspace 绝对目录 | 第 2 份 Workspace 的真实目录，例如 `~/Documents/research-assistant/workspace` |
| 飞书 App ID | 新飞书应用的 App ID，通常以 `cli_` 开头 |
| 飞书 App Secret | 新飞书应用的 Secret；输入时屏幕不显示字符 |
| 模型和推理强度 | 不确定时直接按回车，使用脚本读到的默认值 |
| 是否确认 | 检查屏幕上不含 Secret 的摘要，正确再确认 |

拖拽 Finder 里的 Workspace 文件夹到终端窗口，可以自动填入完整路径。不要把整个用户主目录、`.ssh` 或 `.codex` 当成 Workspace。

如果脚本提示名称或 App ID 已存在，它会直接停止，不会覆盖旧机器人。请回到飞书开发者后台和 Workspace 目录重新核对，不要随意换一个名称反复尝试。

### 5.9.3 验收两个 Workspace 没有串线

看到 `App“名称”已经登记并生效。` 后，先检查 Bot 状态：

```bash
cd "$HOME/codex_workspace_bot"
./macos_bot_controller.sh status
```

然后分别给两个机器人发送：

```text
请读取当前 Workspace 的入口规则，只回复两项：
1. 当前工作目录；
2. 助手身份和入口规则中的一个关键方法。
不要修改任何文件。
```

用下表记录结果：

| 飞书机器人 | 预期 Workspace | 实际工作目录 | 身份/方法关键字 | 结果 |
|---|---|---|---|---|
| 机器人 A | Workspace A |  |  | 通过 / 未通过 |
| 机器人 B | Workspace B |  |  | 通过 / 未通过 |

只有两个机器人的工作目录、身份和方法都与预期 Workspace 一一对应，才算路由通过。

当前 macOS 原生版为每个 App 分别保存 Workspace 目录，但 `USER_DIR`、`AIPM_MOUNT_USER_DIR` 和 `CODEX_HOME` 仍是首次初始化生成的共享运行配置。所以这里只验收 Workspace 工作目录、身份和方法没有串线，不要宣称每个 App 已有独立可写用户目录。

这种一对一只是消息路由，不是不同企业或不同租户之间的安全隔离。这套本机方案只供同一名用户管理自己的测试助手。

如果脚本说“已登记，但尚未生效”，说明新记录已经保存，但 Bot 的当前状态未知，旧机器人也可能暂时离线。请依次执行：

```bash
./macos_bot_controller.sh status
./macos_bot_controller.sh logs
./macos_bot_controller.sh restart
```

不要重新运行初次安装脚本，也不要手工改 MySQL。

## 第 5 步检查

- [ ] `git --version` 有版本号。
- [ ] `brew --version` 有版本号。
- [ ] `brew services info mysql@8.4` 显示 MySQL 已启动。
- [ ] `./scripts/macos_native_setup.sh` 完成且没有打印秘密。
- [ ] `./macos_bot_controller.sh status` 显示 `healthz: ok`。
- [ ] `appctl list` 能看到 AI PM Workspace。
- [ ] 飞书 `/status` 和普通问题都有回复。
- [ ] 验收文件写入 `user`，没有写入 `workspace`。
- [ ] 如果添加了第 2 个 Workspace，两个飞书机器人的工作目录、身份和方法都与预期 Workspace 一一对应。

---

# 出错时按这个顺序查

## GitHub 下载失败

1. 先重试官方 GitHub。
2. 公司网络时联系 IT 放行 `github.com`。
3. 只在确实无法访问时使用第 5.3 节的临时代理。
4. 代理下载后必须执行 `shasum -a 256`。
5. 哈希不一致就删除目录，改用课程方同版本 ZIP。

## 安装依赖停在 `Auto-updating Homebrew`

这是 v2.2 及更早版本的已知问题。先按 `Control + C` 停止当前命令，然后更新到国内网络默认版：

```bash
cd "$HOME/codex_workspace_bot"
git pull --ff-only origin main
./scripts/macos_native_setup.sh
```

新版启动后会先显示“已启用国内网络默认配置”，不会再自动执行 `brew update`。

## MySQL 启动失败

执行：

```bash
brew services info mysql@8.4
```

再看 Homebrew 提示：

```bash
brew info mysql@8.4
```

如果以前装过其他 MySQL，系统级 MySQL 配置文件可能干扰 Homebrew MySQL。不要直接删除旧配置；先备份并确认旧数据库是否仍在使用。

## 初始化时提示 MySQL root 登录失败

新安装的 Homebrew MySQL 通常允许本机 root 初始连接。已经运行过 `mysql_secure_installation` 时，初始化器会提示输入 root 密码。

- 输入时不显示字符是正常的。
- 这个密码只写入临时 600 文件，脚本结束即删除。
- 不要把密码作为命令行参数执行。

## Mac 原生 Codex 能用，飞书 Bot 却不能用

先看 Bot 是否拿到了第 3 步的 Runtime HOME：

```bash
cd "$HOME/codex_workspace_bot"
grep -E '^(CODEX_HOME|USER_DIR|AIPM_MOUNT_WORKSPACE_DIR)=' .env | cut -d= -f1
```

这里只看变量名，不显示值。

再执行：

```bash
./macos_bot_controller.sh status
./macos_bot_controller.sh logs
```

如果日志提示模型 Key 缺失，重新运行：

```bash
./scripts/macos_native_setup.sh
```

初始化器会复用已有数据库密码和稳定 Key，不会每次全部换掉。

## 飞书里找不到机器人

检查：

1. 应用是否已经发布。
2. 可用范围是否包含你。
3. 飞书当前是否切到测试组织。
4. 群聊里是否已经添加机器人。

## 能发消息，但没有回复

执行：

```bash
cd "$HOME/codex_workspace_bot"
./macos_bot_controller.sh status
./macos_bot_controller.sh logs
```

飞书后台再检查：

- 是否选择长连接。
- 是否订阅 `im.message.receive_v1`。
- 四项基础权限是否开通，包括 `cardkit:card:write`。
- 修改权限或事件后是否重新发布版本。
- Mac 是否联网，公司网络是否允许 WebSocket。

## Mac 睡眠或关机后机器人掉线

这是本机 Bot 的正常边界。Mac 睡眠、关机或断网时，飞书长连接会断开。

Mac 唤醒后先执行：

```bash
cd "$HOME/codex_workspace_bot"
./macos_bot_controller.sh status
```

没有恢复时执行：

```bash
./macos_bot_controller.sh restart
```

## 更新 Bot 代码

先安全停止：

```bash
cd "$HOME/codex_workspace_bot"
./macos_bot_controller.sh stop
```

再更新、回验脚本并重建：

```bash
git pull --ff-only
shasum -a 256 scripts/macos_native_setup.sh macos_bot_controller.sh
./scripts/macos_native_setup.sh
./macos_bot_controller.sh restart
```

`.env`、`config.yaml`、MySQL 数据和 AI PM `user` 目录都不应被 `git pull` 覆盖。

---

# 最终验收单

- [ ] 我会打开 Mac 终端。
- [ ] Mac 原生 `codex --version` 有版本号。
- [ ] Codex 能通过百炼或 DeepSeek 回答测试问题。
- [ ] AI PM 运行包已解压，平台配置已有备份。
- [ ] 我能在 Mac 的 Workspace 中启动 AI PM 助手。
- [ ] 飞书测试组织和企业自建应用已创建。
- [ ] 机器人能力、三项权限和 `im.message.receive_v1` 已配置。
- [ ] 飞书应用已发布，可用范围包含我。
- [ ] Git、Homebrew、Go 和 Homebrew MySQL 已通过检查。
- [ ] Codex Workspace Bot 已在 Mac 本机由 launchd 启动。
- [ ] 飞书 `/status` 和普通问题都有回复。
- [ ] 验收产物落在 `user`，没有覆盖 `workspace`。
- [ ] 我没有分享 API Key、App Secret、MySQL 密码或 `.env`。

只要飞书里的真实消息没有收到回复，就还不能说全流程已经跑通。

---

# 参考资料

- [OpenAI Codex 官方仓库与安装方式](https://github.com/openai/codex)
- [阿里云百炼：在 Codex 中使用百炼](https://help.aliyun.com/zh/model-studio/codex)
- [阿里云百炼：Token Plan 个人版](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview)
- [阿里云百炼：获取 API Key](https://help.aliyun.com/zh/model-studio/get-api-key)
- [DeepSeek 官方：在 Codex 中使用 DeepSeek](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/)
- [npmmirror 使用说明](https://npmmirror.com/)
- [Homebrew 官方安装说明](https://docs.brew.sh/Installation)
- [Homebrew 官方：自动更新环境变量说明](https://docs.brew.sh/FAQ)
- [清华 TUNA：Homebrew Bottles 镜像使用帮助](https://mirrors.tuna.tsinghua.edu.cn/help/homebrew-bottles/)
- [Homebrew mysql@8.4 Formula](https://formulae.brew.sh/formula/mysql@8.4)
- [GitHub：git clone 指南](https://github.com/git-guides/git-clone)
- [goproxy.cn 项目与使用说明](https://github.com/goproxy/goproxy.cn)
- [飞书：创建企业](https://www.feishu.cn/hc/zh-CN/articles/360043741453-%E5%88%9B%E5%BB%BA%E4%BC%81%E4%B8%9A)
- [飞书：自动回复机器人应用配置说明](https://open.feishu.cn/document/develop-an-echo-bot/faq?lang=zh-CN)
- [飞书：使用长连接接收事件](https://open.feishu.cn/document/server-docs/event-subscription-guide/event-subscription-configure-/request-url-configuration-case?lang=zh-CN)
- [Codex Workspace Bot 公开仓库](https://github.com/kid0317/codex_workspace_bot)
