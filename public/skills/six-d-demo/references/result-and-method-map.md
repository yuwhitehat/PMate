# 原型 结果与方法路由

## 目录

1. 稳定方法 ID
2. 原型 四环
3. 选择规则

## 稳定方法 ID

| ID | 结果问题 | 可选方法族 |
|---|---|---|
| `six-stage.demo.4_1` | 怎样事先定义可判定的正确行为？ | Case/GT 分权、Oracle、Journey、Rubric、五观察面 |
| `six-stage.demo.4_2` | 当前只证明功能成立，还是接近生产可用？ | Function 原型 vs Production 原型 分层 |
| `six-stage.demo.4_3` | 怎样装成最小可运行产品闭环？ | Workspace、Knowledge、Memory、Tool、Skill、Subagent、Script/Schedule |
| `six-stage.demo.4_4` | 真实用户和系统运行中发生了什么？ | 受控 Trial、可用性观察、全轨迹证据 |
| `six-stage.demo.4_5` | 失败该改哪里，下一步是什么？ | Bad Case、最小责任层、回归、Continue/Revise/Pivot/Stop |

## 原型 四环

重复执行：定义标准 → 构建最小闭环 → 真实测试取证 → 修复/决策。四环是迭代循环，不是四份固定文档。

进入 评测 时交出四包：真实问题与用户证据、产品目标与底线、可检查的行为设计、明确候选版本与证据等级。原型 不提前产生正式评分、通过率或上线决定。

## 选择规则

已有 GT 时不重写标准，先检查是否能判定当前 Use Case。已有 Workspace 时不重建目录，先确认最小纵向链和证据缺口。真实结果充分时直接交接；目录和模块数量不是 Gate。
