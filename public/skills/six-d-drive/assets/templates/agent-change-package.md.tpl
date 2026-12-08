# Agent 上线前变更包

<!-- aipm:block id=change-release-identity -->
## 候选版本身份

- Release ID：{{release_id}}
- 候选版本完整快照：{{candidate_snapshot}}
- 目标环境与范围：{{target_scope}}
- 批准状态与批准人：{{approval_state_and_owner}}
<!-- /aipm:block -->

<!-- aipm:block id=change-evidence-loop -->
## 更新点证据闭环

| 更新点 | 问题证据 | 根因假设 | 改动 | 修复/保留/安全验证 | 残余风险 | 回退/补偿 |
|---|---|---|---|---|---|---|
| {{change_id}} | {{problem_evidence}} | {{root_cause}} | {{change}} | {{validation_evidence}} | {{residual_risk}} | {{recovery}} |
<!-- /aipm:block -->

<!-- aipm:block id=controlled-observation -->
## 受控观察合同

- 目标用户/账号组：{{target_cohort}}
- 观察窗口：{{observation_window}}
- 继续条件：{{continue_conditions}}
- 保持条件：{{hold_conditions}}
- 停止条件：{{stop_conditions}}
- 退回或修好新版条件：{{rollback_or_fix_forward_conditions}}
- 三次读回与证据位置：{{three_readbacks}}
- 责任链：{{responsibility_chain}}
<!-- /aipm:block -->

<!-- aipm:block id=human-iteration-decision -->
## 人工裁决

- 当前建议：{{blocked_pending_or_apply_for_observation}}
- 最终裁决：{{human_decision}}
- 裁决证据与时间：{{decision_evidence_and_time}}

> 评测通过只取得申请进入受控观察的资格；本模板不授权自动发布、扩大、回退或现实动作处置。
<!-- /aipm:block -->
