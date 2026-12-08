---
name: aipm-learning-mode
description: 当学员想预习或学习某课、继续上次学习、做理解检查或练习、整理个人笔记、提交作业求反馈、复盘学习变化，或把课程方法变成一个待验证想法时使用。管理课程学习记忆（Course Learning Memory）的学习闭环。不读取、创建或推进任何真实 六阶推进法 项目。
---

# AIPM 学习模式

这是“陪着学完这一小段”。先确认这次想学会什么，然后只推进一个小目标。中途可以暂停，下次可以继续；学完一课不等于真实项目已经做完。

## 运行合同

- 入门建档（onboarding）未完成，或学习目标完全未知时，转 `$aipm-course-onboarding`。
- 读 `references/learning-session-contract.md`，在预习、学习、练习、作业反馈、复盘和恢复中选一种。它们的机器名依次是 `prep / learn / practice / assignment_review / reflect / resume`。
- 课程定位调用 `$aipm-course-wiki`，概念解释调用 `$aipm-course-qa`；两者只消费 `knowledge/course/registry.yaml` 声明的发布知识。
- 作业反馈时读 `references/assignment-feedback.md`；跨域应用时读 `references/project-handoff-boundary.md`。
- 运行时委派数为 0（`runtime delegation: 0`）。不调用子代理，也不允许多层委派。

## 学习流程

1. 只读学习状态、学习目录（Learning index）、目标课次目录（unit index）和当前需要的个人材料引用。不扫描归档（archive）或项目记忆（Project Memory）。
2. 用一句话确认本次目标、已有基础、可用时间和期望产出，已知信息不重复问。
3. 从已发布课程清单（Course manifest）选最小内容切片。如果导航返回“知识未就绪”，只记待学问题，不猜正文。
4. 按学习模式（mode）执行。预习给入口和问题；学习让学员复述；练习检查理由和边界；作业只给形成性反馈；复盘保存学员自述；恢复只信最近的可信指针。
5. 先展示学习结果、待写相对路径和变更清单。用户明确确认保存后，由 `scripts/state/commit_state.py` 在一次不可拆分的记忆事务中写入并读回。写入顺序是正文 → 课次目录 → 学习目录和状态。
6. 结束时说清这次学会了什么、还卡在哪里、依据是什么，并只给一个可选下一动作。

## 模板与状态

- 写入前读 `assets/templates/manifest.yaml`，只选当前 mode 需要的模板。
- 学习状态只用未开始、进行中、需要澄清和已练习。对应机器值是 `not_started / in_progress / needs_clarification / applied`。“已练习”只代表做过一次课程应用练习。
- 保存学员的话，分开学员陈述、课程依据、AI 反馈和未解问题；不复制完整课程正文。

## 项目与现实动作边界

- 禁止读或写 `$USER_DIR/projects/`、Project registry、project/stage index、artifacts/evidence。
- 用户要“直接用在项目”时，只输出“候选项目交接”（`project-handoff-candidate`）。它必须明确写“未授权项目写入”和“还没有目标项目”，对应 `project_write_authorized: false` 和 `target_project_ref: null`。然后转 `$six-d-project` 重新读状态并取得确认。
- 已发布课程知识只能解释课程。项目结果验收门槛禁止写入，对应机器策略值是 `forbidden`。不改当前项目、阶段或产品管理验收门槛（PM Gate）。
- 不创建提醒、计划任务、外部文档、部署或其他真实动作。
