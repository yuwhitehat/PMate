import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const PROXY_PREFIX = '/llm-proxy/'
const PRIVATE_HOST = /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?)$/

// 安全护栏：只允许转发到公网 https 地址（防 SSRF）
function guardOrigin(originStr) {
  let u
  try { u = new URL(originStr) } catch { throw new Error('非法目标地址') }
  if (u.protocol !== 'https:') throw new Error('代理只支持 https 目标')
  if (PRIVATE_HOST.test(u.hostname)) throw new Error('禁止转发到内网地址')
  return u
}

// 开发环境 LLM 代理中间件：与生产环境 EdgeOne Functions（functions/llm-proxy/）行为一致
// 约定：/llm-proxy/{encodeURIComponent(目标origin)}/{剩余路径}?{query}
// 无状态转发，不存储任何 key
function llmProxyMiddleware() {
  return {
    name: 'llm-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith(PROXY_PREFIX)) return next()
        try {
          const rest = req.url.slice(PROXY_PREFIX.length)
          const [encOrigin, ...pathParts] = rest.split('/')
          const origin = guardOrigin(decodeURIComponent(encOrigin))
          const incoming = new URL(req.url, 'http://local')
          const targetUrl = origin.origin.replace(/\/+$/, '') + '/' + pathParts.join('/') + incoming.search
          const headers = {}
          if (req.headers.authorization) headers['authorization'] = req.headers.authorization
          if (req.headers['content-type']) headers['content-type'] = req.headers['content-type']
          const body = ['GET', 'HEAD'].includes(req.method)
            ? undefined
            : await new Promise((resolve) => { const chunks = []; req.on('data', d => chunks.push(d)); req.on('end', () => resolve(Buffer.concat(chunks))) })
          const resp = await fetch(targetUrl, { method: req.method, headers, body })
          res.statusCode = resp.status
          res.setHeader('content-type', resp.headers.get('content-type') || 'application/json')
          res.end(Buffer.from(await resp.arrayBuffer()))
        } catch (e) {
          res.statusCode = 502
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ error: { message: '代理转发失败：' + e.message } }))
        }
      })
    }
  }
}

// base: './' 使构建产物可在任意静态托管路径下运行（EdgeOne Pages）
export default defineConfig({
  plugins: [vue(), llmProxyMiddleware()],
  base: './'
})
