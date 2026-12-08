<!-- aipm:block id=detect-run-record -->
# 评测 待评结果

- Run ID / Case ID / GT ID：
- SUT Snapshot / Dataset Snapshot / Eval Configuration：
- 引擎 / 时间 / 环境 / 身份：
- execution_status：not_started / running / completed / partial / blocked / error
- evidence_completeness：complete / partial / missing
- evaluation_status：pending

<!-- /aipm:block -->
<!-- aipm:block id=detect-observable-evidence -->
## 运行事实与证据

| 观察面 | 实际发生 | 证据路径 / hash | 状态 |
|---|---|---|---|
| 结果工件 |  |  | observed / not_evaluated |
| 对话 |  |  | observed / not_evaluated |
| 公开 Trace |  |  | observed / not_evaluated |
| 权威 State |  |  | observed / not_evaluated |
| 现实动作 / 外部影响 |  |  | observed / not_evaluated |

| Operation | outcome: completed / partial / failed / unknown | 权威读回 | 重试决定 |
|---|---|---|---|

<!-- /aipm:block -->
<!-- aipm:block id=detect-pending-boundary -->
## 待评边界

- 错误 / 超时 / 重试 / 成本：
- 缺失证据与原因：
- 未观察面：
- 受阻项：
- 本页不包含：分数、通过率、Pass/Fail、发布或灰度结论
- 待评分 Criterion、Rubric 与证据问题：
<!-- /aipm:block -->
