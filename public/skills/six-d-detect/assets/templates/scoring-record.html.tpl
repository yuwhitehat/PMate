<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>评测 逐项评分记录｜{{case_id}}</title>
  <style>
    :root { color-scheme: light; --ink:#182230; --muted:#5f6b7a; --line:#d9e0e8; --blue:#2457d6; --soft:#f4f7fb; --warn:#fff5df; }
    * { box-sizing:border-box; } body { margin:0; background:#edf2f7; color:var(--ink); font:15px/1.65 system-ui,-apple-system,"Segoe UI","PingFang SC",sans-serif; }
    main { width:min(1080px,calc(100% - 32px)); margin:32px auto; background:white; border:1px solid var(--line); border-radius:18px; overflow:hidden; box-shadow:0 16px 46px rgba(24,34,48,.09); }
    header { padding:28px 32px; background:linear-gradient(135deg,#102a56,#2457d6); color:white; } h1 { margin:0 0 6px; font-size:28px; } h2 { margin:0 0 16px; font-size:19px; }
    section { padding:24px 32px; border-top:1px solid var(--line); } .grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px 20px; }
    .item { padding:12px 14px; background:var(--soft); border-radius:10px; } .label { color:var(--muted); font-size:12px; display:block; } .value { overflow-wrap:anywhere; }
    .evidence { min-height:88px; padding:14px; border:1px solid var(--line); border-radius:10px; white-space:pre-wrap; } .warning { background:var(--warn); padding:12px 14px; border-radius:10px; }
    @media (max-width:700px){ .grid{grid-template-columns:1fr;} header,section{padding:20px;} }
  </style>
</head>
<body><main>
  <header><h1>评测 逐项评分记录</h1><div>Case {{case_id}} · Criterion {{criterion_id}}</div></header>
  <section><h2>版本与判断合同</h2><div class="grid">
    <div class="item"><span class="label">Run</span><span class="value">{{run_id}}</span></div>
    <div class="item"><span class="label">SUT / Dataset / Configuration</span><span class="value">{{sut_snapshot}} / {{dataset_snapshot}} / {{eval_configuration}}</span></div>
    <div class="item"><span class="label">Dimension</span><span class="value">{{dimension}}</span></div>
    <div class="item"><span class="label">Protocol / Scale</span><span class="value">{{protocol}} / {{scale}}</span></div>
    <div class="item"><span class="label">Rubric</span><span class="value">{{rubric_version}}</span></div>
    <div class="item"><span class="label">Grader</span><span class="value">{{grader_version}}</span></div>
  </div></section>
  <section><h2>评分与证据</h2><div class="grid">
    <div class="item"><span class="label">Score / Judgment</span><span class="value">{{score}} / {{judgment}}</span></div>
    <div class="item"><span class="label">Evidence completeness</span><span class="value">{{evidence_completeness}}</span></div>
    <div class="item"><span class="label">Confidence signal</span><span class="value">{{confidence_signal}}</span></div>
    <div class="item"><span class="label">Risk tags</span><span class="value">{{risk_tags}}</span></div>
  </div><p class="label">评分理由</p><div class="evidence">{{rationale}}</div><p class="label">证据引用</p><div class="evidence">{{evidence_ref}}</div><p class="warning">缺关键证据时 judgment 填 BLOCKED，score 留空，不得填 0。</p></section>
  <section><h2>人工复核与当前有效结果</h2><div class="grid">
    <div class="item"><span class="label">Review status</span><span class="value">{{review_status}}</span></div>
    <div class="item"><span class="label">Reviewer / Time</span><span class="value">{{reviewer}} / {{reviewed_at}}</span></div>
    <div class="item"><span class="label">Review judgment</span><span class="value">{{review_judgment}}</span></div>
    <div class="item"><span class="label">Valid score</span><span class="value">{{valid_score}}</span></div>
    <div class="item"><span class="label">Validity</span><span class="value">{{validity_status}}</span></div>
    <div class="item"><span class="label">Next action</span><span class="value">{{next_action}}</span></div>
  </div><p class="label">改判原因</p><div class="evidence">{{override_reason}}</div></section>
</main></body></html>

