---
name: six-d-drive
description: 设计并审查 Agent 上线身份、受控发布、线上观测、问题线索、Bad Case、根因假设、三类验证和下一版变更包。用于“准备上线”“设计灰度”“上线后怎么看”“找 Bad Case”“分析根因”“设计下一版”；只形成可审核方案和记录，不自行批准、部署、放量、修改 Workspace、回退或执行外部动作。
---

# 六阶推进法 上线｜安全上线与证据化迭代

把评测通过的候选版本变成可申请、可批准、可验真、可停止和可恢复的一次发布；上线后再把真实信号变成可复核的下一版证据。默认交付 Markdown；只有用户本次明确同意，才生成已有的 HTML 展示投影。

## 选择入口

- 正式起草前先读取 `assets/templates/manifest.yaml`，按本次任务选对应 Markdown 真值；未列入 manifest 的文件不能冒充正式产出。
- 要确认“发什么、凭什么发、批准到哪里、怎样证明发对”，读取 `references/release-checklist-contract.md`，使用上线检查清单。
- 要设计首批用户、稳定分组、三次读回、逐批扩大、停止、退回和补救，读取 `references/rollout-and-recovery-contract.md`，使用上线设计。
- 要设计线上记录、状态、指标、两路选样和 Bad Case 准入，读取 `references/observability-and-bad-case-contract.md`，使用 `six-stage.drive.6_3` 与 `six-stage.drive.6_4` 的模板。
- 要把 Bad Case 变成可验证的根因假设、更新提案和上线前变更包，读取 `references/iteration-evidence-contract.md`，使用 `six-stage.drive.6_5` 与 `six-stage.drive.6_6` 的模板。
- 要理解方法与模板的对应关系，读取 `references/result-and-method-map.md`。

## 执行流程

1. 先读取项目当前阶段、评测 结论和候选版本证据；缺证就标未知，不补写成功。
2. 为完整发布快照分配 `release_id`，把证据、批准、范围、执行和读回固定到同一身份。
3. 根据是第一次上线还是迭代上线，完成影响评估、验收身份、首批范围、稳定分组和验证窗口。
4. 每批记录三次读回、红线、覆盖和裁决建议。建议不等于批准；实际扩大由有批准权的责任人确认并留证。
5. 回退同时处理能力、状态和外部动作。旧版读不懂当前状态时保持兼容并修好新版，不能硬退。
6. 上线后先用 `six-stage.drive.6_3` 冻结观测与状态合同，再用 `six-stage.drive.6_4` 从规则候选和独立随机样本中复核 Bad Case。
7. 用 `six-stage.drive.6_5` 把 Bad Case 变成可检验根因和三类验证；用 `six-stage.drive.6_6` 形成变更包并交给有权责任人裁决。
8. 输出后读回 Markdown 的 ID、未知项、责任人和失败动作；未完成项不能写成已通过。

## 模板与 HTML 边界

- 默认交付 Markdown：`assets/templates/agent-release-checklist.md.tpl` 或 `assets/templates/agent-rollout-design.md.tpl`。
- W7S2 方法只提供 Markdown 真值：`agent-observability-plan.md.tpl`、`agent-bad-case-evidence.md.tpl`、`agent-iteration-proposal.md.tpl`、`agent-change-package.md.tpl`；本版本没有为它们虚构 HTML 投影。
- HTML 原型只是 Markdown 的离线展示投影。生成前先询问；只有用户对本次请求明确同意，才使用对应 `.html.tpl`。
- 没有本次明确同意时必须保持零 HTML 写入，也不生成 ZIP。
- HTML 不得新增 Markdown 中没有的结论、批准、阈值或责任人。

## 子代理（Subagent）结果采用门

子代理只做窄范围的只读复核（read-only review），不代替主 Skill 批准、部署或执行上线动作。

1. 先记录任务身份：任务 ID、任务版本和指定的子代理 ID。
2. 采用前，必须调用已发布核心组件（Published Core）的 `validate_delegation_result(task, result)`。
3. 验证器会重算规范任务摘要（canonical digest）。摘要必须与原任务完全一致。
4. 验证器会检查结果格式（result schema）。多字段、少字段或类型错误都要拒绝。
5. 验证器会检查证据引用（evidence refs）的字段格式。主 Skill 仍要自己读取证据，不能只信引用文字。
6. 验证器会检查边界自报回执（boundary receipt）。它只是子代理自报，不是可信委派回执，也不是编排器审计证据。
7. 任务身份、摘要、结果格式或边界任一不一致，就拒绝采用。不写正式状态，不向用户声称已采用。
8. 这道采用门不能授权任何写入，也不能撤销已发生的现实动作。
9. 父级实时覆盖（live override）可改变沙箱或权限。Workspace 只提供默认防线，不宣称工具在物理上不存在。

## 硬边界

- 不把发布建议写成批准，不自行部署、公开发布或扩大范围。
- 不把规则命中、随机抽中或 Metric 异常写成已确认失败；产品总判定与未决原因分层记录。
- 不自动确认根因、修改 Workspace、生成“数据飞轮”、发布下一版或回退。
- 不用 `latest`、模型版本或文件名代替整次发布的唯一身份。
- 不把用户聊天、记忆或文件装进公共发布快照；只发布状态格式与兼容规则。
- 不把本次三次读回冒充持续监控、根因分析或下一版决策。
- 不读取或输出密钥、生产凭证和其他用户数据。
