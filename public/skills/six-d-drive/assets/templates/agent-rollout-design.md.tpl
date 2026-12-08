# Agent 上线设计｜{{release_id}}

<!-- aipm:block id=change-and-impact -->
## 1. 变更与影响

- Release ID：{{release_id}}
- 上线类型：{{release_type}}
- 本次真正改变：{{change_summary}}

| 线上对象 | 风险等级 | 怎样验证 | 负责人 | 失败后怎样退或补救 |
|---|---|---|---|---|
| 正在处理的请求 | {{inflight_risk}} | {{inflight_case}} | {{inflight_owner}} | {{inflight_failure_action}} |
| 没结束的对话和长任务 | {{long_task_risk}} | {{long_task_case}} | {{long_task_owner}} | {{long_task_failure_action}} |
| 已有记忆、文件和半成品 | {{existing_state_risk}} | {{existing_state_case}} | {{existing_state_owner}} | {{existing_state_failure_action}} |
| 新版新写入的状态 | {{new_state_risk}} | {{new_state_case}} | {{new_state_owner}} | {{new_state_failure_action}} |
| 外部数据和动作 | {{external_risk}} | {{external_case}} | {{external_owner}} | {{external_failure_action}} |
<!-- /aipm:block -->

<!-- aipm:block id=cohort-and-routing -->
## 2. 首批范围与稳定分组

- 目标环境：{{target_environment}}
- 批准用户/账号组：{{approved_users_or_groups}}
- 真实主任务：{{real_primary_task}}
- 使用条件：{{readiness_conditions}}
- 可联系与支持：{{contact_and_support}}
- 稳定分组规则：{{stable_assignment_rule}}
- 新旧会话/任务边界：{{session_and_task_boundary}}
<!-- /aipm:block -->

<!-- aipm:block id=validation-and-readback -->
## 3. 真实环境验收与三次读回

- 专门验收身份：{{controlled_validation_identity}}
- 配套场景：{{supporting_cases}}
- 版本真身证据：{{release_identity_readback}}
- 真实任务证据：{{real_task_readback}}
- 真实业务结果证据：{{business_result_readback}}
- 权限允许/拒绝证据：{{permission_evidence}}
- 状态、恢复与动作不重复证据：{{state_recovery_and_idempotency_evidence}}
<!-- /aipm:block -->

<!-- aipm:block id=batch-gates -->
## 4. 逐批扩大

| 批次 | 对象与范围 | 验证窗口 | 达标条件 | 红线/停止条件 | 裁决与证据 |
|---|---|---|---|---|---|
| {{batch_1_id}} | {{batch_1_scope}} | {{batch_1_window}} | {{batch_1_success}} | {{batch_1_stop}} | {{batch_1_decision}} |
| {{batch_2_id}} | {{batch_2_scope}} | {{batch_2_window}} | {{batch_2_success}} | {{batch_2_stop}} | {{batch_2_decision}} |
| {{batch_n_id}} | {{batch_n_scope}} | {{batch_n_window}} | {{batch_n_success}} | {{batch_n_stop}} | {{batch_n_decision}} |

裁决合同：达标、兼容且无红线才建议继续；证据不足先保持；触发红线、严重错误或无法安全判断就停止。
<!-- /aipm:block -->

<!-- aipm:block id=rollback-recovery-compensation -->
## 5. 退回、恢复与补救

- 退回目标：{{rollback_target}}
- 能力切换：{{capability_rollback}}
- 状态兼容与恢复：{{state_compatibility_and_recovery}}
- 外部动作查重、撤销、更正或补救：{{external_action_compensation}}
- 用户告知/人工接管：{{user_notice_and_handoff}}
- 回退后复核：{{post_rollback_validation}}
- 发布/运行/状态/业务负责人：{{responsibility_chain}}
<!-- /aipm:block -->

<!-- aipm:block id=decision-and-unknowns -->
## 6. 当前结论

- 当前建议：{{current_recommendation}}
- 有权责任人确认：{{authorized_decision_record}}
- 未知项：{{unknown_items}}
- 下一步：{{next_step}}

> 同一任务不能随机跨版；旧版不能安全读取当前状态时保持兼容并修好新版，不能硬退。
<!-- /aipm:block -->
