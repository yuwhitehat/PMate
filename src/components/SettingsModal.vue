<script setup>
import { ref, computed } from 'vue'
import { store, saveSettings } from '../lib/store'
import { testConnection } from '../lib/llm'
import { probeWebSearch } from '../lib/chat'
import { exportAll, importAll, loadProjects } from '../lib/db'

const testing = ref(false)
const connResult = ref(null) // { ok, msg }
const importFile = ref(null)
const showManualModel = ref(false)

// 服务商预设：选中后自动填 API 地址 + 预置常用模型（下拉框可直接选，连通测试拉取的官方列表为准）
// 预置模型来自 2026-12 各厂商官方文档调研；渠道模型列表以「测试连通」拉取结果为准
const PROVIDER_PRESETS = {
  deepseek: { label: 'DeepSeek（深度求索）', baseUrl: 'https://api.deepseek.com', models: ['deepseek-flash', 'deepseek-v4-pro'] },
  bailian: { label: '阿里云百炼·Token 套餐', baseUrl: 'https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1', models: ['qwen-plus', 'qwen-max', 'qwen-flash', 'deepseek-v4-pro', 'glm-5.2', 'kimi-k3'] },
  zhipu: { label: '智谱 GLM（bigmodel.cn）', baseUrl: 'https://open.bigmodel.cn/api/paas/v4/', models: ['glm-5.2', 'glm-5.3'] },
  volces: { label: '火山方舟（豆包 / 托管模型）', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', models: ['doubao-seed-2-1-pro-260915'] },
  moonshot: { label: 'Kimi（月之暗面）', baseUrl: 'https://api.moonshot.cn/v1', models: ['kimi-k3.1-pro', 'kimi-k2.6'] },
  openai: { label: 'OpenAI（GPT 官方）', baseUrl: 'https://api.openai.com/v1', models: ['gpt-5.1'] },
  custom: { label: '自定义 / 其他兼容接口（中转套餐）', baseUrl: '', models: [] }
}

function onProviderChange() {
  const preset = PROVIDER_PRESETS[store.settings.provider]
  if (preset && preset.baseUrl) store.settings.baseUrl = preset.baseUrl
  store.modelOptions = []
  // 切换服务商必须重置模型：模型 ID 是跟着渠道走的，旧渠道的 ID 在新渠道无效
  store.settings.model = ''
  connResult.value = null
}

// 模型下拉框数据：官方拉取列表（测试连通后）+ 预置常用推荐，去重合并、分组展示
const mergedModels = computed(() => {
  const official = store.modelOptions || []
  const presets = (PROVIDER_PRESETS[store.settings.provider]?.models || []).filter(m => !official.includes(m))
  return { official, presets, hasAny: official.length > 0 || presets.length > 0 }
})

async function onTest() {
  testing.value = true
  connResult.value = null
  try {
    const r = await testConnection(store.settings)
    store.modelOptions = r.models
    // 未选过模型时，自动把第一个官方模型设为默认（用户随时可在聊天框旁改选）
    if (!store.settings.model && r.models.length) store.settings.model = r.models[0]
    // 开着联网开关时顺带探测当前模型联网支持（结果写入缓存，聊天时直接复用，不再重复试探）
    let wsMsg = ''
    if (store.settings.webSearch && store.settings.model) {
      try {
        const p = await probeWebSearch(store.settings)
        wsMsg = p === 'ok' ? ' · 联网搜索 ✓ 当前模型支持'
          : p === 'no' ? ' · 联网搜索 ✗ 当前模型不支持（对话将自动降级为普通回答）'
          : ' · 联网搜索 - 该服务商暂无联网接入方式'
      } catch { /* 探测失败不影响连通结论，聊天时会再次自动探测 */ }
    }
    connResult.value = { ok: true, msg: `✓ 连通正常 · 延迟 ${r.latency}ms · 可用模型 ${r.models.length} 个${store.settings.model ? ` · 默认模型 ${store.settings.model}` : ''}${wsMsg}` }
  } catch (e) {
    connResult.value = { ok: false, msg: `✗ ${e.message}` }
  } finally {
    testing.value = false
  }
}

function onSave() {
  saveSettings()
  store.settingsOpen = false
}

async function onExport() {
  const data = await exportAll()
  // 并入模型配置（服务商/地址/模型等）；API Key 是敏感凭据，不写入备份文件——
  // 恢复备份后只需在设置里重新填一次 key
  const { apiKey, ...safeSettings } = toPlain(store.settings) || {}
  data.settings = { ...safeSettings, hasApiKey: Boolean(apiKey) }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `aipm-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

// settings 可能是 Vue Proxy，序列化纯化后写入
function toPlain(obj) { return JSON.parse(JSON.stringify(obj || {})) }

async function onImport(e) {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const data = JSON.parse(await file.text())
    await importAll(data)
    store.projects = await loadProjects()
    if (!store.currentProjectId && store.projects.length) store.currentProjectId = store.projects[0].id
    alert('导入成功')
  } catch (err) {
    alert('导入失败：' + err.message)
  } finally {
    e.target.value = ''
  }
}
</script>

<template>
  <div class="overlay open" @click.self="store.settingsOpen = false">
    <div class="modal">
      <div class="tape"></div>
      <h2>设置</h2>
      <div class="sub">所有配置只保存在你自己的浏览器里。平台不设服务器、不做账号；不提供官方 token。</div>

      <div class="field">
        <label>🔑 服务商（选常用项自动填地址）</label>
        <select v-model="store.settings.provider" @change="onProviderChange">
          <option v-for="(p, id) in PROVIDER_PRESETS" :key="id" :value="id">{{ p.label }}</option>
        </select>
        <div class="hint">⚠️ 本平台使用 OpenAI 兼容格式调用所有渠道（这是行业通用格式，DeepSeek、百炼、Kimi、中转站等都提供）。<b>Anthropic 格式暂不支持</b>——如果你的服务商同时提供两种地址，请选「OpenAI 兼容 / compatible-mode」那条；聚合套餐里若某模型只提供 Anthropic 接口，将无法调用。</div>
      </div>

      <div class="field">
        <label>API Key</label>
        <input type="password" v-model="store.settings.apiKey" placeholder="sk-…" />
        <div class="hint">🔒 Key 只保存在你的浏览器本地（localStorage），不经过、不存储在任何服务器上；清除浏览器数据前请先导出备份。换服务商时 key 需要换成对应渠道的。</div>
      </div>

      <div class="field">
        <label>API 地址</label>
        <div class="row">
          <input type="text" v-model="store.settings.baseUrl" />
          <button class="btn btn-sm" :disabled="testing || !store.settings.baseUrl" @click="onTest">{{ testing ? '测试中…' : '测试连通' }}</button>
        </div>
        <div v-if="connResult" class="conn-result" :class="connResult.ok ? 'ok' : 'fail'">{{ connResult.msg }}</div>
      </div>

      <div class="field">
        <label>模型（官方精确 ID，可先留空）</label>
        <template v-if="mergedModels.hasAny && !showManualModel">
          <select v-model="store.settings.model" class="model-select" style="width:100%;">
            <option v-if="store.settings.model && !store.modelOptions.includes(store.settings.model) && !mergedModels.presets.includes(store.settings.model)" :value="store.settings.model">{{ store.settings.model }}（已保存）</option>
            <optgroup v-if="mergedModels.official.length" label="官方模型列表（测试连通后拉取）">
              <option v-for="m in mergedModels.official" :key="m" :value="m">{{ m }}</option>
            </optgroup>
            <optgroup v-if="mergedModels.presets.length" label="常用推荐（预置）">
              <option v-for="m in mergedModels.presets" :key="m" :value="m">{{ m }}</option>
            </optgroup>
          </select>
          <div class="hint">下拉选择即可；「常用推荐」是预置的常见模型（以渠道实际为准，调用报错就换一个或点「测试连通」拉取官方列表）；<a href="#" style="color:var(--pen-blue);" @click.prevent="showManualModel = true">手动输入</a>。聊天输入框旁也有模型快切。</div>
        </template>
        <template v-else>
          <input type="text" v-model="store.settings.model" placeholder="如 deepseek-flash；先点「测试连通」可拉取官方列表" />
          <div class="hint">模型 ID 必须与服务商官方一致。<a v-if="store.modelOptions.length" href="#" style="color:var(--pen-blue);" @click.prevent="showManualModel = false">返回列表选择</a></div>
        </template>
      </div>

      <div class="field">
        <label>🌐 联网搜索（知识库未命中的问题）</label>
        <select v-model="store.settings.webSearch">
          <option :value="true">开启（推荐）</option>
          <option :value="false">关闭</option>
        </select>
        <div class="hint">开启后，知识库没覆盖的问题会在请求中带上联网检索参数（阿里云百炼支持）；服务商本身不支持联网时（如 DeepSeek 官方 API），助手会如实说明"基于通用知识"，不冒充有据。</div>
      </div>

      <div class="field">
        <label>数据备份</label>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-sm" @click="onExport">导出数据</button>
          <button class="btn btn-sm" @click="importFile?.click()">导入数据</button>
          <input ref="importFile" type="file" accept="application/json" style="display:none" @change="onImport" />
        </div>
        <div class="hint">项目、全部对话（含未建档的想法讨论）、报告与非敏感模型配置一并导出为 JSON（<b>不含 API Key</b>，恢复后需重填）；导入会合并进当前浏览器。</div>
      </div>

      <div style="text-align:right; margin-top:6px;">
        <button class="btn btn-primary" @click="onSave">保存</button>
      </div>
    </div>
  </div>
</template>
