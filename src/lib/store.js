import { reactive, watch } from 'vue'

const SETTINGS_KEY = 'aipm_settings'
const VISITED_KEY = 'aipm_visited'

function guessProvider(url) {
  const u = (url || '')
  if (u.includes('api.deepseek.com')) return 'deepseek'
  if (u.includes('aliyuncs.com')) return 'bailian'
  if (u.includes('api.openai.com')) return 'openai'
  return 'custom'
}

function loadSettings() {
  const defaults = { provider: 'deepseek', baseUrl: 'https://api.deepseek.com', apiKey: '', model: '', webSearch: true }
  let s
  try {
    s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
  } catch {
    s = {}
  }
  // 兼容旧的多配置结构：取当前激活项拉平为单配置
  if (Array.isArray(s.configs)) {
    const cur = s.configs.find(c => c.id === s.activeId) || s.configs[0] || {}
    s = { baseUrl: cur.baseUrl, apiKey: cur.apiKey }
  }
  const merged = { ...defaults, ...s }
  if (!s.provider) merged.provider = guessProvider(merged.baseUrl)
  return merged
}

export const store = reactive({
  // 当前视图：intro / home / ask / notes / report
  tab: localStorage.getItem(VISITED_KEY) ? 'home' : 'intro',
  settingsOpen: false,
  // 设置（BYOK）：单配置 = 服务商 + 地址 + key + 模型，只存 localStorage
  settings: loadSettings(),
  // 「测试连通」拉到的官方模型列表（会话内缓存，用于模型下拉框）
  modelOptions: [],
  // 本地数据
  projects: [],
  currentProjectId: null,
  // 跨页签传递：答疑页"带入项目讨论"时携带的问题文本
  transferText: null
})

watch(() => store.settings, (v) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(v)), { deep: true })

export function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(store.settings))
}

export function markVisited() {
  localStorage.setItem(VISITED_KEY, '1')
}

export function go(tab) {
  store.tab = tab
  if (tab !== 'intro') markVisited()
}

export function currentProject() {
  return store.projects.find(p => p.id === store.currentProjectId) || store.projects[0] || null
}
