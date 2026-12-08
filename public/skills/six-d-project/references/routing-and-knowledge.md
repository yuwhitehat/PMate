# 路由与知识引用

## 项目运行路由

- 只从 `$USER_DIR/projects/` 读取真实项目事实。
- 只从 `$WORKSPACE_DIR/knowledge/methodology/registry.yaml` 读取稳定 `method_id` 与方法正文。
- 用户明确问出处时，追加对应 `source-card`。
- 用户明确问案例或类似项目时，追加 `$WORKSPACE_DIR/knowledge/cases/registry.yaml` 中最多一个案例卡。
- 普通项目推进不得读取 `$WORKSPACE_DIR/knowledge/course/`。

## 稳定方法 ID

总览只路由阶段，不展开 34 个方法。前四阶段范围为：

- `six-stage.discover.1_1`—`1_5`
- `six-stage.define.2_1`—`2_5`
- `six-stage.design.3_1`—`3_7`
- `six-stage.demo.4_1`—`4_5`

课程知识只说明“在哪里讲过”，不能定义方法，也不能改变项目 Gate。

