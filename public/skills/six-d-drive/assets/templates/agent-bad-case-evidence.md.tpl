# Agent Bad Case 证据卡

<!-- aipm:block id=bad-case-identity -->
## 任务身份

- Case ID：{{case_id}}
- 任务/Trace ID：{{trace_id}}
- 发布/配置版本：{{release_and_config_version}}
- 环境与发生时间：{{environment_and_time}}
- 来源：{{explicit_feedback_rule_candidate_or_random_sample}}
<!-- /aipm:block -->

<!-- aipm:block id=six-question-evidence -->
## 六问证据

1. 任务是什么：{{task}}
2. 期望结果：{{expected}}
3. 实际结果：{{actual}}
4. 关键运行事实：{{runtime_facts}}
5. 外部权威读回：{{external_readback}}
6. 仍缺什么：{{missing_or_conflicting_evidence}}
<!-- /aipm:block -->

<!-- aipm:block id=bad-case-admission -->
## 状态与准入

- 产品总判定：{{pass_fail_or_pending}}
- 待确认主原因：{{waiting_owner_or_evidence_conflict}}
- 复核责任人/时间：{{review_owner_and_time}}
- Bad Case 准入结论：{{admitted_excluded_or_pending_pool}}
- 准入理由：{{admission_reason}}
- 原证据回链：{{evidence_refs}}

> 规则命中、随机抽中或 Metric 下钻只产生候选；缺证不自动等于失败，只等待责任人裁决的任务不进入 Bad Case。
<!-- /aipm:block -->
