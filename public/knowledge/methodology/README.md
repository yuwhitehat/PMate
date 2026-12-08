# Methodology Domain

This domain is the only authority for 6D method truth. The 34 stable
first-level methods are registered in `methods/6d/index.yaml`; finer tools use
`technique_id` in `methods/6d/techniques.yaml`.

Runtime retrieval starts with `registry.yaml`, resolves a method or topic, and
reads one to three sections from `section-index.json`. Missing bodies, broken
references, and provenance blocks return `knowledge_not_ready`; they never
trigger a search in another domain or a development source directory.

Current published scope covers Detect standards, execution, scoring, review,
summary and bounded decision recommendations. The entire Drive stage remains a gap.
