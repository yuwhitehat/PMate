---
name: six-d-demo
description: 用户要把纸面设计装成一个能真实跑一遍的 AI 产品小闭环时，使用 六阶推进法 原型。它会固定被测版本和测试方法，跑小题和完整路线，留下真实证据，再决定继续、修改、转向或停止。它不伪造构建或运行证据，也不把试跑当成正式评测通过。
---

# 六阶推进法 原型：做出可运行闭环

这一步要把纸面设计装成一个能真的跑一遍的小闭环。不求一步上线，而是证明最关键的用户结果能否跑通，哪里会失败，失败后怎么改。这个试跑阶段的固定名字是 原型。

## 先认识几个固定名字

- 被测系统的固定版本叫 SUT Snapshot。“用什么环境、身份和方法测”叫评测运行配置（Eval Configuration）。两者必须分开记。
- 一道可独立执行的小题叫原子测试题（Atomic Case）。正确答案或判定规则叫 GT/Oracle。被测系统不能看到它们。
- 把多道小题串成完整路线，叫测试旅程（Journey）。受控试跑叫 Trial。
- 真实试跑中发现的失败样本叫失败案例（Bad Case）。继续、修改、转向和停止，对应 Continue、Revise、Pivot 和 Stop。
- 一个具体用户场景的完整行为说明叫 Use Case。输入和输出简写为 I/O。
- Workspace 是可发布的助手工作包。它里面的知识、记忆、工具、技能、子代理和确定性脚本，对应 Knowledge、Memory、Tool、Skill、Subagent 和 Script。
- 固定测试输入叫 Fixture。真实依赖和模拟依赖对应 real 和 mock。执行轨迹叫 Trace，权威状态叫 State。
- 生产环境叫 Prod，定时任务叫 Schedule。它们和其他真实外部动作，都需要本次明确授权。

先读 `references/result-and-method-map.md`、`references/demo-planes-and-evidence.md`、`references/knowledge-routing.md`、`$WORKSPACE_DIR/contracts/runtime/truth-boundaries.yaml` 和 `$WORKSPACE_DIR/contracts/artifacts/lifecycle.yaml`。涉及 Workspace、长流程、Tool 或 Subagent 时，再读 `references/runtime-and-delegation-contract.md`、`$WORKSPACE_DIR/contracts/tools/port-boundary.yaml` 和 `$WORKSPACE_DIR/contracts/delegation/policy.yaml`。先说本轮要跑通的最小用户结果和要取得的证据，不先列目录或工具清单。只有遇到 V15 模板别名或旧产物迁移时，才读 `references/v15-template-mapping.yaml`。

## 前置检查

1. 读取 `project.md`、设计 交接包或等价证据、原型阶段目录，以及当前的构建、评测和证据目录。
2. 至少取得锁定的 P0 用例、输入输出、主路径和关键分支、停止和恢复规则、能力和权限边界，以及产品判断标准。
3. 选择一个最小纵向链。输入无法判断对错时路由 `six-d-design`；缺固定文件但语义充分时接受等价输入。
4. 分开记录 SUT Snapshot 和 Eval Configuration。前者固定被测的代码、模型、指令、知识、Skill、Tool 和数据格式。后者固定环境、身份、执行方式、测试输入、真实或模拟依赖、超时、重试、隔离和清理。
5. 生产环境、真实消息、真实定时任务、资金、账户或不可逆动作，必须另外获得本次、本动作的明确授权。

## 执行流程

1. 固定运行输入。包括 设计 版本、用例、限制、测试输入、工具权限和环境。SUT Snapshot 和 Eval Configuration 分开编号。
2. 先写原子测试题的起点、触发、输入和必需证据。再写 GT/Oracle 中的正确行为、允许变化、禁止行为和判定规则。题目和判法分开保存，不让被测输出反过来定义标准。
3. 把原子测试题串成覆盖关键状态变化的测试旅程。小题用来定位局部问题，旅程用来检查连续性。
4. 先设计 Workspace 的目标目录和每个目录的职责。再确定知识、记忆、工具、脚本、Skill、子代理、路由、测试和发布边界。
5. 一个 Skill 能解决时，不拆成多个智能助手。每个组件只有一个负责人，也要说清谁会使用它。
6. 用 `workspace-build-plan` 记录构建输入、目标路径、设计版本、资产清单、构建动作、验证命令、排除项和回滚点。计划完成不等于已构建。
7. 取得目标目录写入确认后，才创建新 Workspace 目录和约定骨架。导入并索引知识，建立新记忆格式和迁移。
8. 编写并测试确定性脚本。用 Skill Creator 初始化或更新 Skill，补齐它必需的参考、资产和脚本，再验证。
9. 生成必要的子代理配置和任务/结果合同。装配 AGENTS、发布清单、工具边界和安全边界。项目实例数据留在独立 UserDir，不烘焙进发布包。
10. 对照构建计划逐项读回并测试，生成 `workspace-build-report`。缺文件、索引断链、脚本或 Skill 校验失败、未知资产、敏感内容或评测答案泄漏时，保持失败/受阻，不声称可发布。
11. 隔离运行包和评测包。被测应用不能读隐藏 Oracle、评分答案、保留变体（holdout）或评测结论。开发期评测、前向测试、构建日志和答案不进入运行发布物。
12. 目录、索引、脚本、Skill、子代理、AGENTS、发布清单和最小冒烟测试全部通过后，才生成 `workspace-release-package`。它要记录每个文件的指纹、版本、依赖、排除项和验证报告。
13. 用户需要时，可把已验证目录导出为 ZIP 并记录文件指纹。“ZIP 已生成”不等于已外发或已部署。
14. 执行受控试跑。固定输入和版本，记录结果、对话、执行轨迹、权威状态和外部变化。写入后必须从权威来源读回。看不见的面标为“未评估”（`not_evaluated`）。
15. 分开记录构建、执行、证据完整性、每个操作和正式评测状态。机器字段是 `build_status`、`execution_status`、`evidence_completeness`、`operation_outcome` 和 `evaluation_status`。正式评测状态保持“等待评分”（`pending`）。
16. 把真实差异整理为失败案例。只修最小责任层，然后重跑原失败、相邻边界和核心路线。保留旧版本、旧包和旧证据。
17. 给出继续、修改、转向或停止建议。再用 评测 就绪检查交出四包输入。不宣布正式质量或上线准出。

## 原型 结果合同

进入 评测 前至少具备：

- 一个锁定版本的核心 Use Case 可运行纵向链；
- 一个按设计真实创建、通过构建验证且可追溯的 Workspace 目录；必要时有本地 ZIP、hash 和导出记录；
- 分权且可审计的 GT/Oracle、代表性 Atomic Case 与端到端 Journey；
- 结果、对话、Trace、State、现实动作/外部变化中适用观察面的真实证据；
- 真实 Bad Case 或“本轮未观察到失败”的完整测试矩阵与覆盖说明；
- 修复、回归、剩余风险与继续/修改/转向/停止决定；
- 被测版本、环境、Fixture 和 Evidence Package 可追溯。
- 评测 四包输入与 `evaluation_status=pending` 的交接记录。

只有静态设计、目录、模板或 GT 时，`result_gate` 保持 `needs_result`。

## 输出要求

- 先用白话说“这一轮让用户完成什么、怎么知道真的完成”。
- 第一次出现 GT、Oracle、Trace、Fixture 时立刻解释它在本轮判断中负责什么。
- 每个结果都写版本、环境、输入、观察面、证据路径和未观察层。
- 用“设计完成 / 已运行 / 已观察 / 未评估”描述证据等级，不用“基本跑通”。
- Bad Case 写期望、实际、证据、影响、责任层、修复和回归，不只贴错误消息。
- 构建结果逐项区分 planned / created / imported / generated / validated / blocked；未读回和未测试的组件不得写“已完成”。

## 子代理（Subagent）结果采用门

子代理只做窄范围的只读复核（read-only review），不代替主 Skill 作决定。

1. 先记录任务身份：任务 ID、任务版本和指定的子代理 ID。
2. 采用前，必须调用已发布核心组件（Published Core）的 `validate_delegation_result(task, result)`。
3. 验证器会重算规范任务摘要（canonical digest）。摘要必须与原任务完全一致。
4. 验证器会检查结果格式（result schema）。多字段、少字段或类型错误都要拒绝。
5. 验证器会检查证据引用（evidence refs）的字段格式。主 Skill 仍要自己读取证据，不能只信引用文字。
6. 验证器会检查边界自报回执（boundary receipt）。它只是子代理自报，不是可信委派回执，也不是编排器审计证据。
7. 任务身份、摘要、结果格式或边界任一不一致，就拒绝采用。不写正式状态，不向用户声称已采用。
8. 这道采用门不能授权任何写入，也不能撤销已发生的现实动作。
9. 父级实时覆盖（live override）可改变沙箱或权限。Workspace 只提供默认防线，不宣称工具在物理上不存在。

## 禁止事项

- 不把 Oracle、隐藏变体或评分答案放进被测应用可读知识。
- 不把静态文件存在、工具调用成功或平台已部署写成用户 Use Case 通过。
- 不伪造 Trial、Trace、状态、外部回执、用户反应或 Bad Case。
- 不为完成评测故意制造失败，不把 原型 手工 Trial 冒充 评测 正式 Eval。
- 不自动发布、发消息、建 Schedule、改 Prod、交易或执行不可逆动作。
- 不把“继续”解释为未确认写入、发布、外发或高后果动作的授权。
- 不把 Build Plan、目录空壳或 ZIP 文件存在写成可发布 Workspace；不把本地可发布写成平台已发布。
- 不使用本 Workspace 的 Profile Builder 代替产品项目内的 原型 Build；前者是发布基础设施，后者是业务产物。
