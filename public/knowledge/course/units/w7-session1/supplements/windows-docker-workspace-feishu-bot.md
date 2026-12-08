# Windows 零基础教程：用 Docker 在飞书里运行自己的 AI PM 助手

版本：v3.0 统一 Docker 公开验证版  
日期：2026-08-17  
适合：从来没有打开过 PowerShell，也没有写过代码的同学  
本稿对应 Codex Workspace Bot 主干基线：`6db3432`

## 做完以后，你会得到什么

你会在自己的 Windows 电脑上跑起一套 AI PM 助手。

平时不用打开代码工具。

你只要打开飞书，像给同事发消息一样给机器人发问题。

整条链路是这样的：

```text
飞书里的你
  ↓ 发消息
你创建的飞书机器人
  ↓ 长连接
Windows 上的 Codex Workspace Bot
  ↓
Docker 里的 Codex + 你的 Workspace
  ↓
阿里云百炼模型
  ↓
机器人把结果发回飞书
```

你只需要手动安装一个软件：Docker Desktop。

Codex、Bot 和 MySQL 都已经装在课程镜像里。

你不需要单独安装 Codex、Node.js、Go、MySQL、Redis 或 Ubuntu。

Windows 上的命令全部在 PowerShell 运行。

你不需要打开 Linux 命令行。

第一次配置建议留出 60～90 分钟。

镜像第一次下载可能需要 10～30 分钟。

实际时间取决于你的网络。

## 先看清这份教程的验证边界

本教程使用的公开镜像已经完成以下验证：

- 能从公开阿里云镜像仓库匿名下载。
- 同时提供常见 Intel/AMD 与 ARM64 可运行的镜像。
- 能导入 AI PM Workspace。
- 能通过百炼真实调用模型。
- 能连接飞书并发送消息。
- 能停止、再次启动、更新和保留数据。
- Codex 看不到飞书 App Secret、数据库密码和模型 API Key。

上述完整运行验证是在 Linux 主机上完成的。

Windows PowerShell 安装脚本已经通过合同测试，但这份 v3 教程仍需要再做一次干净 Windows 11 真机课堂验收。

所以，你在自己的 Windows 电脑上收到飞书真实回复之前，都不算全流程完成。

## 你需要提前准备的六样东西

开始前，先把下面六项准备好。

1. 一台能安装软件的 Windows 电脑。
2. 稳定的网络。
3. 一个阿里云账号和百炼 API Key。
4. 从 XiaoPaw 下载并解压好的 Workspace。
5. 一个飞书组织和一个企业自建机器人。
6. 电脑至少有 20 GB 空闲空间。

建议使用 Windows 11 23H2 或更高版本。

建议至少 8 GB 内存，最好 16 GB。

这份课堂教程以常见的 Intel 或 AMD 64 位电脑为主。

Windows ARM 版 Docker Desktop 当前仍属于不同发行通道，课堂首跑前请先让教师确认。

## 先认识七个词

### PowerShell

PowerShell 是 Windows 自带的文字命令窗口。

你不用背命令。

只要复制本教程里的命令，再按回车。

### Docker Desktop

它像一个“装应用的盒子”。

我们把 Codex、Bot 和数据库都放进盒子里。

### WSL 2

WSL 2 是 Windows 给 Docker 提供的底层运行能力。

Docker Desktop 会使用它运行 Linux 容器。

本教程不安装 Ubuntu，也不进入 Ubuntu。

你始终在 Windows PowerShell 中操作。

### 镜像和容器

镜像是已经打包好的安装材料。

容器是镜像真正运行起来后的程序。

这套方案会运行数据库、模型转发、Codex 和飞书 Bot 四个容器。

### Space

Space 是这套应用在你电脑上的总文件夹。

它保存启动脚本、Workspace 运行副本、日志和本机配置。

本教程把它放在“文档”里的 `codex-space` 文件夹。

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

也不要设置成 Windows 全局环境变量。

安装器稍后会安全地询问你。

输入 Key 时，PowerShell 不会显示字符。

这是正常的。

## 1.2 记住本教程使用的三个值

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
8. 打开“文件资源管理器”。
9. 进入“下载”。
10. 右键点击刚下载的 ZIP。
11. 点击“全部解压缩”。
12. 点击“提取”。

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

1. 在文件资源管理器左侧点击“文档”。
2. 把真正的 Workspace 文件夹移动进去。
3. 把它改名为 `aipm-assistant`。

如果你的“文档”由 OneDrive 管理，也没有关系。

后面的命令会让 Windows 自动找到它的真实位置。

## 2.4 第一次打开 PowerShell

1. 点击 Windows 开始按钮。
2. 输入 `PowerShell`。
3. 点击“Windows PowerShell”或“PowerShell”。

这一步不需要选择“以管理员身份运行”。

你会看到一个蓝色、黑色或深色窗口。

这就是 PowerShell。

## 2.5 让 PowerShell 告诉你 Workspace 完整路径

复制下面这一整行，粘贴到 PowerShell，再按回车：

```powershell
Write-Host (Join-Path ([Environment]::GetFolderPath("MyDocuments")) "aipm-assistant")
```

它会显示类似：

```text
$HOME\Documents\aipm-assistant
```

如果“文档”由 OneDrive 管理，也可能显示：

```text
$HOME\OneDrive\Documents\aipm-assistant
```

复制你电脑实际显示的那一行。

保存到普通记事本。

稍后安装器会问“Workspace 文件夹完整路径”。

不要复制上面的示例路径。

## 本步检查

- [ ] ZIP 已经解压。
- [ ] 我找到了真正的 Workspace 文件夹。
- [ ] 它已经改名为 `aipm-assistant` 并放进“文档”。
- [ ] 我会打开 PowerShell。
- [ ] 我已经保存 PowerShell 显示的完整路径。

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

但是 Windows 电脑必须联网。

公司网络还需要允许 WebSocket 连接。

## 3.6 保存 App ID 和 App Secret

1. 进入“基础信息 > 凭证与基础信息”。
2. 找到“应用凭证”。
3. 复制 App ID。
4. App ID 通常以 `cli_` 开头。
5. 查看并复制 App Secret。
6. 把两项保存进自己的密码管理器。

不要把 App Secret 发到飞书聊天里。

安装器稍后会在 PowerShell 中询问它。

输入 App Secret 时，PowerShell 不会显示字符。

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

Windows 版 Docker Desktop 会使用 WSL 2。

它只把 WSL 2 当作底层运行能力。

本教程不安装 Ubuntu。

Docker 官方也说明，Docker Desktop 不要求你另外安装某个 Linux 发行版。

## 4.1 检查 Windows 版本

1. 同时按 `Windows 键 + R`。
2. 输入：

```text
winver
```

3. 按回车。

推荐使用 Windows 11 23H2 或更高。

如果电脑版本太旧，先完成 Windows 更新。

公司电脑无法更新时，请联系 IT。

## 4.2 下载 Docker Desktop

1. 打开[Docker Desktop for Windows 官方安装页](https://docs.docker.com/desktop/setup/install/windows-install/)。
2. 常见 Intel 或 AMD 电脑选择 Windows x86_64 下载。
3. 等 `Docker Desktop Installer.exe` 下载完成。
4. 双击安装程序。
5. 普通个人电脑选择默认的“当前用户安装”。
6. 保持 WSL 2 后端选项开启。
7. 按安装向导完成安装。
8. 如果系统要求重启，就先重启电脑。

个人学习和教学使用通常可以免费使用 Docker Desktop。

大企业商业使用要遵守 Docker 当前订阅条款。

## 4.3 如果安装器提示 WSL 版本太旧

先关闭 Docker Desktop 安装器。

然后：

1. 点击 Windows 开始按钮。
2. 输入 `PowerShell`。
3. 右键点击 PowerShell。
4. 点击“以管理员身份运行”。
5. 在权限提示中点击“是”。

执行：

```powershell
wsl --update
```

再检查：

```powershell
wsl --version
```

Docker 官方当前最低要求是 WSL 2.1.5。

建议使用最新版本。

完成后重启电脑，再安装 Docker Desktop。

## 4.4 如果电脑完全没有 WSL

在“管理员 PowerShell”执行：

```powershell
wsl --install --no-distribution
```

`--no-distribution` 的意思是只安装 WSL 系统能力，不安装 Ubuntu。

执行完成后重启电脑。

然后重新安装 Docker Desktop。

## 4.5 启动 Docker Desktop

1. 点击 Windows 开始按钮。
2. 搜索 `Docker Desktop`。
3. 点击打开。
4. 接受 Docker 使用协议。
5. 等 Docker Desktop 显示 Engine running。

Docker Desktop 可能提示登录账号。

本教程拉取的是公开镜像，通常可以跳过登录。

## 4.6 用普通 PowerShell 检查

关闭管理员 PowerShell。

从开始菜单重新打开一个普通 PowerShell。

执行：

```powershell
docker version
```

再执行：

```powershell
docker compose version
```

第一条应该同时显示 Client 和 Server 信息。

第二条应该显示 Docker Compose 的版本号。

如果只看到 Client，看不到 Server，说明 Docker Desktop 还没完全启动。

再等一分钟，然后重试。

## 本步检查

- [ ] Windows 版本满足要求。
- [ ] Docker Desktop 已经打开。
- [ ] Docker Engine 显示正在运行。
- [ ] `docker version` 同时有 Client 和 Server。
- [ ] `docker compose version` 有版本号。
- [ ] 我没有安装或进入 Ubuntu。

---

# 第 5 步：下载 Codex Workspace Bot 安装包

当前公开验证版还没有单独的 GitHub Release。

本教程从主干下载 ZIP。

## 5.1 下载并解压

1. 用浏览器打开[Codex Workspace Bot 公开仓库](https://github.com/kid0317/codex_workspace_bot)。
2. 点击绿色的 `Code` 按钮。
3. 点击 `Download ZIP`。
4. 等下载完成。
5. 打开文件资源管理器的“下载”。
6. 右键点击 `codex_workspace_bot-main.zip`。
7. 点击“全部解压缩”。
8. 点击“提取”。

Windows 有时会在外面再套一层同名文件夹。

不断打开同名文件夹，直到你看到仓库里的文件。

再打开 `docker-deploy`。

确认你能看到：

```text
install.ps1
install.sh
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
- [ ] 文件夹中能看到 `install.ps1`、`release` 和 `templates`。

---

# 第 6 步：运行交互安装器

## 6.1 在正确文件夹打开 PowerShell

1. 用文件资源管理器打开 `docker-deploy` 文件夹。
2. 点击窗口顶部的地址栏。
3. 输入：

```text
powershell
```

4. 按回车。

Windows 会打开一个 PowerShell 窗口。

它已经位于 `docker-deploy` 文件夹。

## 6.2 只给当前窗口临时放行脚本

执行：

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

如果它询问是否更改执行策略，输入：

```text
Y
```

按回车。

这个设置只影响当前 PowerShell 窗口。

关闭窗口后会自动失效。

它不会永久降低整台电脑的脚本策略。

## 6.3 先准备一个不同步到 OneDrive 的 Space 路径

依次执行下面三行。

第一行先记住安装器位置：

```powershell
$installScript = Join-Path $PWD "install.ps1"
```

第二行先显示推荐的本机 Space 路径：

```powershell
$spacePath = Join-Path $HOME "codex-space"
$spacePath
```

记住屏幕上显示的路径，例如 `$HOME\codex-space`。它不在“文档”里，可避免 Space 中的 `.secrets`、数据库配置和备份被 OneDrive 或企业网盘自动同步。

第三行启动安装器：

```powershell
& $installScript
```

## 6.4 回答“Space 安装到哪里”

PowerShell 会问：

```text
把 Space 安装到哪里？[$HOME\codex-space]
```

不要直接按回车。输入刚才显示的本机路径，例如：

```text
$HOME\codex-space
```

把 `LiMing` 换成你电脑上实际显示的用户名。

## 6.5 选择模型服务

PowerShell 会显示：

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

## 6.6 确认 Base URL 和模型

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

## 6.7 输入 API Key

看到：

```text
API Key（输入时不会显示）:
```

粘贴第 1 步保存的百炼 API Key。

按回车。

屏幕上不会出现星号，也不会出现圆点。

这是正常的。

不要重复粘贴。

## 6.8 选择本机端口

看到：

```text
Bot 本机端口 [8080]:
```

直接按回车。

如果安装器提示端口已占用，再重新安装并输入 `18080`。

端口只绑定在 `127.0.0.1`。

同一网络里的其他电脑不能直接访问它。

## 6.9 等镜像下载

安装器接下来会下载镜像。

你会看到很多进度信息。

只要没有出现红色错误，就继续等待。

这个公开仓库不需要用户名或密码。

如果高峰期下载慢，先等几分钟。

失败后可以重新运行安装器，但要先处理安装失败留下的空 `codex-space` 文件夹。

如果里面已经有重要文件，不要删除。

## 6.10 添加第一个 Workspace

看到：

```text
现在添加第一个 Workspace 吗？[Y/n]
```

直接按回车。

接下来逐项填写。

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
$HOME\Documents\aipm-assistant
```

使用你自己的路径。

不要复制示例。

不要在路径外面加双引号。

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
$HOME\codex-space\apps\aipm-assistant\workspace
```

以上以推荐路径为例；如果安装时填了别的 Space 目录，以你实际填写的路径为准。以后 Bot 使用的是这份运行副本。

你原来放在“文档”的 `aipm-assistant` 不会被直接修改。

## 6.11 启动服务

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

- [ ] PowerShell 显示“Space 已安装”。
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

## 8.1 每次先打开普通 PowerShell

1. 点击 Windows 开始按钮。
2. 输入 `PowerShell`。
3. 打开普通 PowerShell。

先执行：

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

这个设置只对当前窗口有效。

## 8.2 进入 Space

执行：

```powershell
Set-Location (Join-Path $HOME "codex-space")
```

以后下面的命令都从这里执行。

## 8.3 启动

```powershell
.\start.ps1
```

看到 `状态：ready` 后，打开飞书使用。

## 8.4 查看状态

```powershell
.\status.ps1
```

你可能看到三种结果：

- `ready`：可以使用。
- `degraded`：容器在运行，但 Bot 还没就绪。
- `stopped`：服务没有运行。

## 8.5 停止

```powershell
.\stop.ps1
```

停止不会删除 Workspace、配置或数据库。

电脑关机前可以先停止。

## 8.6 重新启动

当前版本没有单独的重启脚本。

依次执行：

```powershell
.\stop.ps1
```

```powershell
.\start.ps1
```

## 8.7 查看日志

先看 Bot：

```powershell
.\logs.ps1 -Service bot
```

如果提示模型错误，再看模型转发：

```powershell
.\logs.ps1 -Service provider-proxy
```

如果提示 Codex 错误，再看：

```powershell
.\logs.ps1 -Service codex
```

如果提示数据库错误，再看：

```powershell
.\logs.ps1 -Service mysql
```

日志默认只显示最近 200 行。

把日志发给别人排错前，先检查其中有没有个人信息。

## 8.8 电脑睡眠或关机时会怎样

电脑睡眠、关机或断网后，飞书长连接会断开。

这是本机运行的正常边界。

重新开机后，先打开 Docker Desktop。

再运行 `status.ps1`。

如果不是 `ready`，运行停止再启动。

---

# 第 9 步：添加第二个 Workspace

一个 Space 可以放多个 Workspace。

每个 Workspace 对应一个独立的飞书应用。

先为第二个 Workspace 准备另一套飞书 App ID 和 App Secret。

打开 PowerShell，临时放行脚本并进入 Space：

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

```powershell
Set-Location (Join-Path $HOME "codex-space")
```

运行：

```powershell
.\manage.ps1
```

按提示输入：

1. 新的 Workspace 名称。
2. 新 Workspace 的完整路径。
3. 对应飞书 App ID。
4. 对应飞书 App Secret。
5. 模型名称。

看到 `Workspace 已加入。` 后，重新启动：没看到这句话时，停在当前步骤排错。

```powershell
.\stop.ps1
```

```powershell
.\start.ps1
```

再运行：

```powershell
.\status.ps1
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

打开 PowerShell，临时放行脚本并进入 Space。

然后执行：

```powershell
.\update.ps1 -Check -Manifest "https://raw.githubusercontent.com/kid0317/codex_workspace_bot/main/docker-deploy/release/release-manifest.json"
```

它会同时下载 `.sha256` 文件并校验发行清单。

只检查不会修改当前环境。

## 10.2 执行更新

```powershell
.\update.ps1 -Manifest "https://raw.githubusercontent.com/kid0317/codex_workspace_bot/main/docker-deploy/release/release-manifest.json"
```

更新前，脚本会自动备份配置和数据库。

备份放在：

```text
codex-space\system\backups
```

如果新版本没有就绪，脚本会恢复旧镜像和配置。

## 10.3 普通卸载运行服务

```powershell
.\uninstall.ps1
```

这会移除容器和网络。

它会保留：

- Space 文件。
- Workspace。
- Secret。
- 数据库 volume。

以后仍可运行 `.\start.ps1` 再次启动。

## 10.4 永久清理是危险操作

下面的命令会删除受管运行环境和数据库 volume：

```powershell
.\uninstall.ps1 -Purge
```

脚本会先备份数据库，再要求你输入完整 Space ID。

不要把它当作普通停止命令。

不要在没有检查备份时执行。

`apps` 和默认备份会保留，但启动脚本与 Secret 会被删除。

---

# 出错时，按症状查

## 提示“无法运行脚本”或“running scripts is disabled”

你忘了给当前窗口临时放行。

执行：

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

再重新运行脚本。

不要为了省一步而关闭全电脑的安全策略。

## 提示“没有找到 Docker”

先确认 Docker Desktop 已安装。

再确认 Docker Desktop 已打开。

关闭 PowerShell，重新打开后重试。

## 提示“Docker 没有启动”

打开 Docker Desktop。

等到 Engine running。

再执行：

```powershell
docker version
```

必须同时有 Client 和 Server。

## Docker 提示 WSL 错误

在管理员 PowerShell 执行：

```powershell
wsl --update
```

如果完全没有 WSL，执行：

```powershell
wsl --install --no-distribution
```

然后重启电脑。

不需要安装 Ubuntu。

## Docker 在 Windows containers 模式

本项目需要 Linux containers。

打开 Docker Desktop 菜单。

如果菜单里出现“Switch to Linux containers”，点击它。

等 Docker 重启后再试。

## 提示“目标文件夹不是空的”

安装器不会覆盖已有文件。

如果这是一次失败安装留下的空壳，而且里面没有重要内容，把它移到回收站，再重新安装。

如果里面有重要内容，换一个新的空目录。

## 镜像下载失败

先重试一次。

阿里云个人版公开仓库使用共享带宽，高峰期可能变慢。

如果 `mysql:8.4` 下载失败，公司网络可能拦截 Docker Hub。

联系 IT 或课程方。

不要索要维护者镜像密码。

公开镜像不需要密码。

## 添加 Workspace 时提示“找不到这个文件夹”

重新运行第 2.5 节的路径命令。

复制 Windows 实际显示的完整路径。

不要在路径两侧加双引号。

不要把示例用户名 `LiMing` 当成自己的用户名。

## `status.ps1` 显示 degraded

先等 30 秒，再执行一次：

```powershell
.\status.ps1
```

仍然不行，查看：

```powershell
.\logs.ps1 -Service bot
```

```powershell
.\logs.ps1 -Service codex
```

```powershell
.\logs.ps1 -Service provider-proxy
```

## 飞书搜不到机器人

检查三件事：

1. 应用是否已经发布。
2. 可用范围是否包含你。
3. 当前飞书客户端是否登录了正确组织。

## `/help` 没有回复

检查：

1. `.\status.ps1` 是否是 `ready`。
2. 飞书是否选择长连接。
3. 是否订阅 `im.message.receive_v1`。
4. 三项消息权限是否开通。
5. 修改配置后是否重新发布版本。

然后查看：

```powershell
.\logs.ps1 -Service bot
```

飞书开发者后台的“日志检索 > 事件日志”也能看到事件有没有送达。

## `/help` 有回复，普通问题没回复

这通常说明飞书链路是通的，问题在 Codex 或模型。

先看：

```powershell
.\logs.ps1 -Service codex
```

再看：

```powershell
.\logs.ps1 -Service provider-proxy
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

## 机器人之前能用，电脑重启后不能用

1. 打开 Docker Desktop。
2. 等 Engine running。
3. 打开普通 PowerShell。
4. 临时放行脚本。
5. 进入 Space。
6. 依次运行停止和启动脚本。

---

# 最终验收单

- [ ] 我会从开始菜单打开普通 PowerShell。
- [ ] 我已经安全保存百炼 API Key。
- [ ] 真正的 Workspace 文件夹已放到“文档”。
- [ ] 飞书机器人已添加能力、权限、长连接和消息事件。
- [ ] 飞书应用已发布，可用范围包含我。
- [ ] Docker Desktop 正在运行。
- [ ] `docker version` 同时显示 Client 和 Server。
- [ ] `docker compose version` 有版本号。
- [ ] 我没有安装或进入 Ubuntu。
- [ ] `codex-space` 已安装到“文档”。
- [ ] `.\status.ps1` 显示 `ready`。
- [ ] 飞书 `/help` 有回复。
- [ ] 飞书普通问题有模型回答。
- [ ] 回答体现 AI PM Workspace 的身份和方法。
- [ ] 我会启动、停止、查看状态和日志。
- [ ] 我知道普通卸载不会删除数据。
- [ ] 我知道 `-Purge` 是危险的永久清理。
- [ ] 我没有分享 API Key、App Secret 或 `.secrets` 文件夹。

只要飞书普通问题没有收到回答，就还不能说全流程已经跑通。

---

# 参考资料

- [Docker：在 Windows 安装 Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/)
- [Docker：Windows 的 WSL 2 后端](https://docs.docker.com/desktop/features/wsl/)
- [Microsoft：WSL 基本命令](https://learn.microsoft.com/windows/wsl/basic-commands)
- [Docker Desktop 使用条款说明](https://docs.docker.com/subscription/desktop-license/)
- [阿里云百炼：获取与配置 API Key](https://help.aliyun.com/zh/model-studio/get-api-key)
- [阿里云百炼：在 Codex 中使用百炼](https://help.aliyun.com/zh/model-studio/codex)
- [阿里云百炼：模型价格](https://help.aliyun.com/zh/model-studio/model-pricing)
- [DeepSeek：在 Codex 中使用 DeepSeek](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/)
- [飞书：自动回复机器人开发教程](https://open.feishu.cn/document/develop-an-echo-bot/introduction)
- [飞书：使用长连接接收事件](https://open.feishu.cn/document/server-docs/event-subscription-guide/event-subscription-configure-/request-url-configuration-case?lang=zh-CN)
- [飞书：创建与更新卡片权限](https://open.feishu.cn/document/server-docs/application-scope/scope-list?lang=zh-CN)
- [Codex Workspace Bot 公开仓库](https://github.com/kid0317/codex_workspace_bot)
