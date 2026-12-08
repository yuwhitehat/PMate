# Agent 上线检查清单｜{{release_id}}

<!-- aipm:block id=release-identity -->
## 1. 发布身份与对象

| 项目 | 当前值 | 证据/位置 | 状态 |
|---|---|---|---|
| Release ID | {{release_id}} | {{release_identity_evidence}} | {{release_identity_status}} |
| 目标环境 | {{target_environment}} | {{environment_evidence}} | {{environment_status}} |
| 完整发布快照 | {{release_snapshot}} | {{snapshot_evidence}} | {{snapshot_status}} |
| 模型与参数 | {{model_and_parameters}} | {{model_evidence}} | {{model_status}} |
| Workspace/代码 | {{workspace_and_code}} | {{workspace_evidence}} | {{workspace_status}} |
| Prompt/Skill/Policy | {{behavior_assets}} | {{behavior_evidence}} | {{behavior_status}} |
| 知识、工具与外部依赖 | {{knowledge_tools_dependencies}} | {{dependency_evidence}} | {{dependency_status}} |
| 运行配置、安全权限、状态合同 | {{runtime_security_state_contract}} | {{contract_evidence}} | {{contract_status}} |
<!-- /aipm:block -->

<!-- aipm:block id=evidence-and-approval -->
## 2. 证据与批准

| 检查 | 当前结论 | 证据/记录 | 未完成动作 |
|---|---|---|---|
| 评测证据属于当前快照 | {{evaluation_alignment}} | {{evaluation_evidence}} | {{evaluation_open_action}} |
| 红线与已知限制 | {{redlines_and_limits}} | {{redline_evidence}} | {{redline_open_action}} |
| 待办条件关闭 | {{prerequisite_closure}} | {{prerequisite_evidence}} | {{prerequisite_open_action}} |
| 批准状态与批准人 | {{approval_status_and_approver}} | {{approval_record}} | {{approval_open_action}} |
| 生效/失效时间 | {{approval_time_window}} | {{approval_time_evidence}} | {{approval_time_open_action}} |
| 批准范围 | {{approved_scope}} | {{scope_evidence}} | {{scope_open_action}} |
<!-- /aipm:block -->

<!-- aipm:block id=release-control -->
## 3. 发布控制与责任

- 停止条件：{{stop_conditions}}
- 退回目标：{{rollback_target}}
- 状态兼容/恢复：{{state_compatibility_and_recovery}}
- 外部动作补救：{{external_action_compensation}}
- 发布负责人：{{release_owner}}
- 运行负责人：{{runtime_owner}}
- 状态负责人：{{state_owner}}
- 业务/补救负责人：{{business_compensation_owner}}
<!-- /aipm:block -->

<!-- aipm:block id=three-readbacks -->
## 4. 三次读回

| 读回 | 预期 | 真实环境证据 | 结果 |
|---|---|---|---|
| 版本真身 | {{expected_release_id}} | {{actual_release_id_evidence}} | {{release_readback_result}} |
| 真实任务 | {{expected_real_task}} | {{real_task_evidence}} | {{task_readback_result}} |
| 真实业务结果 | {{expected_business_result}} | {{authoritative_result_evidence}} | {{business_readback_result}} |
<!-- /aipm:block -->

<!-- aipm:block id=decision-record -->
## 5. 结论与未知项

- 当前结论：{{current_conclusion}}
- 仍未知：{{unknown_items}}
- 下一步：{{next_step}}
- 确认人/时间：{{confirmed_by}} / {{confirmed_at}}

> 发布建议不等于批准；批准不等于部署完成；部署完成不等于真实上线验收通过。
<!-- /aipm:block -->
