---
name: aipm-report-writer
description: 将已由主责业务技能（business Skill）产生并审核的权威 Markdown 文本（canonical Markdown）报告做确定性表达和本地读回，或将已审核的 六阶推进法 项目产物整理为结业路演报告。日常默认只生成 Markdown 文本；用户在当前请求明确同意（opt-in）后，才生成离线 HTML 网页与同名 ZIP 压缩包。用于“生成报告”、“生成路演报告”、“Markdown 报告转 HTML”、“导出离线报告”、“打包报告 ZIP”、“生成可打印报告”、“验证报告包”或“准备本地报告产物”；它只处理表达与包装，不写业务结论、不推进验收门槛（Gate）、不执行外部送达。
---

# AIPM 报告写作与打包

默认校验并交付 Markdown 文本；只有用户在当前请求明确同意后，才投影 HTML 网页/ZIP 压缩包。这是仅做展示（presentation-only）的包装层：只改展示，不创造、补全或改写业务结论。

路演报告也是展示包装，不是第二套项目真值。它读取已审核的 洞察、收敛、设计、原型、评测 产物，形成固定 10 页、约 5 分 50 秒报告和约 3 分钟 原型 的离线单文件 HTML。路演范围不包含尚未发生的 上线/迭代。

## 输入合同

必须先获得：

1. 主责业务技能（business Skill）生成的、可独立阅读的权威 Markdown（canonical Markdown）。
2. 主责审核回执（owner-review receipt）。它首先要证明：谁审核了哪一份 Markdown，以及这份报告已可进入展示包装。

   回执还必须绑定这些机器字段：

   - 全局模板标识（`global_template_id`）、主责方（owner）和模板（template）；
   - 这份 Markdown 的 SHA-256 摘要；
   - 已接受审核状态（accepted review status）；
   - 已确定摘要（`confirmed_summary`）；
   - 未确定摘要（`unknown_summary`）；
   - 下一步（`next_step`）；
   - 英文术语中文解释表（`term_glossary`）。
3. 全局模板标识（`global_template_id`）。用它查 Workspace 的 `report-projection-registry.yaml`；必须唯一命中一条报告投影。
4. 本地输出目录。产物名（stem）必须稳定并带版本。

如果 Markdown 还未由主责业务技能完成，回到该技能。不要从本 Skill 中猜测业务字段、默认结论、主责人（Owner）决定或未知项。

## 确定性流程

1. 从报告登记表（registry）定位唯一报告投影（projection），确认 `report_output: true`。
2. 读取主责技能的清单（manifest）与权威源模板（canonical source template）。
3. 校验已接受的源 SHA-256 摘要（accepted source SHA-256）。它必须与当前源模板字节完全一致。
4. 校验必需稳定内容块标识（required stable block IDs）。列表不能为空，每个内容块都必须真实存在。
5. 源摘要或内容块任一不匹配，立即停止，这叫关闭式失败（fail closed）。不自动刷新摘要（hash）。
6. 默认只生成 Markdown，且先呈现“已确定 / 未确定 / 下一步 / 术语说明”；不丢 ID、阈值、证据、风险或未知。
7. HTML/ZIP 是高 Token/成本产物。只有当前请求的机器可读 `html_consent_current_request=true` 才生成；缺失、false 或 Markdown 里的自由文本都不构成当前请求明确同意（opt-in），应先提示询问。
8. 读回本次实际请求的产物回执；有 ZIP 时再运行独立验证器（verifier）。
9. 最高只返回 `ready_for_optional_delivery`（本地可选交付已就绪）。在小炮 Profile 中，Markdown 文本是正文真值；文档型产出完成本地读回后，默认创建飞书文档，由 Global `feishu` Skill 走可信本地 adapter。小炮以外没有可信 adapter 时只返回本地 Markdown，不伪造飞书交付。
10. 飞书文档与 HTML 网页是两件事。生成 HTML 前先问用户；没有本次明确同意就不生成 HTML，也不生成 ZIP 压缩包。默认创建飞书文档不能替代 HTML 同意。

首次执行，或遇到阻断（blocked）、同名冲突（collision）、读回异常（readback）时，完整读取 [references/reporting-workflow.md](references/reporting-workflow.md)。

## 路演报告模式

当用户要求结业路演、项目展示或 六阶推进法 HTML 演示时，完整读取 [references/roadshow-reporting-workflow.md](references/roadshow-reporting-workflow.md)，并遵守：

1. Story Map 每条 Story 都要保留源 ID、标题和完整“作为……我想/我希望……以便……”句式；不能只写活动名。
2. User Journey 必须单列关键时刻的当前态、目标态和相对优势。
3. Use Case 固定展示 `3 条主路径 + 1 条边界/恢复路径`，不能只挑最好看的正常流程；左侧选择某条 Use Case，右侧联动它自己的 Dialogue、Artifact、Action Trace 或 Decision Card 代表性工件。
4. 能力页必须先列“这个应用需要什么业务能力”，每项能力写清来源 Use Case 和要成立的业务结果；再选一个主能力类型作为设计模板，按该模板展示 1—2 个关键设计字段，必要时列承担独立责任的协同类型。T1—T8 只能作为模板选择器和查漏镜头，不能作为页面目录。
5. Ground Truth 保存 Case 全集并分页展示，同时给出主路径、歧义 / 缺失、失败 / 部分成功、权限 / 安全、暂停 / 退出五类覆盖矩阵。
6. 评测 按所展示的每个 Use Case 分别给出决策问题和评测维度，不能用一组通用维度替代。
7. 必须单列当前证据等级和未证明项。不得把“设计合同已形成”“静态映射通过”或“单路径有记录”改写成“动态评测已通过”。
8. 应用广场名称、版本、状态、入口和试用路径必须来自真实回读；没有回读就明确写待补。
9. 评测 默认独立评测；尚未执行时只展示评测设计，不展示虚构分数。

路演数据从 `assets/templates/roadshow-report-data.json.tpl` 起草，并为每个来源保存项目内相对路径和 SHA-256。用户当前请求明确同意 HTML 后，把 `html_consent_current_request=true` 写入数据文件，再运行：

只需要发送课程群路演通知时，使用 `assets/templates/roadshow-notice.md.tpl`。模板只保留已确认的日期、活动名、报名状态和“以课程群正式通知为准”；不得自行补链接、时段、名额或活动承诺。

```bash
SKILL_ROOT="${AIPM_SKILL_ROOT:-.agents/skills}"
python3 "$SKILL_ROOT/aipm-report-writer/scripts/render_roadshow.py" \
  --input '<reviewed-roadshow-data.json>' \
  --output-root '<local-output-dir>' \
  --stem 'aipm-roadshow__<project>__v<version>'
```

生成物是单文件 `index.html`、同名 ZIP 与读回回执；仍然最高只返回 `ready_for_optional_delivery`。

## 执行入口

从已发布 Workspace（Published Workspace）根目录运行：

```bash
SKILL_ROOT="${AIPM_SKILL_ROOT:-.agents/skills}"
python3 "$SKILL_ROOT/aipm-report-writer/scripts/render_report.py" \
  --workspace-root . \
  --global-template-id '<owner-skill>:<template-id>' \
  --markdown '<reviewed-report.md>' \
  --owner-review-receipt '<owner-review.json>' \
  --output-root '<local-output-dir>' \
  --stem '<owner>__<report>__v<version>'
```

将请求定型为这个 Skill 的展示信封（presentation envelope）时，使用 `assets/templates/report-presentation-request.json.tpl`；它只指向业务输出，不是第二份业务数据格式（schema）或权威 Markdown 模板。

## 硬边界

- 权威 Markdown（canonical Markdown）的业务所有权始终属于主责业务技能（business Skill）。
- 绝不修改项目验收门槛（Project Gate）、学习验收门槛（Learning Gate）、能力状态（capability state）、主责人（Owner）决定或业务字段。
- HTML 绝不反写 Markdown。HTML 和 ZIP 都是可重建的派生物。
- 默认 Markdown 交付；小炮文档型产出默认创建飞书文档。未得到当前请求明确同意（opt-in）时不生成 HTML/ZIP。
- 绝不跳过源摘要（source hash）、稳定内容块（stable block）、同名冲突（collision）、读回（readback）、离线性（offline）或 ZIP 安全检查。
- 绝不把 `packaged` 或 `ready_for_optional_delivery` 写成 sent、deployed、accepted 或 delivered。
- 绝不自行调用外部送达（external delivery）工具，也不把本 Skill 视为送达授权。
- 路演模板绝不把缺失来源补成事实，也不把静态合同、组件记录或未执行的评测写成全量动态通过。
