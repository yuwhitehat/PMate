<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>评测 最终评测结论｜{{evaluation_batch_id}}</title>
  <style>
    :root { --ink:#172033; --muted:#657084; --line:#dde3ec; --navy:#14213d; --blue:#2b59c3; --soft:#f6f8fc; --warn:#fff4dc; }
    *{box-sizing:border-box} body{margin:0;background:#eef2f7;color:var(--ink);font:15px/1.65 system-ui,-apple-system,"Segoe UI","PingFang SC",sans-serif}
    main{width:min(1160px,calc(100% - 32px));margin:30px auto;background:#fff;border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 16px 48px rgba(20,33,61,.09)}
    header{padding:30px 34px;background:linear-gradient(130deg,var(--navy),var(--blue));color:#fff} h1{margin:0 0 12px;font-size:30px} h2{margin:0 0 14px;font-size:20px}
    section{padding:24px 34px;border-top:1px solid var(--line)} .summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.card{padding:14px;background:var(--soft);border-radius:11px}.label{display:block;color:var(--muted);font-size:12px}.value{font-weight:650;overflow-wrap:anywhere}
    table{width:100%;border-collapse:collapse}th,td{padding:10px;border:1px solid var(--line);vertical-align:top;text-align:left}th{background:var(--soft)}.block{white-space:pre-wrap;border:1px solid var(--line);border-radius:10px;padding:14px;min-height:58px}.warning{padding:13px 15px;background:var(--warn);border-radius:10px}
    @media(max-width:760px){.summary{grid-template-columns:1fr}header,section{padding:20px}.table-wrap{overflow:auto}}
  </style>
</head>
<body><main>
  <header><h1>评测 最终评测结论</h1><div>批次 {{evaluation_batch_id}} · 版本 {{conclusion_version}} · 截止 {{evidence_cutoff}}</div></header>
  <section><h2>结论总览</h2><div class="summary">
    <div class="card"><span class="label">决策建议</span><span class="value">{{decision_recommendation}}</span></div>
    <div class="card"><span class="label">硬门状态</span><span class="value">{{hard_gate_status}}</span></div>
    <div class="card"><span class="label">SUT / Dataset / Configuration</span><span class="value">{{sut_snapshot}} / {{dataset_snapshot}} / {{eval_configuration}}</span></div>
    <div class="card"><span class="label">Case counts</span><span class="value">{{case_counts}}</span></div>
    <div class="card"><span class="label">Recommendation owner</span><span class="value">{{recommendation_owner}}</span></div>
    <div class="card"><span class="label">Decision owner</span><span class="value">{{decision_owner}}</span></div>
  </div><p class="warning">建议不等于批准；不得自动发布。最终动作由有权责任人另行确认并留下回执。</p></section>
  <section><h2>证据覆盖与硬门</h2><p><b>有效分母：</b>{{valid_denominator}}</p><p><b>证据覆盖：</b>{{evidence_coverage}}</p><div class="table-wrap"><table><thead><tr><th>Gate</th><th>状态</th><th>证据</th><th>影响</th><th>Owner</th></tr></thead><tbody>{{hard_gate_rows}}</tbody></table></div></section>
  <section><h2>分层指标与关键发现</h2><div class="table-wrap"><table><thead><tr><th>分层</th><th>Metric</th><th>结果</th><th>阈值或基线</th><th>状态</th></tr></thead><tbody>{{metric_rows}}</tbody></table></div><p><b>通过：</b>{{key_passes}}</p><p><b>失败：</b>{{key_failures}}</p><p><b>无法判断：</b>{{unknowns}}</p></section>
  <section><h2>Bad Case 与原因层</h2><div class="block">{{bad_case_summary}}</div><div class="table-wrap"><table><thead><tr><th>问题簇</th><th>失败现象</th><th>原因层</th><th>影响标准</th><th>修复 Owner</th><th>回归范围</th></tr></thead><tbody>{{bad_case_rows}}</tbody></table></div></section>
  <section><h2>建议、限制与下一步</h2><p><b>建议理由：</b>{{decision_rationale}}</p><p><b>限制：</b>{{limitations}}</p><p><b>必须修复：</b>{{required_fixes}}</p><p><b>复测条件：</b>{{retest_conditions}}</p><p><b>条件控制：</b>{{conditional_controls}}</p><p><b>独立批准回执：</b>{{decision_receipt_ref}}</p></section>
</main></body></html>

