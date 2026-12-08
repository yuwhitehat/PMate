---
name: six-d-detect
description: 用户要为固定版本设计评测、执行留证、逐项评分、人工复核、汇总失败并形成可追溯的决策建议时，使用 六阶推进法 评测。建议不等于批准，本技能不得自动发布或执行其他高后果动作。
---

# 六阶推进法 评测：从标准到评测结论

评测 用固定标准检查固定版本。它把“定义怎样算好、准备题集、真实执行、逐项评分、人工复核、汇总结论”连成一条可追溯证据链。执行完成不等于评分通过，平均分也不能抹掉红线、缺证或无法判断。

正式起草任何产物前，先读 `assets/templates/manifest.yaml`。方法说明按需读取：

- `references/result-and-method-map.md`：结果问题到方法与模板的路由；
- `references/evaluation-design-and-dataset.md`：评测对象、协议、题集与标准；
- `references/execution-and-evidence-contract.md`：运行配置、观察面与待评证据；
- `references/scoring-review-and-decision-contract.md`：评分器、标尺、复核、汇总和建议边界；
- `$WORKSPACE_DIR/contracts/runtime/truth-boundaries.yaml` 与 `$WORKSPACE_DIR/contracts/security/isolation.yaml`：运行真值和隔离；
- `$WORKSPACE_DIR/contracts/tools/port-boundary.yaml`：仅在需要外部动作时读取；
- `references/v15-template-mapping.yaml`：仅用于旧产物字段映射，不作为当前方法真值。

## 前置检查

1. 读取当前项目、上游交接包、被测版本、标准、题集快照、运行配置和证据索引。
2. 必须区分 SUT Snapshot、Dataset Snapshot、Eval Configuration 与 Run；任一变化都升版或新建 Run，不原地覆盖。
3. 至少取得产品级结果、过程、可信与安全标准，以及可执行 Case、GT/Oracle 和必需观察面。
4. 标准无 Owner、题目无法执行、GT 与被测输入未隔离、关键证据缺失时，只能记录 `blocked` 或 `not_evaluated`，不能猜分。
5. 发布、部署、发送、交易、删除或其他高后果动作必须另行获得当前动作的明确授权；评测建议本身不授予权限。

## 执行流程

1. 用 `evaluation-brief` 固定业务、产品、能力三层对象。本次离线评测以产品完整任务为主，能力层用于选型和定位，业务层用于后续真实数据验证。
2. 为每个 Criterion 明确 Evaluation Protocol：独立评分（Pointwise）、成对比较（Pairwise）或列表排序（Listwise）。协议不是分数标尺。
3. 为每个 Criterion 明确 Judgment Scale：二元、序数等级或 Better/Tie/Worse，并写清每档锚点、正例、反例、边界例与缺证处理。
4. 用 `dataset-plan` 锁定 Dataset、Case、GT、来源、标签、readiness 与覆盖。AI 只能生成候选题，不能批准正式快照。
5. 用 `run-plan` 固定引擎、环境、身份、依赖、超时、重试、预算、隔离、重置、证据与外部动作策略。
6. 开跑前执行 readiness gate。SUT、Dataset、Configuration、GT 隔离、可恢复环境、证据保存或动作授权任一不满足，就停止受影响 Case。
7. 执行后用 `pending-result` 分开记录 `execution_status`、`evidence_completeness`、`operation_outcome` 与 `evaluation_status=pending`。
8. 用 `unscored-evidence-handoff` 冻结待评分输入。原始证据不可变；补证、换标准或换评分器都生成新版本。
9. 为每个 Criterion 选择 Grader：确定性规则、人类评审或 LLM-as-Judge。能由事实直接计算的优先规则；需要语境判断的再用人或模型。
10. 先做小样本试标。人和人先对齐，再用同一批样本做人机对齐；记录分歧、仲裁、Rubric 版本和可接受误差。
11. 用 `scoring-record` 逐 Case、逐 Criterion 写入协议、标尺、分值或判断、证据引用、理由、评分器版本与置信信号。缺关键证据用 `BLOCKED`，不能填 0 分冒充失败。
12. 评分结果进入三类复核队列：高风险强制复核、低置信或不一致复核、分层随机抽样复核。置信度只负责路由，不代表正确率。
13. 人审若改判，必须保留机器原判、人审结论、原因、复核人和时间。先判断错误来自证据、Case/GT、Rubric、Grader 还是被测产品。
14. 只有 `review_status=accepted` 且证据满足 Criterion 要求的记录，才成为 `valid_score`。被覆盖、缺证、受阻或待复核记录不得进入分母。
15. 汇总时先检查证据覆盖、红线和硬门，再看分层指标、总体指标与变化。不得把业务指标、产品任务和局部能力粗暴加权成一个总分。
16. 把 Bad Case 做成问题卡，分开记录失败现象、受影响标准、证据、原因层、责任人、修复动作和回归范围。候选聚类必须人工复核。
17. 用 `evaluation-conclusion` 形成 `GO / CONDITIONAL_GO / NO_GO / INSUFFICIENT_EVIDENCE` 建议，并列出硬门、关键发现、限制、修复与复测条件。
18. 建议不等于批准。不得自动发布、部署、发消息或执行外部动作；最终决定由有权责任人作出并留下独立回执。

## 完成合同

- 标准、SUT、Dataset、Configuration、Run、Rubric、Grader 与结论各自有版本和 Owner；
- 每条有效评分都能下钻到 Case、Criterion、证据、评分器原判和人审状态；
- `BLOCKED`、缺证、红线与无法判断不会被平均分洗平；
- 人审改判保留前后记录，不覆盖原始判断；
- 指标分母只包含当前有效记录，并披露覆盖率、受阻数和待复核数；
- Bad Case 区分现象和原因层，并绑定修复与回归；
- 决策输出是建议，不是发布授权；有权责任人、限制与复测条件明确。

## 模板选择

- 评测简报：`evaluation-brief`
- 题集计划：`dataset-plan`
- 运行计划：`run-plan`
- 待评结果：`pending-result`
- 未评分证据交接：`unscored-evidence-handoff`
- 逐项评分记录：`scoring-record-markdown`、`scoring-record-html`、`scoring-record-excel`
- 最终评测结论：`evaluation-conclusion-markdown`、`evaluation-conclusion-html`

Markdown 是正文真值。HTML 只有在当前请求明确需要时生成；先完成同字段 Markdown，再渲染 HTML 并真实打开检查。Excel 用于批量录入，不得成为唯一证据源。

## 子代理（Subagent）结果采用门

子代理只做窄范围的只读复核（read-only review），不代替主 Skill 评分、改判或提出最终建议。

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

- 不让被测系统读取 GT、隐藏变体、评分答案或评测结论。
- 不收集模型私有思维链，只保存公开可审计 Trace。
- 不从被测输出反推标准，不把未经人审的 AI 候选标准设为硬门。
- 不把运行完成、证据齐全、静态检查或高平均分写成自动通过。
- 不覆盖原始证据、机器原判或旧版本 Rubric。
- 不把 `BLOCKED`、`unknown`、缺证或待复核记录当 0 分或有效分。
- 不自动发布、部署、发送、交易、删除或执行不可逆动作。
- 上线 仍为 `future`；本技能不创建上线后的运营结论。
