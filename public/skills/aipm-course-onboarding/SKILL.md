---
name: aipm-course-onboarding
description: 当用户第一次使用 AIPM 课程助手、不知道能做什么、想定一个学习目标和节奏、选第一课，或恢复上次入口时使用。只建立使用偏好和课程学习记忆（Course Learning Memory）。不创建项目，不收集项目资料，不推进 六阶推进法 项目阶段。
---

# AIPM 课程入门

这是“第一次怎么开始”。只问开课必需的少量信息：想学什么、从哪里开始、要不要记住偏好。入门建档（onboarding）不是项目建档，也可以不保存任何内容，直接试用。

## 运行合同

- 读 `references/onboarding-contract.md` 和 `references/privacy-and-consent.md`。
- 已完成课程入门建档时，只补缺口或直接转到下一步，不重复建档。
- 课程入口只从 `knowledge/course/registry.yaml` 获取已发布单元；本 Skill 不读课程正文。
- 运行时委派数为 0（`runtime delegation: 0`）。也就是不调用子代理，也不允许多层委派。

## 意图路由

- 快速问答（`quick_qa`）：不建档，直接转 `$aipm-course-qa`。
- 浏览课程（`browse_course`）：不建档，直接转 `$aipm-course-wiki`。
- 开始或继续学习（`start_learning / resume_learning`）：完成最小入门建档后，转 `$aipm-learning-mode`。
- 真实项目请求（`project_request`）：立即停止课程建档，转 `$six-d-project`。项目建档由它重新收集和确认。

## 流程

1. 用三种能力介绍助手：找课程、回答课程问题、进入学习模式。
2. 判断上述五种意图。`quick_qa` 和 `browse_course` 不能被 onboarding 阻断。
3. 学习模式最多两轮只补必要信息：想解决的问题、当前基础、可用节奏、解释偏好。不要求真实项目资料。
4. 给出建档预览，分开用户事实、AI 建议与未知字段；说明相对目标路径和用途，提供“修改 / 确认 / 不保存”。
5. 用户明确确认后，再读 `assets/templates/manifest.yaml`。生成运行偏好和课程学习的变更清单。
6. 由 `scripts/state/commit_state.py` 用一次不可拆分的记忆事务（Memory transaction）写入，再读回核对。
7. 只初始化 `profile/onboarding/workspace-entry.md`、`learning/onboarding/*`、`learning/state.json`、`learning/index.md` 和必要的“上次学到哪里”指针。然后转到目标课程 Skill。

## 隐私与反向边界

- 必填仅限当前意图；姓名、公司、职位、联系方式、真实项目都不是课程使用前置。
- 未确认字段不得持久化；AI 建议的学习路径不得写成用户目标。用户拒绝保存时 UserDir 零变化。
- 不创建或读取 `projects/registry.json`、项目目录、project.md、stage-index 或阶段产物。
- 已发布课程知识（Course Knowledge）只能解释课程。项目结果验收门槛（Project result gate）禁止写入，对应机器策略值是 `forbidden`。完成课程入门不代表项目已开始。
- 不执行课程问答正文、作业点评、项目诊断、外部动作或部署。
