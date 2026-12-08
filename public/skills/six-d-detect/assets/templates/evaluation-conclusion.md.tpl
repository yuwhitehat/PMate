<!-- aipm:block id=detect-conclusion-overview -->
# 评测 最终评测结论

- 评测批次：{{evaluation_batch_id}}
- SUT / Dataset / Configuration：{{sut_snapshot}} / {{dataset_snapshot}} / {{eval_configuration}}
- 结论版本 / 截止时间：{{conclusion_version}} / {{evidence_cutoff}}
- 决策建议：{{decision_recommendation}}
- 硬门状态：{{hard_gate_status}}
- 建议 Owner / 有权责任人：{{recommendation_owner}} / {{decision_owner}}

建议不等于批准；不得自动发布。最终动作由有权责任人另行确认并留下回执。

<!-- /aipm:block -->
<!-- aipm:block id=detect-conclusion-evidence-and-gates -->
## 证据覆盖与硬门

- 总 Case / 已执行 / 有效评分 / blocked / 待复核：{{case_counts}}
- 有效分母与排除规则：{{valid_denominator}}
- 证据覆盖率与关键缺口：{{evidence_coverage}}

| Gate | 状态 | 证据 | 影响 | Owner |
|---|---|---|---|---|
{{hard_gate_rows}}

<!-- /aipm:block -->
<!-- aipm:block id=detect-conclusion-metrics -->
## 分层指标与关键发现

| 场景 / 风险 / 难度 / 能力 | Metric | 结果 | 阈值或基线 | 状态 |
|---|---|---|---|---|
{{metric_rows}}

- 关键通过项：{{key_passes}}
- 关键失败项：{{key_failures}}
- 无法判断项：{{unknowns}}

<!-- /aipm:block -->
<!-- aipm:block id=detect-conclusion-bad-cases -->
## Bad Case 与原因层

{{bad_case_summary}}

| 问题簇 | 失败现象 | 原因层 | 影响标准 | 修复 Owner | 回归范围 |
|---|---|---|---|---|---|
{{bad_case_rows}}

<!-- /aipm:block -->
<!-- aipm:block id=detect-conclusion-decision -->
## 建议、限制与下一步

- 建议理由：{{decision_rationale}}
- 适用范围与限制：{{limitations}}
- 必须修复：{{required_fixes}}
- 复测条件：{{retest_conditions}}
- 若为 CONDITIONAL_GO，灰度 / 监控 / 回滚条件：{{conditional_controls}}
- 独立批准回执：{{decision_receipt_ref}}
<!-- /aipm:block -->

