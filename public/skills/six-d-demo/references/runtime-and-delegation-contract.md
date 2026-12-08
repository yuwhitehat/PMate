# 运行装配、Tool 与委派合同

## Workspace 责任

- Knowledge 保存稳定、可复用的方法，不保存本次任务结果。
- Memory/UserDir 保存有来源、版本、授权或校验依据的当前事实与停点，不复制外部业务系统全量真值。
- Script 固化确定、重复、可验证的动作，不替业务作语义判断。
- Tool 提供少而稳定的受控原子动作；身份来自可信会话，权限取当前身份、业务对象和 Tool 合同的交集。
- Skill 承接完整用户结果，组织追问、确认、执行、回读、暂停与恢复。
- 根路由只保存稳定入口与跨组件硬边界，不复制完整业务流程。

## 从设计到真实 Workspace

原型 先完成组件设计，再在一个新的、已确认可写的目标目录执行真实构建。真实构建至少包括：创建目录骨架；导入 Knowledge 并生成可解析索引；创建 Memory schema、空模板和历史迁移规则；实现并测试确定性 Script；使用 Skill Creator 初始化或更新 Skill 并运行 validation；配置必要 Subagent 及任务/结果合同；装配 AGENTS、manifest、Tool Port 和 Eval 隔离。

Build Plan 只说明将做什么；Build Report 才记录实际创建、导入、生成和验证。只有所有必需项读回并通过，才能生成 locally publishable release package。ZIP 是 release package 的可选封装，必须记录路径、hash 和读回；它不等于已部署或已发送。

公共 Workspace 不得包含真实 UserDir、用户事实、secret、内部绝对路径、Oracle、holdout、Fixture 答案、forward-test 或开发日志。知识原文、案例和课程资产必须按各自发布边界进入索引，不能用目录通配把未知文件顺带打包。

Skill 构建遵循 Skill Creator：SKILL.md 保持最短主流程；方法和合同放一层 references；确定性重复动作放 scripts；输出模板和可复制骨架放 assets；开发期案例放 evals。每个 Skill 先校验 frontmatter、路径、manifest 和资源引用，再做代表性 forward test。

外部写入后必须权威回读。多步操作分别记录成功、失败、`unknown` 和未执行；超时得到 `unknown` 时先查询裁决，不盲目重放有副作用的动作。`sent` 不等于送达/已读，`proposed` 不等于承诺，计划不等于现实执行。

## 长流程

一个连续 Job 只有一个生命周期负责人和一个主 Skill。每个阶段写清输入、允许动作、产物、Gate、暂停点、恢复事实和失败出口。“继续”只允许推进当前已确认范围，不授权新的写入、发布或外部动作。

Published Workspace 保存稳定只读资产；当前任务事实、工件和停点住独立 UserDir。状态必须由具体证据推进，浏览器本地批注、文件存在或系统自报不能自动变成已确认事实。

## Subagent

只把边界清楚、可独立验收、值得隔离上下文或独立复核的窄问题交给 Subagent。按“交、做、回、验”执行：

1. 交：任务包包含 Case/问题、输入引用、版本、时点、允许范围、required/optional/forbidden 条件。
2. 做：Subagent 只在既有权限内工作，不直接写正式用户记录，不替用户决定，不创建下一层 Subagent。
3. 回：结果包包含状态、结果、证据、未知、冲突、工件引用与 hash。
4. 验：主 Agent 核对任务与版本、过期和冲突，决定采纳、降级或拒绝，并负责最终用户回复。

Subagent Complete 只说明窄任务结束，不推进父任务 Complete。文件存在或文风像专家都不能证明真实调用；需要 Trace 或等价运行证据。

## 运行证据 Gate

分开检查设计合同、真实构建、发布包、运行时加载、真实数据和用户感知。六道 Gate 互不替代；失败回到最小责任层，不能统一追加 Prompt。
