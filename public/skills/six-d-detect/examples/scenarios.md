# 场景示例

## PM AI 助手

从 原型 的核心 Use Case、Atomic Case 与 GT 建一个产品主评测集；冻结 Workspace/模型/Skill/Tool 的 SUT Snapshot，选适合的引擎执行，输出未评分证据。不要直接复用实训项目的阈值或发布结论。

## 独一无二的 TA

用它理解 9 个产品 Use Case、17 个评测集、241 条 Case 如何组织，以及 `185 runnable / 47 conditional / 9 blocked` 的 readiness 披露。这个数字只说明案例数据集的实例状态，不是所有项目的推荐规模，更不是产品通过率。

## 高后果外部动作

对发消息、删除、交易或真实用户数据默认使用隔离环境、Fixture 或 mock。即使 Run 证据完整，本 Skill 仍只交付 `evaluation_status=pending`；任何真实动作和发布决策都需要独立授权与后续 Gate。

