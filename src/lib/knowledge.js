// 知识检索引擎：原 aipm-assistant route_course.py（381 行确定性路由）的 JS 忠实移植
// ① SHA-256 台账校验 → ② QA 台账精确匹配 → ③ 显式单元引用 → ④ 全局主题路由 → ⑤ 标题评分兜底
// ⑥ 小节按 section-index 行号精确切取（不猜）→ needs_clarification / knowledge_not_ready 如实返回
const BASE = import.meta.env.BASE_URL + 'knowledge/course'

const cache = { text: {}, json: {}, yaml: {} }
async function getText(path) {
  if (!cache.text[path]) cache.text[path] = fetch(`${BASE}/${path}`).then(r => r.ok ? r.text() : null)
  return cache.text[path]
}
async function getYaml(path) {
  if (!cache.yaml[path]) cache.yaml[path] = getText(path).then(t => t ? import('js-yaml').then(m => m.load(t)) : null)
  return cache.yaml[path]
}
async function getJson(path) {
  if (!cache.json[path]) cache.json[path] = getText(path).then(t => t ? JSON.parse(t) : null)
  return cache.json[path]
}

// 归一化：NFKC + 小写 + 仅保留字母数字（与原版 _normalize_question 一致）
const normQ = s => [...(s || '').normalize('NFKC').toLowerCase()].filter(c => /\p{L}|\p{N}/u.test(c)).join('')

// 粗判是否知识型提问（未命中知识库时用于决定是否加"模型通用知识"声明）
export function looksLikeKnowledgeQuestion(text) {
  if (!text || text.length < 6) return false
  return /[?？]$/.test(text.trim()) ||
    /(什么是|是什么|怎么|如何|为什么|区别|该不该|要不要|哪个好|最新|现在|趋势|对比)/.test(text)
}

// ===== SHA-256 校验层（crypto.subtle） =====
const textHashCache = {}
async function sha256Hex(path) {
  if (!textHashCache[path]) {
    const text = await getText(path)
    if (!text) return null
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    textHashCache[path] = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
  }
  return textHashCache[path]
}

let ledgerCache = null
async function getLedger() {
  if (ledgerCache) return ledgerCache
  const text = await getText('course-checksums.sha256')
  const ledger = {}
  if (text) {
    for (const line of text.split('\n')) {
      if (!line.trim()) continue
      const [digest, , relative] = line.partition ? line.partition('  ') : split2(line)
      if (digest && relative) ledger[relative.trim()] = digest
    }
  }
  ledgerCache = ledger
  return ledger
}
function split2(line) {
  const i = line.indexOf('  ')
  return i >= 0 ? [line.slice(0, i), , line.slice(i + 2)] : [line]
}

const verifiedCache = {}
async function verifyFile(path) {
  if (verifiedCache[path] !== undefined) return verifiedCache[path]
  const ledger = await getLedger()
  const hex = await sha256Hex(path)
  verifiedCache[path] = !!hex && ledger[path] === hex
  return verifiedCache[path]
}

const REQUIRED = [
  'registry.yaml',
  'course-progress.yaml',
  'mappings/topic-course-map.yaml',
  'section-index.json',
  'qa-route-index.json'
]

const notReady = (error, extra = {}) => ({ status: 'knowledge_not_ready', error, sections: [], fallback: 'forbidden', ...extra })

// ===== ① QA 台账：归一化精确匹配 =====
async function qaMatches(query, qaIndex) {
  if (!qaIndex || qaIndex.schema_version !== 'aipm.knowledge.course-qa-route-index/v1') throw new Error('invalid qa route index')
  const counts = qaIndex.counts
  if (!counts || counts.total !== 352 || counts.resolved !== 310 || counts.knowledge_not_ready !== 42) {
    throw new Error('invalid qa route counts')
  }
  const nq = normQ(query)
  const matches = []
  for (const route of qaIndex.routes || []) {
    // 登记摘要自洽校验（构建器产出，浏览器端做轻量验证）
    if (route.normalized_question !== normQ(route.question)) throw new Error('invalid qa route digest')
    if (nq && route.normalized_question === nq) matches.push(route)
  }
  return matches
}

// ===== ③ 显式单元引用（w2s1 / w2-session1） =====
function explicitUnit(query) {
  const m = /w\s*(\d+)\s*(?:s|session)\s*(\d+)/i.exec(query)
  return m ? `w${Number(m[1])}-session${Number(m[2])}` : null
}

// ===== ④ 全局主题路由（topic-course-map） =====
async function globalTopicRoute(query, topicMap, index) {
  const qLower = query.toLowerCase()
  const nq = normQ(query)
  const sections = {}
  for (const s of index.sections || []) sections[s.section_id] = s
  const ranked = []
  for (const route of topicMap.topics || []) {
    let score = 0
    if (nq && (route.user_query_variants || []).some(v => normQ(v) === nq)) score += 10000
    for (const keyword of route.keywords || []) {
      const normalized = String(keyword).trim().toLowerCase()
      if (normalized && qLower.includes(normalized)) score += 20 + normalized.length
    }
    for (const token of (route.topic_id || '').toLowerCase().match(/[a-z0-9]+/g) || []) {
      if (token.length >= 2 && new RegExp(`(?<![a-z0-9])${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`).test(qLower)) {
        score += 10 + token.length
      }
    }
    const firstRef = (route.section_refs || [])[0]
    const heading = String((sections[firstRef] || {}).heading || '')
    for (const seg of heading.split(/[\s，：｜、；—]+/)) {
      const normalized = seg.trim().toLowerCase()
      if (normalized.length >= 2 && qLower.includes(normalized)) score += 5 + normalized.length
    }
    ranked.push({ score, unit: route.course_unit_id, topicId: route.topic_id, route })
  }
  ranked.sort((a, b) => b.score - a.score || (a.unit + a.topicId < b.unit + b.topicId ? -1 : 1))
  if (!ranked.length || ranked[0].score === 0) return null
  // 原版规则是"并列且不同即放弃"；按产品决策改为取第一候选（用户宁可得到回答，不啰嗦）
  return ranked[0].route
}

// ===== ⑤ 单元内选主题（_select_topic） =====
function selectTopic(query, manifest, routes) {
  const qLower = query.toLowerCase()
  const topics = {}
  for (const item of manifest.topics || []) topics[item.topic_id] = item
  const candidates = []
  for (const route of routes) {
    const topic = topics[route.topic_id] || {}
    let score = 0
    for (const keyword of topic.keywords || []) {
      if (String(keyword).toLowerCase() && qLower.includes(String(keyword).toLowerCase())) score += String(keyword).length
    }
    if (route.topic_id && qLower.includes(String(route.topic_id).toLowerCase())) score += 100
    candidates.push({ score, route })
  }
  if (!candidates.length) return null
  candidates.sort((a, b) => b.score - a.score)
  return (candidates[0].score > 0 || candidates.length === 1) ? candidates[0].route : null
}

// 单元编号映射（KB-01…，按 registry 顺序，去课程化显示）
let unitLabels = null
async function getUnitLabels(registry) {
  if (unitLabels) return unitLabels
  unitLabels = {}
  let n = 0
  for (const u of registry.units || []) unitLabels[u.course_unit_id] = `KB-${String(++n).padStart(2, '0')}`
  return unitLabels
}

// ===== 主入口 =====
// 时效性问题（最新/趋势/年份）直接绕过固定版知识库 → 走联网/声明路径
const RECENCY_RE = /最新|趋势|现在|今年|未来|近期|这两年|20(2[5-9])\s*年?/

export async function routeKnowledge(query) {
  const q = String(query ?? '').trim()
  if (RECENCY_RE.test(q)) {
    return { status: 'unresolved', recency: true, sections: [] }
  }
  try {
    // 台账 + 必需元数据校验
    const ok = (await Promise.all(REQUIRED.map(p => verifyFile(p)))).every(Boolean)
    if (!ok) return notReady('runtime_asset_hash_conflict')
    const [registry, progress, topicMap, index, qaIndex] = await Promise.all([
      getYaml('registry.yaml'), getYaml('course-progress.yaml'),
      getYaml('mappings/topic-course-map.yaml'), getJson('section-index.json'), getJson('qa-route-index.json')
    ])
    if (!registry || !progress || !topicMap || !index || !qaIndex) return notReady('runtime_index_invalid')
    const qaMatchesList = await qaMatches(q, qaIndex)

    const units = {}
    for (const item of registry.units || []) units[item.course_unit_id] = item
    const progressStates = {}
    for (const item of progress.units || []) progressStates[item.course_unit_id] = item.status

    const qaRoute = qaMatchesList[0] || null
    const matchedQaIds = qaMatchesList.map(i => i.qa_id)
    if (qaRoute && qaRoute.routing_status === 'knowledge_not_ready') {
      return notReady('qa_route_not_ready', { courseUnitId: qaRoute.course_unit_id, matchedQaIds, routeKind: 'qa_ledger' })
    }

    // 单元定位：QA 台账 → 显式引用 → 全局主题路由 → 标题评分
    let unitId = qaRoute ? qaRoute.course_unit_id : explicitUnit(q)
    let preferredRoute = null
    if (unitId == null && !qaRoute) {
      preferredRoute = await globalTopicRoute(q, topicMap, index)
      if (preferredRoute) unitId = preferredRoute.course_unit_id
    }
    if (unitId == null) {
      let best = null, bestScore = 0
      for (const item of Object.values(units)) {
        const score = (String(item.title || '').match(/[A-Za-z0-9_-]+|[\u4e00-\u9fff]{2,}/g) || [])
          .filter(token => q.toLowerCase().includes(token.toLowerCase())).length
        if (score > bestScore) { bestScore = score; best = item.course_unit_id }
      }
      unitId = bestScore > 0 ? best : null
    }
    if (!unitId || !units[unitId]) return { status: 'unresolved', error: 'course_unit_not_found', sections: [] }

    if (progressStates[unitId] !== units[unitId].status) {
      return notReady('publication_state_conflict', { courseUnitId: unitId })
    }
    const manifestRef = units[unitId].manifest_ref
    if (!(await verifyFile(manifestRef))) return notReady('runtime_asset_hash_conflict', { path: manifestRef })
    const manifest = await getYaml(manifestRef)
    if (!manifest || manifest.course_unit_id !== unitId || manifest.status !== units[unitId].status) {
      return notReady('unit_manifest_conflict', { courseUnitId: unitId })
    }
    if (units[unitId].status !== 'published') {
      return { status: units[unitId].status, courseUnitId: unitId, title: units[unitId].title, sections: [], fallback: 'forbidden' }
    }
    // 特定单元的权威合同（w6s1 / w6s2，与原版一致）
    if (unitId === 'w6-session1') {
      const roles = (manifest.canonical_bodies || []).map(b => b.role)
      if (roles.join() !== 'owner_article,final_script,owner_visual_companion' ||
          JSON.stringify(manifest.conflict_order) !== JSON.stringify(['owner_article', 'final_script', 'owner_visual_companion', 'classroom_real']) ||
          !(manifest.qa_sets || []).some(s => s.qa_type === 'classroom_real' && s.count === 9)) {
        return notReady('w6s1_authority_contract_conflict', { courseUnitId: unitId })
      }
    }
    if (unitId === 'w6-session2') {
      const roles = (manifest.canonical_bodies || []).map(b => b.role)
      const qaSets = {}
      for (const s of manifest.qa_sets || []) qaSets[s.qa_type] = s
      if (roles.join() !== 'owner_article' ||
          JSON.stringify(manifest.conflict_order) !== JSON.stringify(['owner_article', 'classroom_real', 'teaching_predicted']) ||
          qaSets.classroom_real?.count !== 21 || (qaSets.teaching_predicted?.count || 0) < 10) {
        return notReady('w6s2_authority_contract_conflict', { courseUnitId: unitId })
      }
    }

    // 主题路由：映射表与索引交叉验证 → QA 优先 → 全局路由 → 单元内选主题
    const mappedRoutes = (topicMap.topics || []).filter(r => r.course_unit_id === unitId)
    const indexed = {}
    for (const r of index.routes || []) indexed[`${r.course_unit_id}|${r.topic_id}`] = r
    const routes = []
    for (const mapped of mappedRoutes) {
      const ir = indexed[`${unitId}|${mapped.topic_id}`]
      if (!ir || JSON.stringify(ir.section_refs) !== JSON.stringify(mapped.section_refs)) {
        return notReady('topic_route_conflict', { courseUnitId: unitId, topicId: mapped.topic_id })
      }
      routes.push(mapped)
    }
    const route = qaRoute
      ? { topic_id: 'qa-ledger', section_refs: qaRoute.answer_section_ids }
      : (preferredRoute && routes.includes(preferredRoute) ? preferredRoute : selectTopic(q, manifest, routes))
    if (!route) {
      return { status: 'needs_clarification', courseUnitId: unitId, title: units[unitId].title, sections: [] }
    }

    // 小节加载：按 section-index 的行号精确切取（先验文件哈希）
    const sectionMap = {}
    for (const s of index.sections || []) sectionMap[s.section_id] = s
    const unitPrefix = manifestRef.split('/').slice(0, -1).join('/')
    if (qaRoute) {
      const authority = qaRoute.answer_authority_ref
      const expected = `${unitPrefix}/${authority}`
      const okAuthority = qaRoute.answer_section_ids.every(ref => sectionMap[ref] && sectionMap[ref].path === expected)
      if (!okAuthority) return notReady('qa_authority_conflict', { courseUnitId: unitId, matchedQaIds })
    }
    const canonicalContracts = {}
    for (const body of manifest.canonical_bodies || []) canonicalContracts[`${unitPrefix}/${body.path}`] = body
    const loaded = []
    const bodyCache = {}
    for (const ref of (route.section_refs || []).slice(0, 3)) {
      const section = sectionMap[ref]
      if (!section || section.course_unit_id !== unitId) {
        return notReady('section_reference_invalid', { courseUnitId: unitId, sectionRef: ref })
      }
      if (!(await verifyFile(section.path))) return notReady('section_hash_conflict', { courseUnitId: unitId, sectionRef: ref })
      const contract = canonicalContracts[section.path]
      if (contract && contract.runtime_sha256 !== section.sha256) {
        return notReady('manifest_section_hash_conflict', { courseUnitId: unitId, sectionRef: ref })
      }
      if (!bodyCache[section.path]) {
        const text = await getText(section.path)
        bodyCache[section.path] = text ? text.split('\n') : []
      }
      const lines = bodyCache[section.path]
      if (!Number.isInteger(section.start_line) || !Number.isInteger(section.end_line) ||
          section.start_line < 1 || section.end_line < section.start_line || section.end_line > lines.length) {
        return notReady('section_range_invalid', { courseUnitId: unitId, sectionRef: ref })
      }
      loaded.push({
        sectionRef: ref,
        heading: section.heading || '',
        body: lines.slice(section.start_line - 1, section.end_line).join('\n')
      })
    }

    // 方法编号（来源：manifest 主题的 method_refs，供出处卡展示）
    const topics = {}
    for (const t of manifest.topics || []) topics[t.topic_id] = t
    const methodRefs = (qaRoute
      ? [...new Set((qaRoute.answer_section_ids || [])
          .map(ref => topics[sectionMap[ref]?.topic_id])
          .filter(Boolean).flatMap(t => t.method_refs || []))]
      : (topics[route.topic_id]?.method_refs || []))

    const labels = await getUnitLabels(registry)
    return {
      status: 'published',
      courseUnitId: unitId,
      unitLabel: labels[unitId] || unitId,
      title: units[unitId].title,
      topicId: route.topic_id,
      sections: loaded,
      methods: methodRefs,
      routeKind: qaRoute ? 'qa_ledger' : 'topic',
      matchedQaIds
    }
  } catch (e) {
    return notReady('runtime_index_invalid', { detail: e.message })
  }
}

// 兼容旧调用方（AskView/WorkbenchView 迁移中）：统一入口
export const retrieveKnowledge = routeKnowledge
