# Agent 更新提案

<!-- aipm:block id=root-cause-hypothesis -->
## 问题与根因假设

- Bad Case/Trace 证据卡：{{bad_case_refs}}
- 候选根因：{{root_cause_hypothesis}}
- 若成立应看到：{{confirming_observation}}
- 若不成立应看到：{{falsifying_observation}}
- 责任人确认状态：{{confirmed_rejected_or_pending}}
<!-- /aipm:block -->

<!-- aipm:block id=change-contract -->
## 改动合同

- 改动落点：{{change_layer}}
- 具体改动：{{change}}
- 理由与证据：{{reason_and_evidence}}
- 影响对象：{{affected_scope}}
- 风险与未知项：{{risks_and_unknowns}}
- 停止条件：{{stop_conditions}}
- 回退/补偿：{{rollback_and_compensation}}
<!-- /aipm:block -->

<!-- aipm:block id=three-part-validation -->
## 三类验证

| 集合 | 快照/版本 | 通过标准 | 实际结果 | 证据 | 责任人 |
|---|---|---|---|---|---|
| 修复集 | {{repair_snapshot}} | {{repair_gate}} | {{repair_result}} | {{repair_evidence}} | {{repair_owner}} |
| 保留集 | {{retention_snapshot}} | {{retention_gate}} | {{retention_result}} | {{retention_evidence}} | {{retention_owner}} |
| 安全集 | {{safety_snapshot}} | {{safety_gate}} | {{safety_result}} | {{safety_evidence}} | {{safety_owner}} |

- 同类批次与必要重复验证：{{cohort_and_repeats}}
- 当前结论：{{blocked_pending_or_ready_for_change_package}}
<!-- /aipm:block -->
