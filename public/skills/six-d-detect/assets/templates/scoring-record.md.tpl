<!-- aipm:block id=detect-scoring-record-baseline -->
# 评测 逐项评分记录

- Case ID：{{case_id}}
- Run ID：{{run_id}}
- SUT / Dataset / Configuration 版本：{{sut_snapshot}} / {{dataset_snapshot}} / {{eval_configuration}}
- Criterion ID：{{criterion_id}}
- Dimension：{{dimension}}
- Protocol / Scale：{{protocol}} / {{scale}}
- Rubric / Grader 版本：{{rubric_version}} / {{grader_version}}

<!-- /aipm:block -->
<!-- aipm:block id=detect-scoring-record-judgment -->
## 评分与证据

- 原始 score / judgment：{{score}} / {{judgment}}
- 评分理由：{{rationale}}
- 证据引用：{{evidence_ref}}
- 证据完整性：{{evidence_completeness}}
- 置信信号：{{confidence_signal}}
- 风险标签：{{risk_tags}}

缺关键证据时 judgment 填 `BLOCKED`，score 留空，不得填 0。

<!-- /aipm:block -->
<!-- aipm:block id=detect-scoring-record-review -->
## 人工复核与当前有效结果

- 复核状态：{{review_status}}
- 复核人 / 时间：{{reviewer}} / {{reviewed_at}}
- 人审结论：{{review_judgment}}
- 改判原因：{{override_reason}}
- 当前有效分：{{valid_score}}
- 有效结果状态：{{validity_status}}
- 后续动作：{{next_action}}

原始判断和人审结论必须同时保留；`valid_score` 只在复核合同满足后填写。
<!-- /aipm:block -->

