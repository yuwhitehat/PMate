import Dexie from 'dexie'

// 本地数据库：所有用户数据只存浏览器 IndexedDB，不上传任何服务器
// 主键采用设备无关 UUID（crypto.randomUUID）：自增 id 在跨设备导入时会互相覆盖
// （每台浏览器都从 1 自增），UUID 出生即定，导入时按 id 合并天然正确
export const db = new Dexie('aipm-uuid')
db.version(1).stores({
  projects: 'id, name, stage, updatedAt',
  messages: 'id, projectId, role, createdAt',
  reports: 'id, projectId, status, updatedAt'
})

// 全部记录统一用 UUID 主键
export const newId = () => crypto.randomUUID()

// ===== 旧库迁移（一次性）=====
// 旧库（aipm-web）主键是各设备自增数字 id。Dexie 官方明确不建议原地变更主键
// （"Never change the primary keys of a table"），因此新建 UUID 库、把旧库数据
// 整体搬入：项目 id 换 UUID 并级联改写 messages/reports 的引用；demo 种子顺手清理；
// 旧库保留不删（零风险可回滚）。迁移在事务中执行，失败自动回滚、下次启动重试。
const LEGACY_DB_NAME = 'aipm-web'
export async function migrateFromLegacy() {
  const [p, m, r] = await Promise.all([db.projects.count(), db.messages.count(), db.reports.count()])
  if (p + m + r > 0) return // 新库已在用（迁移过或新用户）——幂等
  let exists = true
  try {
    const dbs = await indexedDB.databases()
    exists = (dbs || []).some(d => d.name === LEGACY_DB_NAME)
  } catch { /* browsers() 不可用时按存在处理，靠空库判定兜底 */ }
  if (!exists) return
  const legacy = new Dexie(LEGACY_DB_NAME)
  legacy.version(1).stores({ projects: '++id, name, stage, updatedAt', notes: '++id, createdAt', messages: '++id, projectId, role, createdAt' })
  legacy.version(2).stores({ projects: '++id, name, stage, updatedAt', messages: '++id, projectId, role, createdAt' })
  legacy.version(3).stores({ projects: '++id, name, stage, updatedAt', messages: '++id, projectId, role, createdAt', reports: '++id, projectId, status, updatedAt' })
  await legacy.open()
  const projects = (await legacy.projects.toArray()).filter(x => !x.demo)
  const keepIds = new Set(projects.map(x => x.id))
  const messages = await legacy.messages.toArray()
  const reports = await legacy.reports.toArray()
  await legacy.close()
  if (!projects.length && !messages.length) return // 旧库也是空的（全新用户）
  const pidMap = {}
  const newProjects = projects.map(x => { const id = newId(); pidMap[x.id] = id; return { ...x, id } })
  const newMessages = messages
    .filter(x => x.projectId === -1 || x.projectId === 0 || keepIds.has(x.projectId))
    .map(x => ({ ...x, id: newId(), projectId: pidMap[x.projectId] ?? x.projectId }))
  const newReports = reports
    .filter(x => keepIds.has(x.projectId))
    .map(x => ({ ...x, id: newId(), projectId: pidMap[x.projectId] }))
  await db.transaction('rw', db.projects, db.messages, db.reports, async () => {
    if (newProjects.length) await db.projects.bulkAdd(newProjects)
    if (newMessages.length) await db.messages.bulkAdd(newMessages)
    if (newReports.length) await db.reports.bulkAdd(newReports)
  })
}

// 早期版本的演示示例项目（demo: true）与旧库数据在首次启动时由 migrateFromLegacy 一并处理：
// 迁移时跳过 demo 项目（等价于清理），新库中不会再出现 demo 数据

// 存量项目标签迁移：旧版 stageLabel 用英文阶段词（如 "Define · 收敛范围"、"Discover · 阶段 1/6"），
// 用户可见命名已改为中文（洞察/收敛/设计/原型/评测/上线，六阶推进法）——加载时发现即重写落库（幂等）
const LEGACY_LABEL_MAP = [
  ['Discover · 判断机会', '洞察 · 判断机会'],
  ['Define · 收敛范围', '收敛 · 划定范围'],
  ['Design · 产品设计', '设计 · 行为规格'],
  ['Demo · 闭环验证', '原型 · 闭环验证'],
  ['Detect · 评测结论', '评测 · 可追溯结论'],
  ['Drive · 上线迭代', '上线 · 灰度迭代'],
  [/Discover/g, '洞察'], [/Define/g, '收敛'], [/Design/g, '设计'],
  [/Demo/g, '原型'], [/Detect/g, '评测'], [/Drive/g, '上线'],
  [/6D/g, '六阶']
]
function migrateStageLabel(label) {
  if (typeof label !== 'string' || !/6D|Discover|Define|Design|Demo|Detect|Drive/.test(label)) return null
  let out = label
  for (const [from, to] of LEGACY_LABEL_MAP) out = typeof from === 'string' ? out.split(from).join(to) : out.replace(from, to)
  return out
}

export async function loadProjects() {
  const projects = await db.projects.orderBy('updatedAt').reverse().toArray()
  for (const p of projects) {
    const label = migrateStageLabel(p.stageLabel)
    if (label !== null) {
      p.stageLabel = label
      db.projects.update(p.id, { stageLabel: label }) // 异步落库，下次加载不再进此分支
    }
  }
  return projects
}

// ===== 报告 =====
// 历史报告标题一次性迁移：命名改造前归档的标题含英文阶段词（如「市场调研助手-Discover阶段报告」），
// 加载时换成中文阶段短名（幂等，落库后不再进此分支）。只改标题，报告正文不动。
export async function loadReports(projectId) {
  const reports = await db.reports.where('projectId').equals(projectId).sortBy('updatedAt').then(rs => rs.reverse())
  for (const r of reports) {
    const title = migrateStageLabel(r.title)
    if (title !== null) {
      r.title = title
      db.reports.update(r.id, { title }) // 异步落库，下次加载不再进此分支
    }
  }
  return reports
}

// ===== 会话消息 =====
export async function loadMessages(projectId) {
  return db.messages.where('projectId').equals(projectId).sortBy('createdAt')
}

export async function saveMessage(projectId, role, content) {
  return db.messages.add({ id: newId(), projectId, role, content, createdAt: Date.now() })
}

// 写入 IndexedDB 前把对象深度纯化：
// Vue 的响应式 Proxy（ref/reactive 包装过的对象或其嵌套数组）无法被结构化克隆，
// 直接 add 会抛 DataCloneError。JSON 序列化一遍保证写入的永远是纯数据。
function toPlain(obj) {
  return JSON.parse(JSON.stringify(obj))
}

// 统一的消息写入入口（组件请用这个，不要直接 db.messages.add 可能含响应式嵌套的对象）
// 主键 UUID 在此处统一生成；返回 id 供调用方写回（动作卡剥离等需要按 id 落库更新）
export async function addMessage(msg) {
  const { meta, ...rest } = msg
  const id = newId()
  await db.messages.add({
    id,
    ...toPlain(rest),
    ...(meta ? { meta: toPlain(meta) } : {})
  })
  return id
}

// 导出全部本地数据为 JSON（备份用）：项目 + 全部对话消息 + 报告
// 排除 demo 标记的残留数据；两个独立频道必须保留：
//   projectId = -1 项目工作台的"新想法"频道、projectId = 0 知识答疑频道
export async function exportAll() {
  const allProjects = await db.projects.toArray()
  const projects = allProjects.filter(p => !p.demo)
  const keepIds = new Set(projects.map(p => p.id))
  const keepMsg = (m) => m.projectId === -1 || m.projectId === 0 || keepIds.has(m.projectId)
  const [allReports, allMessages] = await Promise.all([db.reports.toArray(), db.messages.toArray()])
  return {
    app: 'aipm-web',
    version: 3,
    exportedAt: new Date().toISOString(),
    projects,
    messages: allMessages.filter(keepMsg),
    reports: allReports.filter(r => keepIds.has(r.projectId))
  }
}

// 从 JSON 导入（合并写入：含全部对话消息）
// 兼容两种格式：
// - 新格式（UUID 主键）：直接 bulkPut 合并（幂等，重复导入不翻倍）
// - 旧格式（v3 早期：自增数字 id + demo 假项目）：检测到数字 id 时按迁移同款规则处理——
//   过滤 demo、项目换 UUID、消息/报告引用级联改写；否则假项目回潮、数字键混入 UUID 库
export async function importAll(data) {
  if (!data || data.app !== 'aipm-web') throw new Error('文件格式不正确：不是本平台导出的备份')
  const projects = (Array.isArray(data.projects) ? data.projects : []).filter(p => !p.demo)
  const messagesIn = Array.isArray(data.messages) ? data.messages : []
  const reportsIn = Array.isArray(data.reports) ? data.reports : []
  const legacy = projects.some(p => typeof p.id === 'number')
  if (!legacy) {
    if (projects.length) await db.projects.bulkPut(projects)
    if (messagesIn.length) await db.messages.bulkPut(messagesIn)
    if (reportsIn.length) await db.reports.bulkPut(reportsIn)
    return
  }
  const keepIds = new Set(projects.map(p => p.id))
  const pidMap = {}
  const newProjects = projects.map(p => { const id = newId(); pidMap[p.id] = id; return { ...p, id } })
  const messages = messagesIn
    .filter(m => m.projectId === -1 || m.projectId === 0 || keepIds.has(m.projectId))
    .map(m => ({ ...m, id: newId(), projectId: pidMap[m.projectId] ?? m.projectId }))
  const reports = reportsIn
    .filter(r => keepIds.has(r.projectId))
    .map(r => ({ ...r, id: newId(), projectId: pidMap[r.projectId] }))
  await db.transaction('rw', db.projects, db.messages, db.reports, async () => {
    if (newProjects.length) await db.projects.bulkPut(newProjects)
    if (messages.length) await db.messages.bulkPut(messages)
    if (reports.length) await db.reports.bulkPut(reports)
  })
}
