# Workspace 构建计划

<!-- aipm:block id=build-identity -->
## 构建身份

- build_id：
- 目标 Workspace 根目录：
- 独立 UserDir/Fixture 根：
- 设计 handoff / 原型 contract 版本：
- 允许写入范围：
- 明确排除：真实用户数据 / secret / eval answer / archive / 未授权外部资产 / 其他

<!-- /aipm:block -->
<!-- aipm:block id=design-to-build-map -->
## 设计到实现映射

| 组件 | 设计来源/版本 | 目标路径 | 动作 | Owner | 验证 | 失败恢复 |
|---|---|---|---|---|---|---|
| 目录与职责 |  |  | create |  |  |  |
| Knowledge 与索引 |  |  | import/index |  |  |  |
| Memory schema/template/migration |  |  | create/generate |  |  |  |
| Tool Port |  |  | configure |  |  |  |
| Script |  |  | implement/test |  |  |  |
| Skill |  |  | Skill Creator init/update/validate |  |  |  |
| Subagent |  |  | configure/contract |  |  |  |
| AGENTS/manifest |  |  | assemble |  |  |  |
| Eval 隔离 |  |  | exclude/mount separately |  |  |  |

<!-- /aipm:block -->
<!-- aipm:block id=build-gate -->
## 构建 Gate

- 设计引用完整：yes / no
- 目标目录为空或为新版本目录：yes / no
- 写入确认：待确认
- 回滚点/checkpoint：
- 允许开始真实构建：yes / no
<!-- /aipm:block -->
