---
name: aipm-course-qa
description: 当学员询问 AIPM 课程概念、术语、课堂观点、两个方法或课次的差异，或要求根据课程正文解释问题时使用。只依据已发布的课程知识和命中小节回答。不代替课程导航、完整学习流程、作业点评或真实 六阶推进法 项目推进。
---

# AIPM 课程问答

这是“根据课程回答问题”。先用一两句人话给结论，再说结论来自哪一课、哪一小节，最后说哪些情况不适用。只信已发布的课程正文，不用模型记忆猜答案。

## 运行合同

- 课次不明或用户给出课堂问题时，调用 `$aipm-course-wiki` 先找课次和小节。
- 导航 Skill 会根据 `knowledge/course/qa-route-index.json`、`knowledge/course/registry.yaml` 和 `knowledge/course/section-index.json` 返回课程定位卡（CourseLocator）。
- 读 `references/answer-contract.md`；多来源时读 `references/source-resolution.md`；用户明确要求保存时才读 `references/learning-write-boundary.md`。
- 运行时委派数为 0（`runtime delegation: 0`）。不调用子代理，也不允许多层委派。

## 回答流程

1. 定位唯一课次单元（unit）和 1–3 个小节（section）。352 条已登记问题必须使用问答路由（QA route）。
2. 如果导航返回“知识未就绪”（`knowledge_not_ready`），立即停止。不用其他知识域或模型记忆补答案。
3. 先读权威正文（canonical body）。需要现场语境时，再读真实课堂记录（`classroom_real`）。预测问答（`teaching_predicted`）只能补充，且必须明说它不是真实课堂提问。
4. 方法定义可用方法编号（`method_id`）校对。但方法库（Methodology）不能反推课堂原话，案例库（Cases）也不能冒充课程正文。
5. 回答顺序是：一句话结论 → 人话解释 → 课程依据 → 边界或易混点 → 可选下一步。
6. 回答依据只分四级：直接有据（`grounded`）、有课堂语境（`contextual`）、只能补充（`supplemental`）、尚无法回答（`unresolved`）。证据冲突、未发布或不足时，降级并说明缺口。
7. 用户明确说“保存”后，先展示拟写摘要、相对路径和变更清单。再次确认后，由 `scripts/state/commit_state.py` 在一次不可拆分的记忆事务中写入并读回。

## W6S1 权威与边界

- 四源顺序是 `owner_article → final_script → owner_visual_companion → classroom_real`，真实问答范围是 QA01–QA09。
- 只覆盖评测标准、题集（Dataset）、单题（Case）、标准答案（GT）、执行和未打分证据。终点是“等待评分”（`evaluation_status=pending`）。
- “执行完成不等于评测通过”。分数、通过/失败（Pass/Fail）、失败案例（Bad Case）汇总和发布建议属于 W6S2。

## W6S2 权威与边界

- 来源顺序是 `owner_article → classroom_real → teaching_predicted`；真实课堂问答是 Q1–Q21，预测问答必须明确标记为补充。
- 覆盖评分合同、Grader、Rubric、校准、人审、有效结果、报告、Bad Case 和发布建议。
- 建议不等于批准；课程解释和 Workspace 都不得自动发布，只有有权责任人的独立批准才能授权发布动作。

## W7S1 双路线合同

- 来源顺序是 `illustrated_blog → owner_article → course_wiki → macos_native_tutorial / windows_docker_tutorial / macos_docker_tutorial → teaching_predicted`。
- 课堂主讲 macOS 原生路线；Windows 与希望快速复现环境的 Mac 学员使用 Docker 路线。
- PowerShell 原生/WSL2 是已废弃路线。即使旧问法命中，也要明确给出当前 Docker 路线，不能把旧教程当回退方案。
- 同机多 Workspace 必须一份 Workspace 对应一个独立飞书应用和 App ID；Mac 原生共享 `USER_DIR/CODEX_HOME`，只证明路由，不冒充租户隔离。
- Docker `ready` 只表示 `/readyz` 可访问；最终仍要用飞书真实问答核对身份、方法和 Workspace 路径。

## 输出、路由与写入

- 普通回答零写入；保存时先读 `assets/templates/manifest.yaml`，可靠答案用 `qa-record`，证据不足用 `unresolved-question`。
- 写入限于 `$USER_DIR/learning/units/{course_unit_id}/qa.md` 及 Learning index/state；不读或写 `$USER_DIR/projects/`。
- 只问“在哪讲”转 Wiki；要学习/练习/作业反馈转 Learning Mode；要真实项目则只形成学习域候选交接，再转 `$six-d-project`。
- 已发布课程知识只能解释课程。项目结果验收门槛禁止写入，对应机器策略值是 `forbidden`。不得生成项目产物或改变产品管理验收门槛（PM Gate）。
