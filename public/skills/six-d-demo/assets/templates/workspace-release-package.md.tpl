# Workspace 可发布包

<!-- aipm:block id=release-identity -->
- workspace_id / version：
- source_build_id：
- release_status：draft / blocked / locally_publishable
- root_manifest：
- runtime_files_manifest：
- validation_report：
- dependency_manifest：

<!-- /aipm:block -->
<!-- aipm:block id=release-content -->
## 发布内容

| 路径 | 类型 | Owner | SHA-256 | runtime/source_only/excluded | 说明 |
|---|---|---|---|---|---|

<!-- /aipm:block -->
<!-- aipm:block id=hard-checks -->
## 硬检查

- Knowledge 引用与索引无断链：
- Memory 为空模板且历史迁移规则可发现：
- Script 测试通过：
- Skill Creator / Skill validation 通过：
- Subagent 配置和主责边界通过：
- AGENTS / manifest / route 一致：
- Secret、真实用户数据、Eval/Oracle、测试答案已排除：
- 最小 smoke：

<!-- /aipm:block -->
<!-- aipm:block id=zip-and-delivery -->
## ZIP（用户需要时）

- zip_requested：yes / no
- zip_path：
- zip_sha256：
- zip_readback：
- external_delivery_status：not_requested / pending / delivered_with_receipt

本文件只证明本地包达到发布前条件；不证明已部署、已外发或用户已收到。
<!-- /aipm:block -->
