// EdgeOne Pages Functions：LLM 无状态代理（生产环境）
// 与开发环境 vite.config.js 中的 llmProxyMiddleware 行为一致：
//   /llm-proxy/{encodeURIComponent(目标origin)}/{剩余路径}?{query}
// 只做转发，不存储任何 key；仅允许公网 https 目标（防 SSRF）。
const PRIVATE_HOST = /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?)$/

function guardOrigin(originStr) {
  let u
  try { u = new URL(originStr) } catch { throw new Error('非法目标地址') }
  if (u.protocol !== 'https:') throw new Error('代理只支持 https 目标')
  if (PRIVATE_HOST.test(u.hostname)) throw new Error('禁止转发到内网地址')
  return u
}

async function forward(request, params) {
  const parts = params.path || []
  if (!parts.length) return json({ error: { message: '缺少目标地址' } }, 400)
  let origin
  try {
    origin = guardOrigin(decodeURIComponent(parts[0]))
  } catch (e) {
    return json({ error: { message: e.message } }, 400)
  }
  const incoming = new URL(request.url)
  const targetUrl = origin.origin.replace(/\/+$/, '') + '/' + parts.slice(1).join('/') + incoming.search
  const headers = {}
  if (request.headers.get('authorization')) headers['authorization'] = request.headers.get('authorization')
  if (request.headers.get('content-type')) headers['content-type'] = request.headers.get('content-type')
  const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer()
  const resp = await fetch(targetUrl, { method: request.method, headers, body })
  return new Response(resp.body, {
    status: resp.status,
    headers: { 'content-type': resp.headers.get('content-type') || 'application/json' }
  })
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } })
}

export async function onRequestGet(ctx) { try { return await forward(ctx.request, ctx.params) } catch (e) { return json({ error: { message: '代理转发失败：' + e.message } }, 502) } }
export async function onRequestPost(ctx) { try { return await forward(ctx.request, ctx.params) } catch (e) { return json({ error: { message: '代理转发失败：' + e.message } }, 502) } }
