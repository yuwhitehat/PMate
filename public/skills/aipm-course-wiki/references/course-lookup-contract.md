# Course Lookup Contract

最小链路是 `knowledge/course/registry.yaml → course-progress.yaml → qa-route-index.json → units/{course_unit_id}/manifest.yaml → section-index.json → 1–3 section_ref`。先判断发布状态，再定位内容。精确或 NFKC/大小写/标点空白归一化后的问题先命中 352 条 QA route；310 条 resolved 只能读取本条登记 sections，42 条 not-ready 必须空 sections 且禁止 fallback。未命中 QA 时才使用 56 条 topic 路由及其用户语言变体与 manifest keywords。

`CourseLocator` 至少包含 `course_unit_id`、title、status、topic_id、section_refs、source_role/version、why_relevant、next_action 和 uncertainty。候选会改变答案时只问一个最小澄清问题。

禁止用文件名相似度裁决 Owner，禁止搜索 archive/生产目录补洞，禁止把文件存在等同于 published。
