# 评测 结果与方法路由

| 方法 ID | 要回答的问题 | Canonical 输出 |
|---|---|---|
| `six-stage.detect.5_1` | 评谁、为何评、什么叫做好？ | `evaluation-brief` |
| `six-stage.detect.5_2` | 题怎样组织且可追溯？ | `dataset-plan` |
| `six-stage.detect.5_3` | 怎样安全执行并留下未评分证据？ | `run-plan`、`pending-result`、`unscored-evidence-handoff` |
| `six-stage.detect.5_4` | 怎样逐项评分、校准并得到当前有效分？ | `scoring-record-*` |
| `six-stage.detect.5_5` | 怎样汇总、归因并形成有边界的决策建议？ | `evaluation-conclusion-*` |

装配顺序：Evaluation Brief → Dataset Snapshot → Run Plan → Run Evidence → Unscored Evidence Handoff → Scoring Record → Review Queue → Valid Result Set → Evaluation Conclusion。

已有等价产物时先做字段映射和缺口检查，不机械重写。任何版本或证据链断裂都要显式降级，不用模型记忆补洞。

