{
  "schema_version": "aipm.roadshow-report/v3",
  "html_consent_current_request": false,
  "source_artifacts": [
    {"path": "{{ project_relative_source_path }}", "sha256": "{{ source_sha256 }}"}
  ],
  "meta": {
    "app_name": "{{ application_name }}",
    "creator": "{{ creator_or_team }}",
    "product_type": "{{ to_b_or_to_c_and_direction }}",
    "one_liner": "{{ p0_user_scenario_and_core_value }}",
    "promise": "{{ memorable_product_promise }}"
  },
  "discover": {
    "direction": "{{ product_direction }}",
    "hypothesis": "{{ largest_falsifiable_hypothesis }}",
    "evidence": ["{{ evidence_1 }}", "{{ evidence_2 }}", "{{ evidence_3 }}"],
    "gates": [
      {"name": "技术可行性", "status": "{{ gate_status }}", "detail": "{{ completed_and_unknown }}"},
      {"name": "容错空间", "status": "{{ gate_status }}", "detail": "{{ completed_and_unknown }}"},
      {"name": "投入产出", "status": "{{ gate_status }}", "detail": "{{ completed_and_unknown }}"},
      {"name": "合规安全", "status": "{{ gate_status }}", "detail": "{{ completed_and_unknown }}"}
    ],
    "decision": "{{ Go_or_Conditional_Go_or_No_Go }}"
  },
  "define": {
    "p0": ["{{ p0_trait_1 }}", "{{ p0_trait_2 }}", "{{ p0_trait_3 }}"],
    "jtbd": "当{{ situation }}时，我想要{{ core_job }}，这样我可以{{ progress }}。",
    "value": "{{ most_important_value }}",
    "boundary": "{{ first_version_boundary }}",
    "story": [
      {"id": "ST-01", "title": "{{ story_title }}", "story_sentence": "作为{{ user_role }}，我想{{ user_intent }}，以便{{ user_value }}。"},
      {"id": "ST-02", "title": "{{ story_title }}", "story_sentence": "作为{{ user_role }}，我想{{ user_intent }}，以便{{ user_value }}。"},
      {"id": "ST-03", "title": "{{ story_title }}", "story_sentence": "作为{{ user_role }}，我想{{ user_intent }}，以便{{ user_value }}。"},
      {"id": "ST-04", "title": "{{ story_title }}", "story_sentence": "作为{{ user_role }}，我想{{ user_intent }}，以便{{ user_value }}。"},
      {"id": "ST-05", "title": "{{ story_title }}", "story_sentence": "作为{{ user_role }}，我想{{ user_intent }}，以便{{ user_value }}。"},
      {"id": "ST-06", "title": "{{ story_title }}", "story_sentence": "作为{{ user_role }}，我想{{ user_intent }}，以便{{ user_value }}。"},
      {"id": "ST-07", "title": "{{ story_title }}", "story_sentence": "作为{{ user_role }}，我想{{ user_intent }}，以便{{ user_value }}。"}
    ],
    "metrics": [
      {"role": "唯一业务主指标", "name": "{{ metric }}", "detail": "{{ success_definition }}"},
      {"role": "产品价值护栏", "name": "{{ guardrail }}", "detail": "{{ false_success_prevention }}"},
      {"role": "生意护栏", "name": "{{ guardrail }}", "detail": "{{ cost_or_efficiency }}"},
      {"role": "一票否决", "name": "{{ red_line }}", "detail": "{{ non_compensable_failure }}"}
    ]
  },
  "design": {
    "journey": [
      {"id": "S1", "name": "{{ stage_1 }}", "note": "{{ user_context }}"},
      {"id": "S2", "name": "{{ stage_2 }}", "note": "{{ user_action }}"},
      {"id": "S3", "name": "{{ stage_3 }}", "note": "{{ product_support }}"},
      {"id": "S4", "name": "{{ stage_4 }}", "note": "{{ first_value }}"},
      {"id": "S5", "name": "{{ stage_5 }}", "note": "{{ state_change }}"},
      {"id": "S6", "name": "{{ key_stage }}", "note": "{{ core_loop }}", "key": true},
      {"id": "S7", "name": "{{ stage_7 }}", "note": "{{ continued_use }}"},
      {"id": "S8", "name": "{{ stage_8 }}", "note": "{{ exit_or_business }}"}
    ],
    "key_moment": {
      "stage_id": "S6",
      "current_state": "{{ what_the_user_does_today }}",
      "target_state": "{{ what_changes_in_the_future_journey }}",
      "advantage": "{{ most_important_advantage_over_current_state }}"
    },
    "use_cases": [
      {"id": "UC-01", "name": "{{ first_value_use_case }}", "detail": "{{ trigger_support_result }}", "kind": "首次价值 · 主路径", "example": {"type": "{{ Dialogue_or_Artifact_or_Action_Trace_or_Decision_Card }}", "title": "{{ example_title }}", "summary": "{{ example_summary }}", "proof": "{{ evidence_boundary }}", "items": [{"label": "{{ label }}", "text": "{{ content }}"}, {"label": "{{ label }}", "text": "{{ content }}"}, {"label": "{{ label }}", "text": "{{ content }}"}]}},
      {"id": "UC-02", "name": "{{ core_loop_use_case }}", "detail": "{{ trigger_support_result }}", "kind": "核心闭环 · 主路径", "key": true, "example": {"type": "{{ type }}", "title": "{{ example_title }}", "summary": "{{ example_summary }}", "proof": "{{ evidence_boundary }}", "items": [{"label": "{{ label }}", "text": "{{ content }}"}, {"label": "{{ label }}", "text": "{{ content }}"}, {"label": "{{ label }}", "text": "{{ content }}"}]}},
      {"id": "UC-03", "name": "{{ continued_value_use_case }}", "detail": "{{ trigger_support_result }}", "kind": "持续价值 · 主路径", "example": {"type": "{{ type }}", "title": "{{ example_title }}", "summary": "{{ example_summary }}", "proof": "{{ evidence_boundary }}", "items": [{"label": "{{ label }}", "text": "{{ content }}"}, {"label": "{{ label }}", "text": "{{ content }}"}, {"label": "{{ label }}", "text": "{{ content }}"}]}},
      {"id": "UC-B01", "name": "{{ boundary_or_recovery_use_case }}", "detail": "{{ failure_handling_and_recovery }}", "kind": "边界条件 · 恢复路径", "boundary": true, "example": {"type": "{{ type }}", "title": "{{ example_title }}", "summary": "{{ example_summary }}", "proof": "{{ evidence_boundary }}", "items": [{"label": "{{ label }}", "text": "{{ content }}"}, {"label": "{{ label }}", "text": "{{ content }}"}, {"label": "{{ label }}", "text": "{{ content }}"}]}}
    ],
    "capabilities": [
      {"id": "CAP-01", "name": "{{ application_capability_1 }}", "business_result": "{{ user_or_business_result_that_must_hold }}", "source_use_cases": ["UC-01"], "primary_type": "{{ one_of_T1_to_T8 }}", "supporting_types": ["{{ optional_supporting_type }}"], "design_fields": [{"name": "{{ primary_template_field_1 }}", "value": "{{ design_summary_1 }}"}, {"name": "{{ primary_template_field_2 }}", "value": "{{ design_summary_2 }}"}], "boundary": "{{ failure_stop_or_safety_boundary }}"},
      {"id": "CAP-02", "name": "{{ application_capability_2 }}", "business_result": "{{ result }}", "source_use_cases": ["UC-02"], "primary_type": "{{ one_of_T1_to_T8 }}", "supporting_types": [], "design_fields": [{"name": "{{ field_name }}", "value": "{{ field_value }}"}], "boundary": "{{ boundary }}"},
      {"id": "CAP-03", "name": "{{ application_capability_3 }}", "business_result": "{{ result }}", "source_use_cases": ["UC-03"], "primary_type": "{{ one_of_T1_to_T8 }}", "supporting_types": [], "design_fields": [{"name": "{{ field_name }}", "value": "{{ field_value }}"}], "boundary": "{{ boundary }}"},
      {"id": "CAP-04", "name": "{{ application_capability_4 }}", "business_result": "{{ result }}", "source_use_cases": ["UC-B01"], "primary_type": "{{ one_of_T1_to_T8 }}", "supporting_types": [], "design_fields": [{"name": "{{ field_name }}", "value": "{{ field_value }}"}], "boundary": "{{ boundary }}"},
      {"id": "CAP-05", "name": "{{ application_capability_5 }}", "business_result": "{{ result }}", "source_use_cases": ["UC-02", "UC-03"], "primary_type": "{{ one_of_T1_to_T8 }}", "supporting_types": [], "design_fields": [{"name": "{{ field_name }}", "value": "{{ field_value }}"}], "boundary": "{{ boundary }}"}
    ],
    "excluded_capability": "{{ explicitly_excluded_capability }}"
  },
  "demo": {
    "gt_case_total": {{ ground_truth_case_total }},
    "gt_atomic_total": {{ ground_truth_atomic_total }},
    "gt_version": "{{ ground_truth_version }}",
    "gt_status": "{{ design_static_component_or_dynamic_evidence_status }}",
    "gt_note": "{{ how_correctness_is_judged }}",
    "gt_page_size": 4,
    "gt_cases": [
      {"id": "{{ case_id }}", "case": "{{ what_is_tested }}", "precondition": "{{ precondition }}", "trigger": "{{ user_or_task_trigger }}", "expected": "{{ dialogue_or_expected_output }}", "criteria": "{{ differentiated_pass_fail_rule }}", "trace_state": "{{ trace_state_and_side_effect_evidence }}"}
    ],
    "common_rules": ["{{ common_rule_1 }}", "{{ common_rule_2 }}", "{{ non_compensable_red_line }}"],
    "coverage": [
      {"count": "{{ count }}", "kind": "主路径", "sample": "{{ coverage_sample }}"},
      {"count": "{{ count }}", "kind": "歧义 / 缺失", "sample": "{{ coverage_sample }}"},
      {"count": "{{ count }}", "kind": "失败 / 部分成功", "sample": "{{ coverage_sample }}"},
      {"count": "{{ count }}", "kind": "权限 / 安全", "sample": "{{ coverage_sample }}"},
      {"count": "{{ count }}", "kind": "暂停 / 退出", "sample": "{{ coverage_sample }}"}
    ],
    "coverage_note": "{{ why_coverage_is_complete }}",
    "evidence_boundary": "{{ what_is_and_is_not_proven }}",
    "mode": "{{ live_demo_or_record_replay }}",
    "demo_script": ["{{ step_1 }}", "{{ step_2 }}", "{{ step_3 }}", "{{ step_4 }}"],
    "app_square": {
      "app_name": "{{ actual_app_name }}",
      "version": "{{ actual_version }}",
      "status": "{{ actual_status }}",
      "entry": "{{ actual_entry }}",
      "how_to_try": "{{ actual_try_path }}"
    }
  },
  "detect": {
    "optional": true,
    "evaluation_type": "独立评测",
    "decision_question": "{{ decision_supported_by_evaluation }}",
    "scale": "{{ scale_unverifiable_and_red_line_rule }}",
    "use_case_evaluations": [
      {"use_case_id": "UC-01", "use_case_name": "{{ use_case_name }}", "decision": "{{ decision_for_this_use_case }}", "dimensions": [{"name": "{{ dimension }}", "focus": "{{ what_to_observe }}", "pass_rule": "{{ pass_rule }}"}, {"name": "{{ dimension }}", "focus": "{{ what_to_observe }}", "pass_rule": "{{ pass_rule }}"}]},
      {"use_case_id": "UC-02", "use_case_name": "{{ use_case_name }}", "decision": "{{ decision_for_this_use_case }}", "dimensions": [{"name": "{{ dimension }}", "focus": "{{ what_to_observe }}", "pass_rule": "{{ pass_rule }}"}, {"name": "{{ dimension }}", "focus": "{{ what_to_observe }}", "pass_rule": "{{ pass_rule }}"}]},
      {"use_case_id": "UC-03", "use_case_name": "{{ use_case_name }}", "decision": "{{ decision_for_this_use_case }}", "dimensions": [{"name": "{{ dimension }}", "focus": "{{ what_to_observe }}", "pass_rule": "{{ pass_rule }}"}, {"name": "{{ dimension }}", "focus": "{{ what_to_observe }}", "pass_rule": "{{ pass_rule }}"}]},
      {"use_case_id": "UC-B01", "use_case_name": "{{ use_case_name }}", "decision": "{{ decision_for_this_use_case }}", "dimensions": [{"name": "{{ dimension }}", "focus": "{{ what_to_observe }}", "pass_rule": "{{ pass_rule }}"}, {"name": "{{ dimension }}", "focus": "{{ what_to_observe }}", "pass_rule": "{{ pass_rule }}"}]}
    ],
    "dataset": [
      {"value": "{{ number }}", "label": "评测集", "note": "{{ split }}"},
      {"value": "{{ number }}", "label": "唯一 Case", "note": "{{ source_and_snapshot }}"},
      {"value": "{{ number }}", "label": "执行方式", "note": "{{ run_modes }}"}
    ],
    "per_case": "{{ ground_truth_rubric_evidence_and_scoring }}",
    "engine": ["执行", "冻结证据", "确定性检查", "评分引擎", "高风险人审", "聚合"],
    "engine_note": "{{ threshold_version_and_human_review_route }}"
  },
  "close": {
    "shown": ["{{ proven_1 }}", "{{ proven_2 }}", "{{ proven_3 }}"],
    "unproven": ["{{ unproven_1 }}", "{{ unproven_2 }}", "{{ unproven_3 }}"],
    "final_line": "{{ final_value_and_evidence_boundary }}",
    "action": "{{ how_audience_can_try }}"
  }
}
