# Learning Write Boundary

普通问答零写入。用户明确要保存后，只将警示过的变更集交给 `scripts/state/commit_state.py`，使用 Core Memory 的 WAL、checkpoint、同目录临时文件、原子替换和读回。Skill 不实现第二套写入机制。

写入顺序：`learning/units/{course_unit_id}/qa.md → unit-index.md → learning/index.md + learning/state.json`。只保存用户问题、转述答案、来源引用和未解项；禁止读写 projects 域。

