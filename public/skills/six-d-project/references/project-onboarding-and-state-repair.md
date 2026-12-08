# Project onboarding 与历史状态修复

## Project intake

把项目建档当作 `six-d-project` 的一个 mode，不建立独立课程式入口。最小输入只有项目对象、触发场景、目标结果、边界、材料、事实/假设/未知项和 Owner。写入前展示 project ID、目录和文件清单；确认后用一个 Core transaction 创建 registry、intake、project.md 和六阶段最小 index。创建成功只表示项目壳可用，不表示 洞察 通过。

取消时零写入。重名、重复请求或并发创建时先读 registry 和幂等键；已有同一 transaction 的成功结果时返回读回，不重复创建。部分失败、锁冲突或 UserDir 不可写时回滚并给出恢复入口。

## 历史状态先修复再使用

首次读取 Project/Runtime 状态前调用 Core ensure，识别：missing、partial、malformed、V15 v1/v2/v2.1/v3、当前 schema 无效和已是合法新结构。

```text
识别格式和候选项目
→ dry-run 映射与冲突报告
→ 保存旧文件逐字节 checkpoint + hash
→ lock / WAL
→ profile、runtime、projects、learning 分域转换
→ 临时文件校验与原子替换
→ 正文、最近索引、热路由逐层读回
→ 输入/输出数量和 hash 对账
→ committed；失败则回滚
```

安全映射的字段进入新结构；无法判断归属的字段只保留在 checkpoint 和 repair report 中，不能猜成用户事实。`session_history` 拆到 domain-tagged 月度 JSONL，`decisions_log` 拆到对应 Project history。成功迁移后停止生成旧格式，不长期双写。再次 ensure 合法新结构必须零写入。

## 修复结果

修复报告至少包含 `source_schema`、`target_schema`、`status`、checkpoint、transaction ID、迁移/跳过/冲突字段、输入输出数量与 hash、读回结果、需要用户确认的未知项和恢复动作。`repair_required` 或 `recovery_required` 时禁止业务写入和阶段推进。

