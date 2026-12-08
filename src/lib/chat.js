// 流式对话：OpenAI 兼容 /chat/completions，SSE 解析 + 代理兜底 + 用户可中断
import { smartFetch } from './llm'

export function checkChatReady(settings) {
  if (!settings.apiKey) throw new Error('还没有配置 API Key——点右上角「⚙ 设置」，填入你的 Key 即可开始对话。')
  if (!settings.baseUrl) throw new Error('还没有配置 API 地址——点右上角「⚙ 设置」补全。')
  if (!settings.model) throw new Error('还没有选择模型——在输入框下方的模型条里选一个。')
}

// 解析助手回复中的动作标记，返回 { content, actions, action }
// 同一轮回复可能包含多个标记（如阶段收尾时先 ⯀入报告 再 ⯀进阶段）——必须全部解析，不能互相覆盖
// 标记格式（一行独立出现）：
//   ⯀建项目|项目名
//   ⯀入报告|产物名称|格式（md | html）
//   ⯀进阶段|阶段id（discover/define/design/demo/detect/drive）
// 从原文中剥离指定类型的动作标记（确认/拒绝动作卡后落库用）：
// 只剥 types 中列出的 ⯀ 行与已应用过的 ```memory 块，其余标记保留——
// 同一轮可能同时出现多个标记（如 阶段收尾的 入报告+进阶段），处理完一张卡后
// 刷新页面时未处理的卡仍应能从剩余标记中恢复
// types 省略时全部剥离（兼容旧行为）
export function stripMarkers(text, types) {
  const has = (t) => !types || types.includes(t)
  let out = text.replace(/```memory\s*\n[\s\S]*?```/g, '') // 记忆块在 applyActions 时已应用（幂等），总是剥
  if (has('create_project')) out = out.replace(/^⯀建项目\|.*$/gm, '')
  if (has('save_report')) out = out.replace(/^⯀入报告\|.*$/gm, '')
  if (has('advance_stage')) out = out.replace(/^⯀进阶段\|.*$/gm, '')
  return out.replace(/\n{3,}/g, '\n\n').trim()
}

export function parseAction(text) {
  const actions = []
  let working = text
  // 记忆更新块：```memory {JSON}```（结构化项目记忆，前端解析后持久化到 Dexie；
  // 与 ⯀ 标记一样从展示文本中剥离，存库保留原文）
  const memRe = /```memory\s*\n([\s\S]*?)```/g
  let mem
  while ((mem = memRe.exec(working))) {
    try {
      const data = JSON.parse(mem[1])
      if (data && typeof data === 'object') actions.push({ type: 'memory_update', data })
    } catch { /* JSON 格式坏则忽略该块，不影响对话 */ }
  }
  working = working.replace(memRe, '')
  const cleaned = working
    .split('\n')
    .filter((line) => {
      let m = line.match(/^⯀建项目\|(.+)$/)
      if (m) { actions.push({ type: 'create_project', name: m[1].trim().slice(0, 30) }); return false }
      m = line.match(/^⯀入报告\|(.+?)\|(md|html)\s*$/)
      if (m) { actions.push({ type: 'save_report', name: m[1].trim().slice(0, 60), format: m[2] }); return false }
      m = line.match(/^⯀进阶段\|(discover|define|design|demo|detect|drive)\s*$/)
      if (m) { actions.push({ type: 'advance_stage', stage: m[1] }); return false }
      return true
    })
    .join('\n')
  return { content: cleaned.trim(), actions, action: actions[actions.length - 1] || null }
}

// 各端点的联网参数格式（2026-12 调研主流厂商后确定；探测式：不支持的端点会拒绝 → 自动降级并缓存）：
// - DeepSeek 官方：tools 声明 deepseek_web_search（deepseek-flash 支持）
// - 智谱 GLM 官方（bigmodel.cn）：tools 声明智谱专有 web_search 工具（单请求服务端完成搜索）
// - 火山方舟（volces.com）：顶层 web_search_options 参数（联网内容插件，Chat API）
// - 其余端点（百炼、中转站、聚合套餐等）统一用 enable_search：百炼原生格式（Qwen 系/DeepSeek V4 支持）；
//   多数中转站会把它透传给上游（上游是百炼即可生效），不认识的端点会拒绝 → 降级缓存，无副作用
// 已知暂无法单请求接入：Kimi 官方（$web_search 需要多轮工具调用循环）、腾讯混元 OpenAI 兼容层（联网参数未公开确认）、
// OpenAI 官方（联网在 Responses API，Chat Completions 无）——这些端点走 enable_search 探测失败即如实降级
function webSearchParamsFor(settings) {
  const url = settings.baseUrl || ''
  if (/deepseek\.com/i.test(url)) return { tools: [{ type: 'deepseek_web_search' }] }
  if (/bigmodel\.cn/i.test(url)) return { tools: [{ type: 'web_search', web_search: { enable: true } }] }
  if (/volces\.com/i.test(url)) return { web_search_options: {} }
  return { enable_search: true }
}

// ===== 联网支持探测缓存 =====
// 静态白名单覆盖不了"服务商×模型"矩阵的动态变化（服务商随时给新模型开放联网），
// 改为运行时探测：附联网参数请求成功 → 缓存"支持"；被拒 → 缓存"不支持"并自动去参降级。
// 缓存 7 天过期重探，服务商能力更新后自动适应，无需手动维护名单。
const PROBE_KEY = 'pmate-websearch-probe'
const PROBE_TTL = 7 * 24 * 3600 * 1000
function loadProbeCache() { try { return JSON.parse(localStorage.getItem(PROBE_KEY) || '{}') } catch { return {} } }
function cacheProbe(settings, ok) {
  try {
    const cache = loadProbeCache()
    cache[`${(settings.baseUrl || '').trim()}|${(settings.model || '').trim()}`] = { ok, ts: Date.now() }
    localStorage.setItem(PROBE_KEY, JSON.stringify(cache))
  } catch { /* 隐私模式等写不进就每次重探 */ }
}
function getCachedWebSearchSupport(settings) {
  const c = loadProbeCache()[`${(settings.baseUrl || '').trim()}|${(settings.model || '').trim()}`]
  if (!c || Date.now() - c.ts > PROBE_TTL) return 'unknown'
  return c.ok ? 'ok' : 'no'
}

function buildBody({ settings, messages }) {
  const body = { model: settings.model, messages, stream: true, temperature: 0.7 }
  // 联网搜索：开关开启且（探测缓存 ≠ 不支持）时附联网参数——"unknown"即首次探测
  if (settings.webSearch && getCachedWebSearchSupport(settings) !== 'no') {
    Object.assign(body, webSearchParamsFor(settings) || {})
  }
  return JSON.stringify(body)
}

// 供设置页连通测试调用：发一条带联网参数的极小请求（max_tokens=1）探测当前模型联网支持
// 返回 'ok' | 'no' | 'unavailable'（服务商无已知联网接入方式），结果写入探测缓存
export async function probeWebSearch(settings) {
  if (!webSearchParamsFor(settings)) return 'unavailable'
  const body = {
    model: settings.model,
    messages: [{ role: 'user', content: 'ping' }],
    max_tokens: 1, stream: false,
    ...webSearchParamsFor(settings)
  }
  const res = await smartFetch('/chat/completions', settings, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  const ok = res.ok
  cacheProbe(settings, ok)
  return ok ? 'ok' : 'no'
}

// 提取消息内容的纯文本（兼容 OpenAI 视觉格式：content 为数组时取 text 部分拼接）
const contentText = (c) => typeof c === 'string' ? c : Array.isArray(c)
  ? c.filter(p => p && p.type === 'text' && typeof p.text === 'string').map(p => p.text).join('\n')
  : ''

// 用户是否明确要求联网（只看最后一条用户消息，避免普通聊天误伤）：
// "搜索一下 workbuddy" 命中；聊项目内容顺带出现"最新的报告"这类词也算查询意图，宁可多提示也不装联网
const EXPLICIT_ASK_RE = /联网|上网|网上|搜索|搜一下|查一下|查查|实时|最新/

async function postChat(settings, body, signal) {
  return smartFetch('/chat/completions', settings, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    signal
  })
}

// messages: [{role:'system'|'user'|'assistant', content}]（已含系统提示词）
// onDelta(deltaText)；signal 可中断；返回完整回复文本
export async function streamChatCompletion({ settings, messages, onDelta, signal }) {
  checkChatReady(settings)
  const lastUser = [...messages].reverse().find(m => m.role === 'user')
  const explicitAsk = !!lastUser && EXPLICIT_ASK_RE.test(contentText(lastUser.content))
  const probe = getCachedWebSearchSupport(settings)
  let msgs = messages
  // 用户明确要求联网时的前置判定（依据探测缓存，不发已知的无效请求）：
  //   该模型实测不支持 → 提示不支持；探测过支持但开关未开 → 提示去设置开启
  //   未探测过（unknown）→ 不注记，本轮请求直接探测：成功即真联网，失败自动降级并提示
  if (explicitAsk && probe === 'no') {
    msgs = [...messages, {
      role: 'system',
      content: '【系统注记】用户本轮明确要求联网搜索，但当前模型实测不支持联网搜索（该端点拒绝了联网参数）。请在回答开头简短提示用户"当前模型暂不支持联网"，然后正常回答，并说明当前内容基于通用知识。'
    }]
  } else if (explicitAsk && probe === 'ok' && !settings.webSearch) {
    msgs = [...messages, {
      role: 'system',
      content: '【系统注记】用户本轮明确要求联网搜索，且当前模型支持联网，但联网开关未开启。请在回答开头简短提示用户：到「设置」开启联网搜索开关后再问，即可真正联网；然后正常回答，并说明当前内容基于通用知识。'
    }]
  }
  const attachSearch = settings.webSearch && getCachedWebSearchSupport(settings) !== 'no'
  let res = await postChat(settings, buildBody({ settings, messages: msgs }), signal)
  // 探测与降级：附了联网参数且被拒 → 缓存"不支持" + 去参重试（明确要求联网时简短提示，普通聊天静默）；
  // 附参请求成功 → 缓存"支持"。服务商能力变化会在缓存过期（7 天）后自动重新探测
  if (!res.ok && attachSearch) {
    cacheProbe(settings, false)
    const note = {
      role: 'system',
      content: '【系统注记】本次请求的联网搜索参数已被服务商拒绝（该模型不支持联网）。请在回答开头简短提示用户"当前模型暂不支持联网"，然后正常回答；不需要展开解释，也不要在后续内容里反复提这件事。'
    }
    res = await postChat(settings, buildBody({ settings: { ...settings, webSearch: false }, messages: explicitAsk ? [...msgs, note] : msgs }), signal)
  } else if (res.ok && attachSearch) {
    cacheProbe(settings, true)
  }
  if (!res.ok) {
    let detail = ''
    try {
      const j = await res.json()
      detail = j?.error?.message || j?.message || ''
    } catch { /* 非 JSON 响应体 */ }
    throw new Error(`服务端返回 ${res.status}${detail ? '：' + detail : res.status === 401 ? '：Key 无效或未授权' : ''}`)
  }
  if (!res.body) throw new Error('当前环境不支持流式读取（Stream），请更换浏览器再试')

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  let full = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() || ''
    for (const line of lines) {
      const t = line.trim()
      if (!t.startsWith('data:')) continue
      const payload = t.slice(5).trim()
      if (payload === '[DONE]') return full
      try {
        const j = JSON.parse(payload)
        const delta = j?.choices?.[0]?.delta?.content
        if (delta) { full += delta; onDelta?.(delta) }
      } catch { /* 跳过无法解析的心跳/片段 */ }
    }
  }
  return full
}
