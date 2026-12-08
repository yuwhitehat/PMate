---
name: aipm-course-wiki
description: 当用户想浏览 AIPM 课程目录、找某课或主题在哪讲、查看课程是否发布、定位图文正文或课堂问答来源，或不知道该读哪一节时使用。只在已发布课程知识中做只读导航。不回答需要综合推理的课程问题，也不写学习或项目记忆。
---

# AIPM 课程导航

这是课程目录，不是答题老师。用户问“这个主题在哪里讲”时，先告诉他建议看哪一课、哪一小节，再给可复查的来源和已发布范围。

## 运行合同

- 以 Workspace 根目录为基准，只读 `knowledge/course/registry.yaml`、`course-progress.yaml`、`qa-route-index.json`、`mappings/*.yaml`、`units/*/manifest.yaml`、`section-index.json` 与其宣告的正文。
- 先从运行清单读取 Skill 根目录。执行 `SKILL_ROOT="${AIPM_SKILL_ROOT:-.agents/skills}" python3 "$SKILL_ROOT/aipm-course-wiki/scripts/route_course.py" --knowledge-root knowledge/course --query "<question>"` 做有界定位；小炮 Profile 会把 `AIPM_SKILL_ROOT` 设为 `.codex/skills`。
- 读 `references/course-lookup-contract.md` 和 `references/course-runtime-knowledge.md`；来源冲突时再读 `references/source-authority.md`。
- 只有用户明确问案例、方法出处或真实项目时，才读 `references/domain-routing.md` 并转交对应域。
- 运行时委派数为 0（`runtime delegation: 0`）。不调用子代理，也不允许多层委派。

## 流程

1. 至少获得主题、术语、课次、学习目标或课堂表达意图之一。
2. 先查课程目录，再查小节。最后用文件指纹（hash）确认内容没有被悄悄改掉。
3. 技术上要同时核对总目录（registry）、课程进度（progress）、问答路由索引、课次清单、映射表、小节索引和 hash。任何一项缺失或冲突，就返回“知识未就绪”（`knowledge_not_ready`）。
4. 不扫描课程生产目录、旧课程 Wiki 树或模型记忆补洞。
5. 问题命中 352 条问答路由时，“已解决”（`resolved`）只返回登记的 1–3 个小节。“知识未就绪”返回空小节，禁止换一种方法猜答案（fallback）。
6. 未命中登记问题时，再用 39 组主题说法和关键词定位。如果候选项会改变答案，只问一个最必要的澄清问题。
7. 只读小节索引（section index）声明的 1–3 个小节，不加载整门课或整个课次。
8. W6S1 额外校验主责正文、最终讲稿、主责视觉说明、真实课堂记录、QA01–QA09 和 hash。这些来源的机器名依次是 `owner_article → final_script → owner_visual_companion → classroom_real`。原始语音转写（ASR）不进入快速路由。
9. W6S2 额外校验 Owner 图文正文、21 条真实课堂问答、至少 10 条预测问答和 hash；预测问答不得冒充课堂原话。
10. W7S1 额外执行 **W7S1 双路线合同**：图文技术博客优先于旧讲稿；本机运行只路由到 macOS 原生课堂路线或 Windows/macOS Docker 路线。PowerShell 原生/WSL2 是已废弃路线，不得作为当前教程或故障回退答案。
11. 返回课程定位卡（`CourseLocator`）。它要说清课次、状态、主题、来源版本、小节、相关理由、不确定之处和下一步。
12. 只找资料就结束。要解释转 `$aipm-course-qa`，要学习转 `$aipm-learning-mode`。

## 输出与边界

- 生成结构化定位前读 `assets/templates/manifest.yaml`，只用 `course-locator`。
- 只有“已发布”（`published`）才能作为当前课程依据。“仅供研究”（`research_only`）只返回状态和缺口，不生成正文结论。
- 默认零写入，不读 `$USER_DIR/projects/`，不创建 pending confirmation。
- 已发布课程知识只能解释课程。项目结果验收门槛禁止写入，对应机器策略值是 `forbidden`。课程发布状态不能改变产品管理能力状态（PM capability）。
- 不回答作业、不做项目决策、不执行外部动作。
