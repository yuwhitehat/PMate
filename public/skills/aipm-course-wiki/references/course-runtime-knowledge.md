# Course Runtime Knowledge

Course Knowledge 生产流程拥有 `knowledge/course/registry.yaml`、progress、unit manifests、mappings、`qa-route-index.json`、`section-index.json` 和 checksum ledger。QA route index 只物化问题、归一化问题、unit、routing status、authority 与 1–3 section refs，不复制答案；其自身与全部来源 QA set 都在 Course checksum exact-set 中。Wiki 只读取与验证发布资产，不从 六阶推进法 Skill、Cases、源课程目录或模型记忆重建。

W6S1 必须有 `owner_article`、`final_script`、`owner_visual_companion` 和 QA01–QA09 `classroom_real`；原始 ASR、PPTX、图片、Review 不进热索引。任一路径、role、section 或 hash 失配都返回 `knowledge_not_ready`，且 fallback 为 forbidden。
