# Agent 线上观测计划

<!-- aipm:block id=observation-scope -->
## 身份与范围

- 产品/应用：{{product_id}}
- 适用 Use Case：{{use_case_scope}}
- 观察周期：{{observation_window}}
- 口径版本：{{contract_version}}
- 负责人：{{owner}}
<!-- /aipm:block -->

<!-- aipm:block id=two-layer-evidence-map -->
## 两层证据地图

| 层 | 判断或事实 | 权威来源 | 任务关联字段 | 责任人 | 缺证处理 |
|---|---|---|---|---|---|
| 业务专用层 | {{business_judgement}} | {{business_source}} | {{business_join_key}} | {{business_owner}} | {{business_missing_evidence}} |
| 通用基础层 | {{runtime_fact}} | {{runtime_source}} | {{runtime_join_key}} | {{runtime_owner}} | {{runtime_missing_evidence}} |
<!-- /aipm:block -->

<!-- aipm:block id=product-decision-state -->
## 产品总判定与未决原因

- 聚合顺序：任一必需条件确认失败或红线确认发生 → 失败；否则全部条件与核查完成且满足 → 通过；其余 → 待确认。
- 待确认原因：{{pending_reason_waiting_owner_or_evidence_conflict}}
- 判断证据回链：{{evidence_refs}}
<!-- /aipm:block -->

<!-- aipm:block id=metric-contract -->
## 指标计算合同

| 指标 | 分子 | 分母 | 去重单位 | 时间窗 | 切片 | 权威来源 | Owner/版本 |
|---|---|---|---|---|---|---|---|
| {{metric_name}} | {{numerator}} | {{denominator}} | {{dedupe_unit}} | {{window}} | {{dimensions}} | {{metric_source}} | {{metric_owner_version}} |
<!-- /aipm:block -->

<!-- aipm:block id=observation-governance -->
## 权限与留存

- 用途与最小必要字段：{{purpose_and_minimum_fields}}
- 访问授权与审计：{{access_and_audit}}
- 保留与删除：{{retention_and_deletion}}
- 当前未知项：{{unknowns}}
<!-- /aipm:block -->
