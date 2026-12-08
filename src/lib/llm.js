// LLM API 调用辅助：BYOK 模式，key 只在浏览器本地。
// 请求策略：先浏览器直连；若因 CORS/网络失败，自动改走同源无状态代理
// （开发环境 = Vite 中间件；生产环境 = EdgeOne Functions functions/llm-proxy/）。
// 代理只做转发，不存储任何 key。
function normalizeBase(baseUrl) {
  return (baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '')
}

// 把目标 base 改写为同源代理 URL：/llm-proxy/{encodeURIComponent(origin)}/{path}
function proxyBase(baseUrl) {
  const u = new URL(baseUrl)
  return `/llm-proxy/${encodeURIComponent(u.origin)}${u.pathname}`
}

// 直连失败（网络层错误，通常是 CORS）时自动换代理重试
// opts: { method, body, signal }
export async function smartFetch(path, settings, opts = {}) {
  const base = normalizeBase(settings.baseUrl)
  const headers = { ...(opts.headers || {}) }
  if (settings.apiKey) headers.Authorization = `Bearer ${settings.apiKey}`
  const reqOpts = { method: opts.method || 'GET', headers, signal: opts.signal }
  if (opts.body != null) reqOpts.body = opts.body
  try {
    return await fetch(`${base}${path}`, reqOpts)
  } catch (e) {
    // 网络层失败 → 走代理兜底（用户主动取消时不再重试）
    if (opts.signal?.aborted) throw e
    return await fetch(`${proxyBase(base)}${path}`, reqOpts)
  }
}

// 拉取官方模型列表（/models），返回模型 ID 数组
export async function fetchModels(settings) {
  const res = await smartFetch('/models', settings)
  if (!res.ok) {
    // 尽量透传服务商返回的具体错误（如"套餐已过期"、key 无效等），便于定位问题在哪一侧
    let detail = ''
    try {
      const j = await res.json()
      detail = j?.error?.message || j?.message || ''
    } catch { /* 非 JSON 响应体，忽略 */ }
    throw new Error(
      `服务端返回 ${res.status}${detail ? '：' + detail : res.status === 401 ? '：Key 无效或未授权，请检查 API Key' : ''}`
    )
  }
  const data = await res.json()
  return (Array.isArray(data?.data) ? data.data : []).map(m => m.id).filter(Boolean)
}

// 连通测试：请求 {base}/models，成功返回延迟与模型列表
export async function testConnection(settings) {
  const t0 = performance.now()
  const models = await fetchModels(settings)
  return { latency: Math.round(performance.now() - t0), models }
}
