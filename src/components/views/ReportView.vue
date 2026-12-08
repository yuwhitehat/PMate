<script setup>
import { ref, watch } from 'vue'
import { store } from '../../lib/store'
import { db } from '../../lib/db'

// 报告页 = 对话产物的收纳处：
// 项目对话中助手完成阶段产出（Use Case、PRD、评测、原型 HTML 等）后，
// 会询问是否放入报告页；用户确认后归档到这里，随时下载。
const items = ref([])
const loaded = ref(false)

async function refresh() {
  const all = await db.reports.orderBy('updatedAt').reverse().toArray()
  items.value = all.map(r => ({
    ...r,
    projectName: store.projects.find(p => p.id === r.projectId)?.name || '（想法讨论）'
  }))
  loaded.value = true
}
watch(() => store.tab, (t) => { if (t === 'report') refresh() }, { immediate: true })

function fmtDate(ts) {
  return new Date(ts).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function safeName(s) {
  return String(s || '产出').replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40)
}

function download(item) {
  const isHtml = item.kind === 'html'
  const blob = new Blob([item.content], { type: isHtml ? 'text/html;charset=utf-8' : 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${safeName(item.title)}.${isHtml ? 'html' : 'md'}`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

async function removeItem(item) {
  if (!confirm(`删除「${item.title}」？删除后不可恢复（它只存在于你的浏览器本地）。`)) return
  await db.reports.delete(item.id)
  await refresh()
}
</script>

<template>
  <div class="view active">
    <div class="view-note" style="margin-top:0;">
      报告页收纳的是<b>项目对话中完成的阶段产物</b>：助手产出完整成果（Use Case、PRD、评测、原型页面等）后会询问是否放入这里，
      你确认后即可随时下载。没有单独的报告生成器——一切都在对话里完成。
    </div>

    <div v-if="loaded && !items.length" class="empty-report">
      <div class="empty-icon">🗂</div>
      <p>还没有归档的产出。</p>
      <p class="sub">去「项目工作台」推进项目——比如让助手起草一份 Use Case 或做一个原型页面，完成后它会问你要不要放进来。</p>
    </div>

    <div class="artifact-list">
      <div v-for="it in items" :key="it.id" class="artifact-card">
        <span class="kind-badge" :class="it.kind">{{ it.kind === 'html' ? 'HTML' : 'MD' }}</span>
        <div class="artifact-main">
          <b class="artifact-title">{{ it.title }}</b>
          <div class="artifact-meta">{{ it.projectName }} · {{ fmtDate(it.updatedAt) }}</div>
        </div>
        <div class="artifact-actions">
          <button class="btn btn-sm btn-primary" @click="download(it)">⬇ 下载 .{{ it.kind === 'html' ? 'html' : 'md' }}</button>
          <button class="btn btn-sm" @click="removeItem(it)">删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.empty-report { text-align:center; padding:56px 0 30px; color:var(--ink-soft); }
.empty-icon { font-size:40px; margin-bottom:8px; }
.empty-report p { margin:4px 0; }
.empty-report .sub { font-size:13px; max-width:460px; margin:0 auto; }
.artifact-list { display:flex; flex-direction:column; gap:12px; margin-top:16px; }
.artifact-card {
  display:flex; gap:14px; align-items:center;
  border:2px solid var(--ink); background:var(--paper-card);
  border-radius:14px 36px 14px 36px / 36px 14px 36px 14px;
  padding:14px 18px;
}
.kind-badge {
  flex:0 0 auto; font-size:12px; font-weight:bold; padding:4px 10px;
  border:2px solid var(--ink); border-radius:6px 14px 6px 14px / 14px 6px 14px 6px;
}
.kind-badge.html { background:var(--marker-green); }
.kind-badge.md { background:var(--marker-yellow); }
.artifact-main { flex:1 1 auto; min-width:0; }
.artifact-title { display:block; font-size:15px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.artifact-meta { font-size:12px; color:var(--ink-soft); margin-top:2px; }
.artifact-actions { flex:0 0 auto; display:flex; gap:8px; }
@media (max-width: 760px) {
  .artifact-card { flex-wrap:wrap; }
  .artifact-actions { flex-basis:100%; justify-content:flex-end; }
}
</style>
