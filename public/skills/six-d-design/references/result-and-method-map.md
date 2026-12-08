# 设计 结果与方法路由

## 目录

1. 稳定方法 ID
2. 产物装配顺序
3. 选择规则

## 稳定方法 ID

| ID | 结果问题 | 可选方法族 |
|---|---|---|
| `six-stage.design.3_1` | 哪些用户场景和路径必须成立？ | User Story、Journey、HTA、Key Flow、Use Case |
| `six-stage.design.3_2` | 用什么产品形态和技术假设承载？ | 形态地图、最小 POC、Workflow before Agent |
| `six-stage.design.3_3` | 输入、输出、行为和边界怎样写清？ | I/O 四问、CUI、Prompt Controls、状态/审批/终止 |
| `six-stage.design.3_4` | 用户体验怎样被观察和验证？ | Journey vs Flow、Voice/Tone、Wireflow、HTML 行为原型 |
| `six-stage.design.3_5` | 产品层面怎样判断做对？ | Use Case 三支柱、顶层指标、诊断指标 |
| `six-stage.design.3_6` | Agentic 能力怎样拆而不失控？ | 能力规格、Skill/SOP、记忆权限、automation 合同 |
| `six-stage.design.3_7` | 规格怎样装配并通过多视角 Review？ | 工程/业务/用户视角、PRD 装配与一致性 Gate |

## 产物装配顺序

优先按“设计 输入与变更协议 → 形态 → Journey → 任务事实 → Flow → Use Case/I/O → CUI/状态 → 能力 → 指标 → 原型 → PRD”建立追溯。若已有成熟规格，直接从缺口进入并回查上游一致性，不机械重做。

## 选择规则

只选择能让行为更可实现或更可验证的方法。每增加一个能力、状态或工具，都必须能追溯到 P0 Use Case；追溯不到时删除或回到 收敛 重新确认范围。

任何变化若改变 P0、范围、数据用途、主动性、人工交接、权限或红线，不得由 设计 静默吸收；记录影响并重开 收敛。文案、布局或不改变产品承诺的细化可留在 设计 内迭代。
