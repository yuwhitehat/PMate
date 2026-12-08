# 原型 平面与证据合同

## 四个平面

| 平面 | 放什么 | 不放什么 |
|---|---|---|
| Runtime Input | 设计 版本、Use Case、约束、Fixture、权限 | 评分答案和运行后结论 |
| Eval Control | GT/Oracle、Journey、Rubric、holdout | 被测应用运行知识 |
| Build | 当前纵向链的 Workspace/能力装配 | 全平台实现和无关能力 |
| Evidence | 真实运行回复、轨迹、状态、副作用、用户反应 | 推测、补写或静态设计 |

## 五观察面

- Result：用户目标是否完成，用户是否理解并能继续；
- Dialogue：用户看见的回复、澄清、确认和限制；
- Trace：模型、Skill、Tool、Subagent 和执行路径发生什么；
- State：可信对象、版本和状态前后怎样变化；
- Real-world Action：消息、写入、交易等外部动作是否真实发生并可回读。

某个面不可见时写 `not_evaluated`，不要从回复推断状态或副作用。

## 结果状态

原型 Trial 可记录 `observed_match / observed_gap / blocked / not_evaluated`，用于构建迭代。若项目沿用 Pass/Fail 词汇，必须显式标记为 provisional。Blocked 表示前提/权限/环境阻断；Not Evaluated 表示本轮没有观察。两者都不能算通过，且都不能把 `evaluation_status` 改为正式通过。

## 四条状态轴

- `execution_status`：这次 Trial 跑到哪里；
- `evidence_completeness`：必需观察证据是否齐全；
- `operation_outcome`：每个具体外部动作的权威终态，允许 `unknown`；
- `evaluation_status`：是否已进入正式评分；原型 交接时保持 `pending`。

运行完成、证据完整、操作成功和正式评测通过是四种不同判断。

## 最小责任层

优先修真正导致差异的最小层；不要用不断加 Prompt 补丁掩盖 Knowledge、Memory、Tool、State、Permission 或 Evaluation Contract 问题。

修复后固定可固定的 GT、Rule、Fixture 和 Input，只替换受影响的 Application/SUT 版本；重跑原 Case、只改变一个关键条件的相邻变体和核心旅程。旧快照与旧证据保持不可变。
