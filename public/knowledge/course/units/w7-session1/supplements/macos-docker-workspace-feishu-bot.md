# macOS 零基础教程：用 Docker 在飞书里运行自己的 AI PM 助手

版本：v3.0 统一 Docker 公开验证版  
日期：2026-08-17  
适合：从来没有打开过终端，也没有写过代码的同学  
本稿对应 Codex Workspace Bot 主干基线：`6db3432`

## 做完以后，你会得到什么

你会在自己的 Mac 上跑起一套 AI PM 助手。

平时不用打开代码工具。

你只要打开飞书，像给同事发消息一样给机器人发问题。

整条链路是这样的：

```text
飞书里的你
  ↓ 发消息
你创建的飞书机器人
  ↓ 长连接
Mac 上的 Codex Workspace Bot
  ↓
Docker 里的 Codex + 你的 Workspace
  ↓
阿里云百炼模型
  ↓
机器人把结果发回飞书
```

你只需要手动安装一个软件：Docker Desktop。

Codex、Bot 和 MySQL 都已经装在课程镜像里。

你不需要单独安装 Codex、Node.js、Go、MySQL、Redis、Ubuntu 或 Multipass。

第一次配置建议留出 60～90 分钟。

镜像第一次下载可能需要 10～30 分钟。

实际时间取决于你的网络。

## 先看清这份教程的验证边界

本教程使用的公开镜像已经完成以下验证：

- 能从公开阿里云镜像仓库匿名下载。
- 同时提供 Apple 芯片和 Intel 芯片可运行的镜像。
- 能导入 AI PM Workspace。
- 能通过百炼真实调用模型。
- 能连接飞书并发送消息。
- 能停止、再次启动、更新和保留数据。
- Codex 看不到飞书 App Secret、数据库密码和模型 API Key。

上述完整运行验证是在 Linux 主机上完成的。

macOS 安装脚本已经通过合同测试，但这份 v3 教程仍需要再做一次干净 Mac 真机课堂验收。

所以，你在自己的 Mac 上收到飞书真实回复之前，都不算全流程完成。

## 你需要提前准备的六样东西

开始前，先把下面六项准备好。

1. 一台能安装软件的 Mac。
2. 稳定的网络。
3. 一个阿里云账号和百炼 API Key。
4. 从 XiaoPaw 下载并解压好的 Workspace。
5. 一个飞书组织和一个企业自建机器人。
6. 这台 Mac 至少有 15 GB 空闲空间。

建议使用 8 GB 以上内存。

16 GB 会更从容。

Docker 官方至少要求 4 GB 内存，并支持当前及前两个 macOS 大版本。

## 先认识六个词

### Docker Desktop

它像一个“装应用的盒子”。

我们把 Codex、Bot 和数据库都放进盒子里。

这样，不同电脑使用的是同一套环境。

### 镜像

镜像就是已经打包好的安装材料。

这份教程会从公开的阿里云镜像仓库下载它。

你不需要镜像仓库账号，也不需要维护者密码。

### 容器

容器是镜像真正运行起来后的程序。

这套方案会运行四个容器：数据库、模型转发、Codex 和飞书 Bot。

### Space

Space 是这套应用在你电脑上的总文件夹。

它保存启动脚本、Workspace 运行副本、日志和本机配置。

本教程把它放在“文稿”里的 `codex-space` 文件夹。

### Workspace

Workspace 是 AI 助手的工作说明书和资料库。

它决定助手是谁、会什么、按什么方法工作。

### API Key 和 App Secret

它们都像密码。

API Key 让程序调用模型。

App Secret 让程序连接你的飞书机器人。

不要发到群里。

不要截图。

不要放进作业或 GitHub。

---

# 第 1 步：准备阿里云百炼 API Key

课堂首跑只推荐百炼按量计费 Responses 路线。

这条路线已经做过真实模型调用验证。

模型调用可能产生费用。

请先在百炼控制台查看价格和免费额度。

## 1.1 创建 API Key

1. 用浏览器打开[阿里云百炼密钥管理](https://bailian.console.aliyun.com/?tab=model#/api-key)。
2. 登录阿里云账号。
3. 找到“API Key”页面。
4. 点击“创建 API Key”。
5. 归属账号选择自己的阿里云账号。
6. 归属业务空间选择“默认业务空间”。
7. 点击“确定”。
8. 点击新 Key 旁边的复制按钮。
9. 暂时保存到密码管理器。

不要把 Key 写进本教程。

不要在终端里先执行 `export`。

安装器稍后会安全地询问你。

输入 Key 时，终端不会显示字符。

这是正常的。

## 1.2 记住本教程使用的三个值

安装器会显示下面三个默认值：

| 项目 | 本教程使用的值 |
|---|---|
| 模型服务 | 阿里百炼 Responses |
| Base URL | `https://dashscope.aliyuncs.com/compatible-mode/v1` |
| 模型 | `qwen3.7-max` |

看到方括号里的默认值时，直接按回车即可使用它。

## 本步检查

- [ ] 我已经复制了百炼 API Key。
- [ ] Key 只保存在自己的密码管理器中。
- [ ] 我知道模型调用可能产生费用。

---

# 第 2 步：准备从 XiaoPaw 导出的 Workspace

## 2.1 下载并解压

1. 浏览器登录 XiaoPaw。
2. 进入“我的使用”。
3. 找到“AI PM 助手”。
4. 点击“运行包 / 本地运行与迁移”。
5. 如果还没有运行包，先点击“生成运行包”。
6. 等状态变成“已就绪”。
7. 下载 ZIP。
8. 打开 Finder。
9. 进入“下载”。
10. 双击刚下载的 ZIP。

ZIP 会变成一个普通文件夹。

## 2.2 找到真正的 Workspace 文件夹

打开解压后的文件夹。

按下面规则判断：

- 如果里面有一个明确叫 `workspace` 的文件夹，就选择这个 `workspace` 文件夹。
- 如果打开后直接看到 `AGENTS.md`，以及 `agents`、`knowledge`、`skills` 等目录，就选择当前这个文件夹。
- 不要选择 ZIP 文件。
- 不要选择只装着 ZIP 的“下载”文件夹。

不同版本的运行包，文件名可能略有差别。

关键是：你选择的文件夹本身就是助手的工作目录。

## 2.3 移到固定位置

为了避免后面找不到路径，把真正的 Workspace 文件夹移动到“文稿”。

1. 在 Finder 左侧点击“文稿”。
2. 把真正的 Workspace 文件夹拖进去。
3. 把它改名为 `aipm-assistant`。

现在它应该位于：

```text
你的个人文件夹/文稿/aipm-assistant
```

## 2.4 让终端告诉你完整路径

1. 同时按 `Command + 空格`。
2. 输入“终端”。
3. 按回车。

你会看到一个可以输入文字的窗口。

这就是终端。

复制下面这一整行，粘贴到终端，再按回车：

```bash
printf '%s\n' "$HOME/Documents/aipm-assistant"
```

终端会显示类似：

```text
~/Documents/aipm-assistant
```

把你自己的这一行复制到普通记事本。

稍后安装器会问“Workspace 文件夹完整路径”。

到时粘贴这一行。

不要粘贴示例里的 `liming`。

## 本步检查

- [ ] ZIP 已经解压。
- [ ] 我找到了真正的 Workspace 文件夹。
- [ ] 它已经改名为 `aipm-assistant` 并放进“文稿”。
- [ ] 我已经保存了终端显示的完整路径。

---

# 第 3 步：创建飞书机器人

“创建组织”不是注册工商公司。

它只是创建一个属于你自己的飞书空间。

可以只给自己测试。

## 3.1 没有自己的飞书组织时

1. 从[飞书官网](https://www.feishu.cn/)下载并安装飞书。
2. 用手机号注册或登录。
3. 按客户端提示创建一个团队或组织。
4. 名称可以填“你的名字 + AI 测试”。
5. 确保自己是这个组织的管理员。

如果你已经能在现有组织里创建企业自建应用，可以直接使用现有组织。

## 3.2 创建企业自建应用

1. 用浏览器打开[飞书开放平台开发者后台](https://open.feishu.cn/app)。
2. 查看右上角当前组织。
3. 确认它是你准备测试的组织。
4. 点击“创建企业自建应用”。
5. 名称填写 `AI PM 助手`。
6. 描述填写 `通过本机 Codex Workspace Bot 使用 AI PM 助手`。
7. 上传任意合适的图标。
8. 点击“创建”。

## 3.3 添加机器人能力

1. 进入刚创建的应用。
2. 点击“应用能力”。
3. 点击“添加应用能力”。
4. 找到“机器人”。
5. 点击“添加”。

## 3.4 开通基础权限

进入“开发配置 > 权限管理”。

点击“开通权限”。

逐个搜索并开通下面四项应用身份权限：

1. `读取用户发给机器人的单聊消息`  
   权限标识：`im:message.p2p_msg:readonly`
2. `接收群聊中@机器人消息事件`  
   权限标识：`im:message.group_at_msg:readonly`
3. `以应用的身份发消息`  
   权限标识：`im:message:send_as_bot`
4. `创建与更新卡片`  
   权限标识：`cardkit:card:write`

前三项是飞书官方自动回复机器人的基础权限。

第四项用于 Codex Workspace Bot 的流式卡片。

第一次只做文字对话时，不要一次开通所有云盘、文档和通讯录权限。

后面真的要让助手创建飞书文档时，再按实际工具需要补权限并重新发布版本。

## 3.5 配置长连接和消息事件

1. 进入“事件与回调”或“事件订阅”。
2. 订阅方式选择“使用长连接接收事件”。
3. 点击“添加事件”。
4. 搜索“接收消息”。
5. 添加“接收消息 v2.0”。
6. 确认事件标识是 `im.message.receive_v1`。

长连接不需要公网 IP。

也不需要购买域名。

但是 Mac 必须联网。

公司网络还需要允许 WebSocket 连接。

## 3.6 保存 App ID 和 App Secret

1. 进入“基础信息 > 凭证与基础信息”。
2. 找到“应用凭证”。
3. 复制 App ID。
4. App ID 通常以 `cli_` 开头。
5. 查看并复制 App Secret。
6. 把两项保存进自己的密码管理器。

不要把 App Secret 发到飞书聊天里。

安装器稍后会在终端里询问它。

输入 App Secret 时，终端不会显示字符。

## 3.7 创建版本并发布

1. 进入“应用发布 > 版本管理与发布”。
2. 点击“创建版本”。
3. 版本号填写 `1.0.0`。
4. 更新说明填写 `首次接入本机 Codex Workspace Bot`。
5. 可用范围至少包含你自己。
6. 保存并提交发布。
7. 如果需要管理员审核，就用管理员账号完成审核。

以后只要改了权限、机器人能力或事件，就要创建并发布一个新版本。

只在后台点“保存”，不会让新配置自动生效。

## 本步检查

- [ ] 应用已经添加机器人能力。
- [ ] 四项基础权限已经开通。
- [ ] 已选择长连接。
- [ ] 已订阅 `im.message.receive_v1`。
- [ ] 应用已发布。
- [ ] 可用范围包含我。
- [ ] 我已经安全保存 App ID 和 App Secret。

---

# 第 4 步：安装 Docker Desktop

## 4.1 先看自己的 Mac 是哪种芯片

1. 点击屏幕左上角苹果图标。
2. 点击“关于本机”。
3. 找到“芯片”或“处理器”。

如果看到 `Apple M1`、`M2`、`M3`、`M4` 或后续 M 系列，选择 Apple 芯片版。

如果看到 `Intel`，选择 Intel 版。

## 4.2 下载并安装

1. 打开[Docker Desktop for Mac 官方安装页](https://docs.docker.com/desktop/setup/install/mac-install/)。
2. 点击与你芯片对应的下载按钮。
3. 等 `Docker.dmg` 下载完成。
4. 双击 `Docker.dmg`。
5. 把 Docker 图标拖进“Applications / 应用程序”。
6. 打开 Finder 的“应用程序”。
7. 双击 Docker。
8. 接受 Docker 的使用协议。
9. 选择“Use recommended settings / 使用推荐设置”。
10. 如果系统要求输入 Mac 登录密码，就输入自己的登录密码。

个人学习和教学使用通常可以免费使用 Docker Desktop。

大企业商业使用要遵守 Docker 当前订阅条款。

## 4.3 等 Docker 真正启动

第一次启动可能需要几分钟。

等到菜单栏的 Docker 图标稳定，并且 Docker Desktop 显示 Engine running。

Docker Desktop 可能提示登录账号。

本教程拉取的是公开镜像，通常可以跳过登录。

## 4.4 在终端检查

重新打开“终端”。

依次执行：

```bash
docker version
```

```bash
docker compose version
```

第一条应该同时显示 Client 和 Server 信息。

第二条应该显示 Docker Compose 的版本号。

如果只看到 Client，看不到 Server，说明 Docker Desktop 还没完全启动。

再等一分钟，然后重试。

## 本步检查

- [ ] Docker Desktop 已经打开。
- [ ] Docker Engine 显示正在运行。
- [ ] `docker version` 同时有 Client 和 Server。
- [ ] `docker compose version` 有版本号。

---

# 第 5 步：下载 Codex Workspace Bot 安装包

当前公开验证版还没有单独的 GitHub Release。

本教程从主干下载 ZIP。

## 5.1 下载 ZIP

1. 用浏览器打开[Codex Workspace Bot 公开仓库](https://github.com/kid0317/codex_workspace_bot)。
2. 点击绿色的 `Code` 按钮。
3. 点击 `Download ZIP`。
4. 等下载完成。
5. 打开 Finder 的“下载”。
6. 双击 `codex_workspace_bot-main.zip`。

你会得到一个叫 `codex_workspace_bot-main` 的文件夹。

打开它。

再打开里面的 `docker-deploy` 文件夹。

确认你能看到：

```text
install.sh
install.ps1
release
templates
```

这说明安装包完整。

## 5.2 国内网络说明

Bot 镜像来自阿里云杭州公开仓库。

不需要登录。

数据库镜像 `mysql:8.4` 来自 Docker Hub。

公司网络如果拦截 Docker Hub，安装器可能停在下载阶段。

这时请让公司 IT 配置可信的 Docker 镜像加速，或使用课程方提供的离线包。

不要从陌生网盘下载别人改过的镜像。

## 本步检查

- [ ] ZIP 已下载并解压。
- [ ] 我找到了 `docker-deploy` 文件夹。
- [ ] 文件夹中能看到 `install.sh`、`release` 和 `templates`。

---

# 第 6 步：运行交互安装器

这一段看起来命令多。

你只需要复制两行，然后回答问题。

## 6.1 从“文稿”目录启动安装器

打开“终端”。

执行：

```bash
cd ~/Documents
```

现在先输入下面三个字符，但不要按回车：

```text
bash 
```

注意 `bash` 后面有一个空格。

然后这样做：

1. 回到 Finder。
2. 找到刚才的 `docker-deploy` 文件夹。
3. 找到 `install.sh`。
4. 把 `install.sh` 拖进终端窗口。
5. 终端会自动填入完整路径。
6. 按回车。

这样做的好处是，你不用手写下载目录。

## 6.2 回答“Space 安装到哪里”

在运行安装器之前，可以先在终端查看推荐的本机路径：

```bash
printf '%s\n' "$HOME/codex-space"
```

复制屏幕上显示的完整路径，例如 `~/codex-space`。

终端会问：

```text
把 Space 安装到哪里？[~/codex-space]
```

不要直接按回车。粘贴刚才复制的 `~/codex-space`，再按回车。

这样 Space 不会进入可能由 iCloud Drive 管理的“文稿”目录。Space 中含 `.secrets`、数据库配置和备份，不应放进 iCloud、OneDrive 或企业网盘同步目录。

不要在这里输入 `~/codex-space`。

交互输入不会自动展开 `~`。

## 6.3 选择模型服务

终端会显示：

```text
1. 阿里百炼 Responses
2. DeepSeek Responses
请输入 1 或 2:
```

输入：

```text
1
```

按回车。

当前课堂首跑不要选择 `2`。

原因是 DeepSeek 官方已经切换到 V4 模型目录，而当前 v0.1 发行仍保留旧默认值。

DeepSeek 入口已经预留，但要等发行版补齐模型目录并完成真实 E2E 后再作为小白路线使用。

## 6.4 确认 Base URL 和模型

看到：

```text
Base URL [https://dashscope.aliyuncs.com/compatible-mode/v1]:
```

直接按回车。

看到：

```text
模型名称 [qwen3.7-max]:
```

直接按回车。

如果你用的是百炼其他套餐，不要猜 Base URL。

按量计费、Token Plan 和 Coding Plan 的 Key、Base URL 可能不通用。

请以对应套餐官方文档为准。

## 6.5 输入 API Key

看到：

```text
API Key（输入时不会显示）:
```

粘贴第 1 步保存的百炼 API Key。

按回车。

屏幕上不会出现星号，也不会出现圆点。

这是正常的。

不要重复粘贴。

## 6.6 选择本机端口

看到：

```text
Bot 本机端口 [8080]:
```

直接按回车。

如果安装器提示端口已占用，再重新安装并输入 `18080`。

端口只绑定在 `127.0.0.1`。

同一网络里的其他电脑不能直接访问它。

## 6.7 等镜像下载

安装器接下来会下载镜像。

你会看到很多进度信息。

只要没有出现红色错误，就继续等待。

这个公开仓库不需要用户名或密码。

如果高峰期下载慢，先等几分钟。

失败后可以重新运行安装器，但要先删除安装失败留下的空 `codex-space` 文件夹。

如果里面已经有重要文件，不要删除。

## 6.8 添加第一个 Workspace

看到：

```text
现在添加第一个 Workspace 吗？[Y/n]
```

直接按回车。

接下来逐项填写：

### Workspace 名称

看到：

```text
Workspace 名称（英文、数字、短横线）:
```

输入：

```text
aipm-assistant
```

只用小写英文、数字和短横线。

不要用中文、空格或下划线。

### Workspace 完整路径

看到：

```text
Workspace 文件夹完整路径:
```

粘贴第 2 步保存的完整路径。

它应该类似：

```text
~/Documents/aipm-assistant
```

使用你自己的路径。

不要复制示例。

### 飞书 App ID

看到：

```text
飞书 App ID:
```

粘贴第 3 步保存的 App ID。

它通常以 `cli_` 开头。

### 飞书 App Secret

看到：

```text
飞书 App Secret（输入时不会显示）:
```

粘贴 App Secret。

按回车。

屏幕不显示内容是正常的。

### 模型

看到：

```text
模型 [qwen3.7-max]:
```

直接按回车。

安装器会复制一份 Workspace 到：

```text
~/codex-space/apps/aipm-assistant/workspace
```

以上以推荐路径为例；如果安装时填了别的 Space 目录，以你实际填写的路径为准。以后 Bot 使用的是这份运行副本。

你原来放在“文稿”的 `aipm-assistant` 不会被直接修改。

## 6.9 启动服务

看到：

```text
现在启动服务吗？[Y/n]
```

直接按回车。

第一次启动可能要等 1～3 分钟。

成功时会看到：

```text
启动成功。
状态：ready
```

`ready` 只表示 Bot 的 `/readyz` 状态端点可访问，不能证明飞书 receiver 已连通、模型可调用或 Workspace 已生效。继续做下面的飞书普通问题验收，才能判断整条链路。

## 本步检查

- [ ] 终端显示“Space 已安装”。
- [ ] Workspace 已加入。
- [ ] 启动结果是“状态：ready”。
- [ ] 没有在任何聊天或截图中暴露 Key 和 Secret。

---

# 第 7 步：在飞书完成真实验收

状态显示 `ready` 只说明本机服务就绪。

真正的验收必须从飞书发一条真实消息。

## 7.1 找到机器人

1. 打开飞书客户端。
2. 搜索 `AI PM 助手`。
3. 打开机器人单聊。

如果搜不到：

1. 回到飞书开放平台。
2. 查看应用是否已经发布。
3. 查看应用可用范围是否包含你。

## 7.2 先测静态命令

发送：

```text
/help
```

机器人应该返回可用命令。

这一步主要验证飞书消息能进 Bot，也能回到飞书。

## 7.3 再测 Workspace 和模型

发送：

```text
请先阅读当前 Workspace 的入口规则。告诉我你是谁、你能帮我做什么。先不要修改任何文件。
```

正常情况会经历三步：

1. 飞书出现一张处理中的卡片。
2. 卡片里逐步出现进展。
3. 最后出现完整回答。

只有这条普通问题收到回答，才说明以下链路同时跑通：

- 飞书长连接。
- Bot。
- 数据库。
- Codex。
- Workspace。
- 百炼模型。

## 7.4 再做一条方法验收

发送：

```text
我准备设计一个新用户首次体验 AI 助手的流程。请先问我 3 个最关键的问题，不要直接给方案。
```

如果回答体现 AI PM 助手的方法，而不是泛泛聊天，说明 Workspace 已生效。

## 本步检查

- [ ] 飞书能找到机器人。
- [ ] `/help` 有回复。
- [ ] 普通问题有模型回答。
- [ ] 回答体现 AI PM Workspace 的身份和方法。

---

# 第 8 步：以后每天怎么用

所有日常命令都在 `codex-space` 里运行。

## 8.1 打开 Space

打开“终端”。

执行：

```bash
cd ~/codex-space
```

以后下面的命令都从这里执行。

## 8.2 启动

```bash
./start.sh
```

看到 `状态：ready` 后，打开飞书使用。

## 8.3 查看状态

```bash
./status.sh
```

你可能看到三种结果：

- `ready`：可以使用。
- `degraded`：容器在运行，但 Bot 还没就绪。
- `stopped`：服务没有运行。

## 8.4 停止

```bash
./stop.sh
```

停止不会删除 Workspace、配置或数据库。

电脑关机前可以先停止。

## 8.5 重新启动

当前版本没有单独的重启脚本。

依次执行：

```bash
./stop.sh
```

```bash
./start.sh
```

## 8.6 查看日志

先看 Bot：

```bash
./logs.sh bot
```

如果提示模型错误，再看模型转发：

```bash
./logs.sh provider-proxy
```

如果提示 Codex 错误，再看：

```bash
./logs.sh codex
```

如果提示数据库错误，再看：

```bash
./logs.sh mysql
```

日志默认只显示最近 200 行。

把日志发给别人排错前，先检查其中有没有个人信息。

## 8.7 Mac 睡眠时会怎样

Mac 睡眠、关机或断网后，飞书长连接会断开。

这是本机运行的正常边界。

唤醒电脑后，Docker Desktop 和容器通常会自动恢复。

如果机器人没有回复，执行：

```bash
./status.sh
```

如果不是 `ready`，执行停止再启动。

---

# 第 9 步：添加第二个 Workspace

一个 Space 可以放多个 Workspace。

每个 Workspace 对应一个独立的飞书应用。

先为第二个 Workspace 准备另一套飞书 App ID 和 App Secret。

然后进入 Space：

```bash
cd ~/codex-space
```

运行：

```bash
./manage.sh
```

按提示输入：

1. 新的 Workspace 名称。
2. 新 Workspace 的完整路径。
3. 对应飞书 App ID。
4. 对应飞书 App Secret。
5. 模型名称。

看到 `Workspace 已加入。` 后，重新启动：没看到这句话时，停在当前步骤排错。

```bash
./stop.sh
```

```bash
./start.sh
```

再运行：

```bash
./status.sh
```

然后分别给旧、新机器人发送：

```text
请读取当前 Workspace 的入口规则，只回复两项：
1. 当前工作目录；
2. 助手身份和入口规则中的一个关键方法。
不要修改任何文件。
```

两个机器人的工作目录、身份和方法都与预期 Workspace 一一对应，才算通过。不要让两个 Workspace 共用同一个飞书 App ID。这只是消息路由，不是企业租户安全隔离。

---

# 第 10 步：更新、卸载和备份

## 10.1 先检查有没有新版本

当前 v0.1 的 Mac 更新脚本需要 `jq`。

正常使用不需要它。

只有更新时才需要。

先检查：

```bash
command -v jq
```

如果没有任何输出，请在教师或技术同事帮助下按 [jq 官方下载说明](https://jqlang.org/download/)安装。

安装好后，进入 Space：

```bash
cd ~/codex-space
```

只检查，不更新：

```bash
./update.sh --check --manifest https://raw.githubusercontent.com/kid0317/codex_workspace_bot/main/docker-deploy/release/release-manifest.json
```

它会校验发行清单的 SHA-256。

## 10.2 执行更新

```bash
./update.sh --manifest https://raw.githubusercontent.com/kid0317/codex_workspace_bot/main/docker-deploy/release/release-manifest.json
```

更新前，脚本会自动备份配置和数据库。

备份放在：

```text
codex-space/system/backups
```

如果新版本没有就绪，脚本会恢复旧镜像和配置。

## 10.3 普通卸载运行服务

```bash
./uninstall.sh
```

这会移除容器和网络。

它会保留：

- Space 文件。
- Workspace。
- Secret。
- 数据库 volume。

以后仍可运行 `./start.sh` 再次启动。

## 10.4 永久清理是危险操作

下面的命令会删除受管运行环境和数据库 volume：

```bash
./uninstall.sh --purge
```

脚本会先备份数据库，再要求你输入完整 Space ID。

不要把它当作普通停止命令。

不要在没有检查备份时执行。

`apps/` 和默认备份会保留，但启动脚本与 Secret 会被删除。

---

# 出错时，按症状查

## 提示“没有找到 Docker”

先确认 Docker Desktop 已安装。

再确认 Docker Desktop 已打开。

关闭终端，重新打开后再执行安装器。

## 提示“Docker 没有启动”

打开 Docker Desktop。

等到 Engine running。

再执行：

```bash
docker version
```

必须同时有 Client 和 Server。

## 提示“目标文件夹不是空的”

安装器不会覆盖已有文件。

如果这是一次失败安装留下的空壳，而且里面没有重要内容，把它移到废纸篓，再重新安装。

如果里面有重要内容，换一个新的空目录。

## 镜像下载失败

先重试一次。

阿里云个人版公开仓库使用共享带宽，高峰期可能变慢。

如果 `mysql:8.4` 下载失败，公司网络可能拦截 Docker Hub。

联系 IT 或课程方。

不要索要维护者镜像密码。

公开镜像不需要密码。

## 添加 Workspace 时提示“找不到这个文件夹”

你输入的必须是完整路径。

不要输入 `~/Documents/aipm-assistant`。

重新运行第 2.4 节的 `printf` 命令，复制它显示的 `~/<你的目录>` 路径。

## `status.sh` 显示 degraded

先等 30 秒，再执行一次：

```bash
./status.sh
```

仍然不行，查看：

```bash
./logs.sh bot
```

```bash
./logs.sh codex
```

```bash
./logs.sh provider-proxy
```

## 飞书搜不到机器人

检查三件事：

1. 应用是否已经发布。
2. 可用范围是否包含你。
3. 当前飞书客户端是否登录了正确组织。

## `/help` 没有回复

检查：

1. `./status.sh` 是否是 `ready`。
2. 飞书是否选择长连接。
3. 是否订阅 `im.message.receive_v1`。
4. 三项消息权限是否开通。
5. 修改配置后是否重新发布版本。

然后查看：

```bash
./logs.sh bot
```

飞书开发者后台的“日志检索 > 事件日志”也能看到事件有没有送达。

## `/help` 有回复，普通问题没回复

这通常说明飞书链路是通的，问题在 Codex 或模型。

先看：

```bash
./logs.sh codex
```

再看：

```bash
./logs.sh provider-proxy
```

如果看到 `401`，通常是 API Key 错误或 Key 与 Base URL 不匹配。

如果看到模型不存在，检查模型名是否是 `qwen3.7-max`，以及该 Key 是否有权调用它。

## 提示端口 8080 被占用

如果安装尚未完成，换一个全新的空 Space 重新安装。

端口处输入：

```text
18080
```

不要手工改 `.env`，除非你知道自己在做什么。

## 机器人之前能用，Mac 唤醒后不能用

进入 Space，依次执行：

```bash
./stop.sh
```

```bash
./start.sh
```

---

# 最终验收单

- [ ] 我会用 `Command + 空格` 打开终端。
- [ ] 我已经安全保存百炼 API Key。
- [ ] 真正的 Workspace 文件夹已放到“文稿”。
- [ ] 飞书机器人已添加能力、权限、长连接和消息事件。
- [ ] 飞书应用已发布，可用范围包含我。
- [ ] Docker Desktop 正在运行。
- [ ] `docker version` 同时显示 Client 和 Server。
- [ ] `docker compose version` 有版本号。
- [ ] `codex-space` 已安装到“文稿”。
- [ ] `./status.sh` 显示 `ready`。
- [ ] 飞书 `/help` 有回复。
- [ ] 飞书普通问题有模型回答。
- [ ] 回答体现 AI PM Workspace 的身份和方法。
- [ ] 我会启动、停止、查看状态和日志。
- [ ] 我知道普通卸载不会删除数据。
- [ ] 我知道 `--purge` 是危险的永久清理。
- [ ] 我没有分享 API Key、App Secret 或 `.secrets` 文件夹。

只要飞书普通问题没有收到回答，就还不能说全流程已经跑通。

---

# 参考资料

- [Docker：在 Mac 安装 Docker Desktop](https://docs.docker.com/desktop/setup/install/mac-install/)
- [Docker Desktop 使用条款说明](https://docs.docker.com/subscription/desktop-license/)
- [阿里云百炼：获取与配置 API Key](https://help.aliyun.com/zh/model-studio/get-api-key)
- [阿里云百炼：在 Codex 中使用百炼](https://help.aliyun.com/zh/model-studio/codex)
- [阿里云百炼：模型价格](https://help.aliyun.com/zh/model-studio/model-pricing)
- [DeepSeek：在 Codex 中使用 DeepSeek](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/)
- [飞书：自动回复机器人开发教程](https://open.feishu.cn/document/develop-an-echo-bot/introduction)
- [飞书：使用长连接接收事件](https://open.feishu.cn/document/server-docs/event-subscription-guide/event-subscription-configure-/request-url-configuration-case?lang=zh-CN)
- [Codex Workspace Bot 公开仓库](https://github.com/kid0317/codex_workspace_bot)
