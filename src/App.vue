<script setup>
import { onMounted } from 'vue'
import { store, go } from './lib/store'
import { migrateFromLegacy, loadProjects } from './lib/db'
import IntroView from './components/views/IntroView.vue'
import WorkbenchView from './components/views/WorkbenchView.vue'
import AskView from './components/views/AskView.vue'
import ReportView from './components/views/ReportView.vue'
import SettingsModal from './components/SettingsModal.vue'

onMounted(async () => {
  // 首次启动：把旧库（自增 id 的 aipm-web）数据迁移到 UUID 主键新库（幂等，失败回滚重试）
  await migrateFromLegacy()
  store.projects = await loadProjects()
  if (!store.currentProjectId && store.projects.length) {
    store.currentProjectId = store.projects[0].id
  }
})

const tabs = [
  { id: 'intro', label: '使用介绍' },
  { id: 'home', label: '项目工作台' },
  { id: 'ask', label: '知识答疑' },
  { id: 'report', label: '报告' }
]
</script>

<template>
  <header>
    <div class="logo">
      <svg class="logo-mark" viewBox="0 0 48 48">
        <path d="M8 34 C6 18, 16 6, 25 8 C36 10, 42 20, 38 30 C34 40, 12 42, 8 34" fill="none" stroke="#33312b" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M15 30 L20 18 L25 26 L30 15 L34 28" fill="none" stroke="#c65b4e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <h1><span class="hl">PMate</span></h1>
      <span class="tagline">产品经理的工作伙伴 · 让每个产品决策都有方法可依</span>
    </div>
    <div class="header-actions">
      <button class="btn btn-sm" @click="store.settingsOpen = true">⚙ 设置</button>
    </div>
  </header>

  <nav>
    <button
      v-for="t in tabs" :key="t.id"
      class="tab" :class="{ active: store.tab === t.id }"
      @click="go(t.id)"
    >
      <span class="dot"></span>{{ t.label }}
    </button>
  </nav>

  <main :class="{ mainchat: store.tab === 'home' || store.tab === 'ask' }">
    <div class="board" :class="{ boardchat: store.tab === 'home' || store.tab === 'ask' }">
      <div class="holes">
        <div class="hole" v-for="i in 5" :key="i"></div>
      </div>

      <IntroView v-if="store.tab === 'intro'" />
      <WorkbenchView v-else-if="store.tab === 'home'" />
      <AskView v-else-if="store.tab === 'ask'" />
      <ReportView v-else-if="store.tab === 'report'" />
    </div>
  </main>

  <SettingsModal v-if="store.settingsOpen" />
</template>
