<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { store, currentProject } from '../../lib/store'
import { db, loadMessages, addMessage, loadProjects, loadReports, newId } from '../../lib/db'
import { streamChatCompletion, parseAction, stripMarkers } from '../../lib/chat'
import { streamState, startStream, appendStream, endStream, setAborter, getAborter } from '../../lib/streaming'
import { parseAttachment } from '../../lib/attachment'
import { workbenchSystem, STAGES } from '../../lib/prompts'
import { getStageContext } from '../../lib/skills'
import { getTruthBoundariesContext } from '../../lib/contracts'
import { routeKnowledge, looksLikeKnowledgeQuestion } from '../../lib/knowledge'
import { renderMd } from '../../lib/md'
import ModelBar from '../ModelBar.vue'
import { useAutoScroll } from '../../lib/useAutoScroll'

// renderMd 统一走 src/lib/md.js（含中文加粗兼容修复）

const input = ref('')
const inputEl = ref(null)
const fileInput = ref(null)
const attachedFiles = ref([])
const messages = ref([])
const errorMsg = ref('')
const pendingProject = ref(null) // 助手提议创建的项目名，等用户确认
let pendingProjectSource = ''    // 提议消息的全文（其中的【新想法小结】将作为新项目起点）
const pendingReport = ref(null)  // 助手提议放入报告页的产出 { name, format, source }
const pendingStage = ref(null)   // 助手提议进入的下一阶段（STAGES 条目）
const projCollapsed = ref(true)  // 项目面板默认折叠，给聊天区让空间

const cur = computed(() => currentProject())

// 无项目时的"新想法"频道：projectId = -1，消息也持久化；建项目后搬进新项目
const IDEA_PID = -1
const activePid = computed(() => cur.value?.id ?? IDEA_PID)
const hasProject = computed(() => !!cur.value)

// 流式状态是模块级共享单例（streaming.js）：切标签页销毁重建后仍能恢复"回复中"显示，
// 本视图只在自己频道有活跃流时展示
const streaming = computed(() => !!streamState[activePid.value])
const streamText = computed(() => streamState[activePid.value]?.text || '')

const chips = [
  '我有一个想法：帮团队自动写周报',
  '继续上次的项目',
  '什么是 MVP？',
  '把上一阶段的结论整理成报告'
]

const chatEl = ref(null)
const { autoFollow, onScroll, scrollToBottom, jumpToBottom } = useAutoScroll(chatEl)

async function loadChat() {
  messages.value = await loadMessages(activePid.value)
  await restorePendingActions()
  scrollToBottom(true) // 切换项目/首载：无条件贴底
  maybeBackfillMemory() // 记忆为空的老项目：后台自动回填（fire-and-forget，不阻塞）
}
watch(() => store.currentProjectId, loadChat, { immediate: true })

// 恢复未确认的动作卡：本组件是 v-if 条件渲染（切标签页/刷新即销毁重建），
// pendingProject/pendingReport/pendingStage 都是内存状态会丢失；
// 只要最后一条消息是含 ⯀ 标记的助手消息，就从中重建待确认卡片
// （memory_update 天然幂等，重放安全）
async function restorePendingActions() {
  const last = messages.value[messages.value.length - 1]
  if (!last || last.role !== 'assistant' || !last.content.includes('⯀')) return
  const { actions } = parseAction(last.content)
  await applyActions(actions, last.content)
}
// 挂载时 loadChat 可能先于 projects 加载完成（advance_stage 的相邻校验需要 cur），
// projects 就绪后再补一次恢复（幂等：恢复的是同一状态）
watch(() => store.projects.length, () => { if (messages.value.length) restorePendingActions() })

// ===== 记忆冷启动回填 =====
// 长记忆功能上线之前产生的项目（如早期建档的）记忆是空的：洞察阶段的讨论发生在
// 功能存在之前，没有任何机制补记——模型会"忘记"早已确认的目标用户等结论。
// 进入这类项目时自动从完整历史对话提取一次结构化记忆（幂等：仅在记忆为空时执行）
let memoryBusy = false
const backfillTried = new Set()
async function maybeBackfillMemory() {
  const p = cur.value
  if (!p || p.id === IDEA_PID || !store.settings.apiKey || streaming.value || memoryBusy) return
  if (messages.value.length < 8) return // 对话太少不值得提取
  const mem = p.memory
  if (mem && ((mem.facts?.length || 0) + (mem.conclusions?.length || 0) + (mem.blockers?.length || 0) + (mem.nextStep ? 1 : 0) > 0)) return
  if (backfillTried.has(p.id)) return
  backfillTried.add(p.id)
  memoryBusy = true
  const pid = p.id
  try {
    // 完整历史转写（assistant 剥标记/记忆块）；过长时保留头（建档目标）+尾（最近结论）
    let transcript = messages.value
      .map(m => `${m.role === 'user' ? '【用户】' : '【助手】'}${transcriptText(m)}`)
      .join('\n\n')
    if (transcript.length > 24000) transcript = transcript.slice(0, 4000) + '\n\n…（中间省略）…\n\n' + transcript.slice(-20000)
    const sys = `你是项目记忆整理器。从一段产品推进对话中提取结构化项目记忆，只输出一个 \`\`\`memory JSON 代码块（不要输出任何其他内容），字段：
{"add_facts": ["已确认事实，如目标用户、要解决的问题、约束"],"add_conclusions": ["已达成的关键结论"],"add_blockers": ["未决事项/阻塞"],"set_next_step": "当前下一步（一句话）"}
硬约束：只记用户确认过或双方实际讨论的内容，绝不推测编造；某类没有就给空数组；set_next_step 没有就给空字符串。`
    const text = await streamChatCompletion({
      settings: store.settings,
      messages: [
        { role: 'system', content: sys },
        { role: 'user', content: `以下是项目「${p.name}」从建档到现在的对话记录，请提取项目记忆：\n\n${transcript}` }
      ]
    })
    const act = parseAction(text).actions.find(a => a.type === 'memory_update')
    const d = act?.data || {}
    if ((d.add_facts?.length || 0) + (d.add_conclusions?.length || 0) + (d.add_blockers?.length || 0) > 0) {
      // 项目可能已切换：确认还是同一个才写入
      if (cur.value?.id !== pid) return
      await applyActions([{ type: 'memory_update', data: d }], '')
      await addMessage({
        projectId: pid, role: 'assistant',
        content: `📋 系统已从历史对话回填项目记忆（${d.add_facts?.length || 0} 条事实 / ${d.add_conclusions?.length || 0} 条结论 / ${d.add_blockers?.length || 0} 条未决）——这些内容产生于记忆功能上线之前，现已补记，之后的讨论不会再遗忘。`,
        createdAt: Date.now()
      })
      messages.value = await loadMessages(pid)
      scrollToBottom()
    }
  } catch { /* 回填失败静默：本会话不再重试（backfillTried 已记录），下次进入再试 */ }
  finally { memoryBusy = false }
}

// 接收"带入项目讨论"的文本：工作台是 v-if 条件渲染，切回来时才挂载，
// 必须用 immediate 在挂载时就读一次（否则答疑页先写入的值会被错过）
watch(() => store.transferText, (v) => {
  if (v) {
    input.value = v
    store.transferText = null
    autoGrow()
    nextTick(() => inputEl.value?.focus())
  }
}, { immediate: true })

function fillInput(c) {
  input.value = c
}

// 输入框自动增高（多行换行显示，封顶 160px 内部滚动）
function autoGrow() {
  const el = inputEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 160) + 'px'
}

function onPickFiles(e) {
  attachedFiles.value.push(...Array.from(e.target.files || []))
  e.target.value = ''
}

// 附件解析（src/lib/attachment.js）在 onSend 内联调用；此辅助把消息里的附件解析正文
// 拼回转写文本（报告生成/记忆回填用）——气泡里不显示解析全文，但转写需要完整信息
function transcriptText(m) {
  const base = m.role === 'assistant' ? parseAction(m.content).content : m.content
  return m.meta?.attachmentText ? `${base}\n\n${m.meta.attachmentText}` : base
}

async function buildContext(latestUserText) {
  const MAX = 16, CHAR_CAP = 6000
  // 历史里的 assistant 消息存的是原文（含 ⯀ 标记行，用于刷新后恢复确认卡），
  // 发给模型前剥离标记，保持上下文干净
  const history = messages.value.slice(-MAX).map(m => {
    // assistant 消息剥离标记行；user 消息并入 meta.attachmentText（附件解析正文——
    // 气泡里不显示解析全文，但上下文需要）
    let c = m.role === 'assistant' ? parseAction(m.content).content : m.content
    if (m.meta?.attachmentText) c = `${c}\n\n${m.meta.attachmentText}`
    if (c.length > CHAR_CAP) c = c.slice(0, CHAR_CAP) + '…（过长已截断）'
    return { role: m.role, content: c }
  })
  const ctx = [{ role: 'system', content: workbenchSystem(cur.value) }]
  // 平台合同（真值边界原文）：最高优先级行为约束——结论只认权威来源，禁止跨域改写
  try {
    const contractCtx = await getTruthBoundariesContext()
    if (contractCtx) ctx.push({ role: 'system', content: contractCtx })
  } catch { /* 合同加载失败不阻塞对话 */ }
  // 阶段技能常驻注入：只要在项目里（有当前阶段），每轮都带上该阶段的原版 SKILL.md 核心——
  // 之前是"用户消息提到阶段关键词才注入"，导致多数轮次助手身上没有阶段契约、行为发散
  if (cur.value?.stage) {
    try {
      const stageCtx = await getStageContext(cur.value.stage)
      if (stageCtx) ctx.push({ role: 'system', content: stageCtx })
    } catch { /* 技能加载失败不阻塞对话 */ }
  }
  // 知识检索注入：项目对话里问方法概念时，按原版路由四种状态处理
  try {
    const route = await routeKnowledge(latestUserText)
    if (route?.status === 'published') {
      ctx.push({
        role: 'system',
        content: `【知识库依据】用户的问题命中知识单元 ${route.unitLabel}《${route.title}》${route.matchedQaIds?.length ? `（登记问题 ${route.matchedQaIds.join('、')}）` : ''}：\n${route.sections.map(s => `【${s.heading}】\n${s.body}`).join('\n\n')}\n回答相关概念时优先依据以上原文，并自然地说明出处（如"知识单元 ${route.unitLabel}"）；材料未覆盖的部分明确标注是补充，绝不与知识库内容混同。${route.methods?.length ? '相关方法编号：' + route.methods.join('、') : ''}`
      })
    } else if (route?.status === 'needs_clarification') {
      ctx.push({
        role: 'system',
        content: `【检索结果：需要澄清】知识问题定位到了知识单元《${route.title}》但主题不明确。在回答前先只问一个最必要的澄清问题来定位主题，不要强行作答。`
      })
    } else if (route?.status === 'knowledge_not_ready') {
      ctx.push({
        role: 'system',
        content: `【知识台账结论】该问题在知识库中有登记但状态为"知识未就绪"（无已发布依据）。回答的开头必须先用一句话如实告知用户这一情况（如"这个话题知识库里有登记但还没有已发布的依据"），然后可简单说说一般理解，但必须声明"这不是知识库内容"，严禁生成知识出处。`
      })
    } else if (looksLikeKnowledgeQuestion(latestUserText)) {
      // 门控：只有知识型提问才注入性质声明——普通项目推进聊天（推进清单、阶段讨论）
      // 每轮都注入会让模型反复声明"基于通用知识"，刷屏且干扰主线。
      // 联网开启时不能说"基于通用知识"——enable_search 可能已生效（unresolved 分支的时效题正是联网的主战场）
      const note = settings.webSearch
        ? '【本次回答的性质声明】知识库未命中（正常，时效性/新话题会绕过知识库）。回答时必须在开头用一句话说明：“这个话题知识库里没有现成内容，平台已请求联网检索（若当前服务商支持），如检索成功请在回答中标注“来自联网搜索”；以下回答基于联网结果/我的通用知识，重要决策请再核实。”然后正常回答；有把握的正常讲，没把握的明说；严禁生成“知识出处”之类的信息。'
        : '【本次回答的性质声明】用户的问题没有命中本平台知识库（可能是较新或超出覆盖范围的话题）。涉及事实与方法结论时，自然地说明“这部分基于我的通用知识、未经平台知识库佐证”，并提醒重要决策需要另行核实；不要编造知识库出处。'
      ctx.push({ role: 'system', content: note })
    }
  } catch { /* 检索失败不阻塞对话 */ }
  // 阶段报告存档注入：报告归档后若不进上下文就是"孤岛"——模型不知道目标用户等已确认结论，
  // 会重新询问甚至请你手动贴回。注入最近两份报告正文（各截断），更早的报标题供按需索取
  try {
    const reps = (await loadReports(cur.value.id)).filter(r => r.kind === 'md')
    if (reps.length) {
      const CAP = 2500
      const recent = reps.slice(-2)
      const body = recent.map(r => `《${r.title}》：\n${r.content.length > CAP ? r.content.slice(0, CAP) + '…（已截断，全文在报告页）' : r.content}`).join('\n\n---\n\n')
      const older = reps.slice(0, -2).map(r => r.title)
      ctx.push({
        role: 'system',
        content: `【阶段报告存档（已在「报告」页归档的正式阶段产物）】\n${body}\n以上报告中的结论视为用户已确认的内容，引用时不必再向用户索要；${older.length ? `更早的报告还有《${older.join('》《')}》，需要时可请用户从报告页提供。` : ''}`
      })
    }
  } catch { /* 报告读取失败不阻塞对话 */ }
  return [...ctx, ...history]
}

async function onSend() {
  if (streaming.value) return
  if (!input.value.trim() && !attachedFiles.value.length) return

  // 组装消息内容：附件本地解析为文字；解析正文放 meta.attachmentText（随消息落库、
  // 发请求时并入上下文），气泡里只显示"输入 + 附件名标注"——解析全文刷进气泡会淹没对话。
  // 图片不支持解析（token-plan 端点拒绝视觉输入，2026-12-07 决策下线），按不支持类型如实标注
  const inputText = input.value.trim()
  const notes = []
  const parsedChunks = []
  for (const f of attachedFiles.value) {
    const r = await parseAttachment(f)
    if (r.ok) {
      notes.push(`【附件：${f.name}】（已解析，内容随消息提供给助手）`)
      parsedChunks.push(`【附件：${f.name}】\n${r.text}`)
    } else {
      notes.push(`【附件：${f.name}】（${r.note}）`)
    }
  }
  const content = [inputText, ...notes].filter(Boolean).join('\n\n')
  const attachmentText = parsedChunks.join('\n\n')
  input.value = ''
  attachedFiles.value = []
  nextTick(() => { if (inputEl.value) inputEl.value.style.height = 'auto' })
  const pid = activePid.value
  const userMsg = { projectId: pid, role: 'user', content, createdAt: Date.now(), ...(attachmentText ? { meta: { attachmentText } } : {}) }
  messages.value.push(userMsg)
  await addMessage(userMsg)
  scrollToBottom()

  // 流式请求（状态存模块级单例 streaming.js：切页销毁重建后新实例仍能看到"回复中"）
  startStream(pid)
  errorMsg.value = ''
  setAborter(pid, new AbortController())
  try {
    await streamChatCompletion({
      settings: store.settings,
      messages: await buildContext(content),
      onDelta: (d) => { appendStream(pid, d); scrollToBottom() },
      signal: getAborter(pid).signal
    })
    // 存库保存原文（含 ⯀ 标记行）：标记是"待确认动作"的真源，
    // 刷新/切页后据此恢复确认卡；渲染与发给模型时再剥离
    // 直接读共享状态里本频道的文本（不能用 streamText computed——它跟随当前查看的频道，
    // 用户流式期间切走项目时会读到别的频道）
    const raw = streamState[pid]?.text || ''
    const { actions } = parseAction(raw)
    const aiMsg = { projectId: pid, role: 'assistant', content: raw || '（空回复）', createdAt: Date.now() }
    messages.value.push(aiMsg)
    aiMsg.id = await addMessage(aiMsg) // 写回 id：确认/拒绝动作卡时要按 id 落库剥离标记
    await applyActions(actions, raw)
  } catch (e) {
    if (e.name === 'AbortError') {
      // 用户主动停止：保留已生成的部分（存原文，渲染层剥标记）
      const partialText = streamState[pid]?.text || ''
      if (partialText.trim()) {
        const partial = { projectId: pid, role: 'assistant', content: partialText + '\n\n*（已停止生成）*', createdAt: Date.now() }
        messages.value.push(partial)
        await addMessage(partial)
      }
    } else {
      errorMsg.value = e.message
    }
  } finally {
    endStream(pid)
    scrollToBottom() // 尊重用户当前位置：在上滑阅读则不打扰（有回到底部按钮）
  }
}

// 从助手原文中提取【新想法小结】块——建档 seed 只用小结正文，绝不带整轮原文：
// 标记可能出现在非小结轮（用户分多轮给名字/确认），整轮原文会混入"已建档"话术、
// 当前项目话题甚至 ⯀ 标记行——后者会让 restore 机制在新项目里复活建档卡（严重连锁 bug）
function extractIdeaSummary(content) {
  const m = content.match(/【新想法小结】\s*\n?([\s\S]*?)(?=\n【|\n---|\n⯀|$)/)
  return m ? m[1].trim() : ''
}
// 提取不到时向前回溯：真正的小结可能出现在更早的轮次（提议与同意分多轮的场景）
function findLatestIdeaSummary() {
  for (let i = messages.value.length - 1; i >= 0; i--) {
    const m = messages.value[i]
    if (m.role !== 'assistant') continue
    const s = extractIdeaSummary(m.content)
    if (s) return s
  }
  return ''
}

// 统一处理一轮回复里的动作标记（一轮可能出现多个：⯀入报告 + ⯀进阶段 + 记忆更新），逐个触发
// memory_update 幂等（add 去重 / set 覆盖 / remove 过滤），刷新后 restore 重放也安全
async function applyActions(actions, sourceContent) {
  for (const action of actions) {
    if (action.type === 'create_project') {
      pendingProject.value = action.name
      pendingProjectSource = extractIdeaSummary(sourceContent) || findLatestIdeaSummary()
    }
    if (action.type === 'save_report') pendingReport.value = { name: action.name, format: action.format, source: sourceContent }
    if (action.type === 'advance_stage') {
      // 只接受紧邻的下一个阶段（防止跳步），且必须与当前项目阶段相邻
      const curIdx = STAGES.findIndex(s => s.id === cur.value?.stage)
      const next = STAGES[curIdx + 1]
      if (cur.value && next && action.stage === next.id) pendingStage.value = next
    }
    if (action.type === 'memory_update' && cur.value && action.data && typeof action.data === 'object') {
      // 结构化项目记忆（对齐原项目 project.md）：合并规则 add 去重 / set 覆盖 / remove 过滤
      const prev = cur.value.memory || { facts: [], conclusions: [], blockers: [], nextStep: '' }
      const merge = (arr, items) => {
        const out = [...(arr || [])]
        for (const it of (items || [])) {
          if (typeof it === 'string' && it.trim() && !out.includes(it.trim())) out.push(it.trim())
        }
        return out
      }
      const mem = {
        facts: merge(prev.facts, action.data.add_facts),
        conclusions: merge(prev.conclusions, action.data.add_conclusions),
        blockers: (merge(prev.blockers, action.data.add_blockers)).filter(x => !(action.data.remove_blockers || []).includes(x)),
        nextStep: (typeof action.data.set_next_step === 'string' && action.data.set_next_step.trim())
          ? action.data.set_next_step.trim() : (prev.nextStep || ''),
        updatedAt: Date.now()
      }
      await db.projects.update(cur.value.id, { memory: mem })
      await loadProjectsRefresh()
    }
  }
}

// 用户确认或拒绝动作卡后，把该类 ⯀ 标记从库里剥掉（只剥处理的类型：
// 同轮其他标记对应的卡在刷新后仍能恢复）；memory 块已应用过，顺带剥离
async function stripActionsFromLastMsg(types) {
  const last = messages.value[messages.value.length - 1]
  if (last?.role === 'assistant' && last.id != null && (last.content.includes('⯀') || last.content.includes('```memory'))) {
    const content = stripMarkers(last.content, types)
    last.content = content
    await db.messages.update(last.id, { content })
  }
}

// 渲染时剥离 assistant 消息里的标记行（存的是原文）
function displayContent(m) {
  return m.role === 'assistant' ? parseAction(m.content).content : m.content
}

function onStop() { getAborter(activePid.value)?.abort() }

// 确认创建项目（对话式建项目的落地动作）
async function confirmCreateProject() {
  if (!pendingProject.value) return
  const name = pendingProject.value
  await stripActionsFromLastMsg(['create_project']) // 已确认：剥掉建项目标记，防止刷新后卡片复活
  // 关键：必须在 loadProjectsRefresh() 之前捕获当前是否在"新想法"频道——
  // 刷新项目列表后 currentProject() 会兜底指向新项目，hasProject 将永远为 true，
  // 搬运分支就再也不会执行（此前"建档后对话丢失"的根因）
  const wasIdeaChannel = !hasProject.value
  const id = await db.projects.add({
    id: newId(),
    name, stage: 'discover', stageLabel: STAGES[0].label,
    meta: '刚创建 · 0 条阶段产物', dot: '▽', updatedAt: Date.now()
  })
  await loadProjectsRefresh()
  pendingProject.value = null
  // 想法频道的对话整体搬进新项目（上下文不丢），并补一条承接消息
  if (wasIdeaChannel) {
    const ideaMsgs = await loadMessages(IDEA_PID)
    for (const m of ideaMsgs) {
      // meta（附件解析正文）随消息一起搬，建档后上下文不丢附件内容
      await addMessage({ projectId: id, role: m.role, content: m.content, createdAt: m.createdAt, meta: m.meta })
    }
    await db.messages.where('projectId').equals(IDEA_PID).delete()
    await addMessage({ projectId: id, role: 'assistant', content: `✅ 项目「${name}」已创建——我们刚才聊的内容都完整保留在上面，这就是这个项目的起点。接着往下聊吧：你可以直接说想先做哪一步，或者问我建议。`, createdAt: Date.now() })
  } else {
    // 在某个项目对话中聊起新想法：以提议消息里的【新想法小结】作为新项目起点，原项目对话保持不变
    const brief = (pendingProjectSource || '').trim()
    const originName = cur.value?.name || '原项目'
    const seed = brief
      ? `这个项目从项目「${originName}」的一次讨论开始。当时的想法小结：\n\n${brief}\n\n（完整讨论保留在项目「${originName}」中，随时可以回去看。）\n\n我们接着这个想法继续：现在处于 **${STAGES[0].label}**——基于上面的小结，先从你目前最想确认的一点开始聊。`
      : `项目「${name}」已创建（本地）。我们现在处于 **${STAGES[0].label}**——先聊聊：这个产品给谁用？解决他们什么麻烦？你目前了解到的真实情况有哪些？`
    await addMessage({ projectId: id, role: 'assistant', content: seed, createdAt: Date.now() })
  }
  pendingProjectSource = ''
  // 切换到新项目
  store.currentProjectId = id
  await loadChat()
  scrollToBottom()
}

async function loadProjectsRefresh() {
  store.projects = await loadProjects()
}

async function dismissProject() {
  await stripActionsFromLastMsg(['create_project']) // 记住拒绝：剥掉建项目标记，刷新后不再弹这张卡
  pendingProject.value = null
}

// 删除项目：项目 + 全部对话 + 报告一并删除（不可恢复，须二次确认）
async function removeProject(p) {
  if (!confirm(`删除项目「${p.name}」？\n\n该项目的全部对话与报告产物将一并删除，删除后不可恢复（建议先在「设置」导出数据备份）。`)) return
  await db.projects.delete(p.id)
  await db.messages.where('projectId').equals(p.id).delete()
  await db.reports.where('projectId').equals(p.id).delete()
  await loadProjectsRefresh()
  // 删除的是当前项目 → 切到剩余的第一个，或回到"新想法"频道
  if (store.currentProjectId === p.id) {
    store.currentProjectId = store.projects[0]?.id ?? null
    await loadChat()
  }
}

// ===== 报告页收纳（对话产物归档）=====
// 从助手消息里提取产物内容：html 取最后一个 ```html 代码块（缺失则取全文），
// 不像完整 HTML 时包一层离线外壳；md 优先取最后一个 ```markdown 代码块
// （提示词规定报告全文必须写在当轮代码块里，防止归档到过渡性对话文本），缺失则退回全文
// 无论哪种来源，都要剥掉混入产物里的对话性内容（下一动作、收纳提议等）——
// 提示词禁止但模型不一定守约，代码层兜底
function stripReportMeta(md) {
  const lines = md.split('\n')
  // 从尾部剥离：空行 / ⯀ 标记行 / "下一动作"行 / 收纳提议句；分隔线（---）只在已见到元话语时连带删除
  let sawMeta = false
  for (let i = lines.length - 1; i >= 0; i--) {
    const t = lines[i].trim()
    if (!t) { lines.splice(i, 1); continue }
    const meta = /^⯀/.test(t)
      || /^\*?\*?下一动作/.test(t)
      || (/「报告」页/.test(t) && /(存入|放入|导入|下载|生成)/.test(t))
      || /^(这份报告|报告可以|可以先不用|需要的话)/.test(t)
    if (meta) { lines.splice(i, 1); sawMeta = true; continue }
    if (sawMeta && /^(-{3,}|_{3,}|\*{3,})$/.test(t)) { lines.splice(i, 1); continue }
    break
  }
  return lines.join('\n').trim()
}
function extractArtifact(source, format) {
  if (format === 'md') {
    const blocks = [...source.matchAll(/```(?:markdown|md)\s*\n([\s\S]*?)```/g)].map(m => m[1])
    const raw = (blocks.length ? blocks[blocks.length - 1] : source).trim()
    return stripReportMeta(raw)
  }
  if (format === 'html') {
    const blocks = [...source.matchAll(/```(?:html)?\s*\n([\s\S]*?)```/g)].map(m => m[1])
    const raw = (blocks.length ? blocks[blocks.length - 1] : source).trim()
    if (/<html[\s>]/i.test(raw)) return raw
    return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${pendingReport.value?.name || '原型'}</title>
<style>body{max-width:900px;margin:32px auto;padding:0 20px;font-family:"PingFang SC","Microsoft YaHei",sans-serif;line-height:1.7;color:#2b3430;}</style>
</head><body>
${raw}
</body></html>`
  }
  return source
}

async function confirmSaveReport() {
  if (!pendingReport.value) return
  await stripActionsFromLastMsg(['save_report']) // 已确认：剥掉入报告标记，防止刷新后卡片复活
  // 报告名规范化（代码层兜底，不依赖模型命名）：
  // ① 阶段总结类标题 → 统一规范为「项目名-阶段中文阶段总结」（清除旧称/英文阶段词/多余版本号）
  // ② 其余产物名剔除与项目名重复的片段（模型可能用项目旧称命名，出现「市场调研助手-调研助手-…」）
  // ③ 统一加项目名前缀
  const projName = (cur.value?.name || '').trim()
  const STAGE_CN_SHORT = { discover: '洞察', define: '收敛', design: '设计', demo: '原型', detect: '评测', drive: '上线' }
  // 阶段总结类的判定（避免误伤普通产物名）：显式"阶段总结/阶段报告"、旧英文阶段词、或"阶段中文+结论"组合（如「洞察结论」）
  const LEGACY_STAGE_RE = /\b(Discover|Define|Design|Demo|Detect|Drive)\b|(洞察|收敛|原型)结论/
  if (/阶段(总结|报告)/.test(pendingReport.value.name) || LEGACY_STAGE_RE.test(pendingReport.value.name)) {
    // 阶段归属判定：先看产物名，再看项目当前阶段的上一阶段（收尾报告通常指刚完成的阶段）
    let stageCN = null
    for (const [id, cn] of Object.entries(STAGE_CN_SHORT)) {
      if (new RegExp(`\\b${id}\\b`, 'i').test(pendingReport.value.name) || pendingReport.value.name.includes(cn)) { stageCN = cn; break }
    }
    if (!stageCN && cur.value) {
      // 名称里看不出阶段 → 归属为项目当前所处阶段的"上一个阶段"（收尾报告指向刚完成的阶段）
      const curIdx = STAGES.findIndex(s => s.id === cur.value.stage)
      const prev = curIdx > 0 ? STAGES[curIdx - 1] : STAGES[0]
      stageCN = STAGE_CN_SHORT[prev.id] || null
    }
    if (stageCN) pendingReport.value.name = `${projName}-${stageCN}阶段总结`
  }
  if (projName && pendingReport.value.name.includes(projName)) {
    pendingReport.value.name = pendingReport.value.name
      .split('-')
      .filter(seg => seg.trim() && !(seg.trim().length >= 2 && projName.includes(seg.trim())))
      .join('-')
  }
  if (projName && !pendingReport.value.name.includes(projName)) {
    pendingReport.value.name = `${projName}-${pendingReport.value.name}`
  }
  const { name, format, source } = pendingReport.value
  await db.reports.add({
    id: newId(),
    projectId: activePid.value, title: name, kind: format,
    content: extractArtifact(source, format),
    status: 'archived', checksum: null,
    createdAt: Date.now(), updatedAt: Date.now()
  })
  pendingReport.value = null
}

async function dismissSaveReport() {
  await stripActionsFromLastMsg(['save_report']) // 记住拒绝：剥掉入报告标记，刷新后不再弹这张卡
  pendingReport.value = null
}

// ===== 阶段推进（六阶推进法纪律：上一阶段有结论才允许进入下一阶段）=====
const genStageReport = ref(true)   // 进阶段确认卡上的勾选项：同时生成阶段总结报告
// 勾选项文案里的阶段短名 = 刚走完的阶段（报告总结的是它，不是即将进入的阶段）
const doneStageShort = computed(() => {
  const idx = STAGES.findIndex(s => s.id === cur.value?.stage)
  return idx >= 0 ? (STAGES[idx].label || '').split('·')[0].trim() : ''
})
const stageReportBusy = ref(false) // 后台整理报告中

// 后台整理阶段总结报告：不进对话流，基于项目全部对话历史直接产出 → 存入报告页
// 对话里只留一条短消息告知已归档，避免报告全文刷屏聊天区
async function generateStageReport(projectId, projName, stageMeta) {
  const history = await db.messages.where('projectId').equals(projectId).toArray()
  history.sort((a, b) => a.createdAt - b.createdAt)
  // assistant 消息剥标记/记忆块（转写不能带机器内容），user 消息并入附件解析正文
  const transcript = history
    .map(m => `${m.role === 'user' ? '【用户】' : '【助手】'}${transcriptText(m)}`)
    .join('\n\n')
  const short = (stageMeta.label || '').split('·')[0].trim() // 中文阶段短名（洞察/收敛/…）
  const sys = `你是报告整理器。把一段产品推进对话整理成「${stageMeta.label}」阶段的总结报告。
【输出规则（严格遵守）】
- 只输出 markdown 报告正文，不要开场白、不要结尾客套、不要代码围栏。
- 结构固定四节：## 本阶段目标 / ## 关键结论与依据 / ## 未决事项 / ## 给下一阶段的输入。
- 内容形式随内容性质自然选择：结构化信息（结论汇总、方案对比、指标清单）倾向用 markdown 表格，纯叙述用段落——以清晰易读为准，不做硬性规定。
- 结论必须来自对话中用户确认过或双方实际讨论的内容，绝不编造；对话里没有的写「未涉及」。
- 语气客观简洁，面向日后查阅。`
  const text = await streamChatCompletion({
    settings: store.settings,
    messages: [
      { role: 'system', content: sys },
      { role: 'user', content: `以下是项目「${projName}」从建档到现在的全部对话，请整理${short}阶段总结报告：\n\n${transcript}` }
    ]
  })
  const title = `${projName}-${short}阶段总结`
  await db.reports.add({
    id: newId(),
    projectId, title, kind: 'md',
    content: stripReportMeta(text.trim()), status: 'archived', checksum: null,
    createdAt: Date.now(), updatedAt: Date.now()
  })
  return title
}

async function confirmAdvanceStage() {
  if (!pendingStage.value || !cur.value) return
  await stripActionsFromLastMsg(['advance_stage']) // 已确认：剥掉进阶段标记，防止刷新后卡片复活
  const st = pendingStage.value
  const proj = cur.value
  // 报告总结的是"刚走完的阶段"（当前所处阶段），不是即将进入的阶段——
  // 否则收敛收尾的报告会被标成"设计阶段总结"（ISS-33）
  const doneStageMeta = STAGES.find(s => s.id === proj.stage) || st
  // 勾选了"生成阶段总结" → 先后台整理归档（失败不阻塞进阶段）
  // 去重守卫：报告页已有同名阶段总结（如用户刚通过 ⯀入报告 卡归档过）→ 跳过重复生成（ISS-33）
  if (genStageReport.value) {
    const dupTitle = `${proj.name}-${doneStageShort.value}阶段总结`
    const dupCount = await db.reports.where('projectId').equals(proj.id)
      .filter(r => r.title === dupTitle).count()
    if (dupCount > 0) {
      await addMessage({ projectId: proj.id, role: 'assistant', content: `📋 检测到报告页已有《${dupTitle}》，本次进入新阶段不再重复生成。`, createdAt: Date.now() })
    } else {
      stageReportBusy.value = true
      try {
        const title = await generateStageReport(proj.id, proj.name, doneStageMeta)
        await addMessage({ projectId: proj.id, role: 'assistant', content: `📋 已整理好阶段总结《${title}》并放入「报告」页，可随时下载。`, createdAt: Date.now() })
      } catch (e) {
        await addMessage({ projectId: proj.id, role: 'assistant', content: `⚠️ 阶段总结报告生成失败（${e.message}）。不影响进入新阶段，之后想生成随时说一声。`, createdAt: Date.now() })
      } finally {
        stageReportBusy.value = false
      }
    }
  }
  await db.projects.update(proj.id, {
    stage: st.id, stageLabel: st.label,
    meta: '阶段推进 · ' + new Date().toLocaleDateString('zh-CN'), updatedAt: Date.now()
  })
  await addMessage({ projectId: proj.id, role: 'assistant', content: `📍 我们进入 **${st.label}**。\n\n${st.intro}\n\n先从第一步开始，有不清楚的随时问我。`, createdAt: Date.now() })
  pendingStage.value = null
  genStageReport.value = true
  await loadProjectsRefresh()
  await loadChat()
  scrollToBottom()
}

async function dismissAdvanceStage() {
  await stripActionsFromLastMsg(['advance_stage']) // 记住拒绝：剥掉进阶段标记，刷新后不再弹这张卡
  pendingStage.value = null
}
</script>

<template>
  <div class="view active chatview">
    <div class="proj-panel" v-if="store.projects.length">
      <div class="proj-panel-title proj-toggle" @click="projCollapsed = !projCollapsed">
        我的项目（{{ store.projects.length }}）· 点击卡片切换当前项目
        <span class="proj-arrow">{{ projCollapsed ? '▾ 展开' : '▴ 收起' }}</span>
      </div>
      <div class="proj-strip" v-show="!projCollapsed">
        <div
          v-for="p in store.projects" :key="p.id"
          class="proj-card" :class="{ current: p.id === store.currentProjectId }"
          @click="store.currentProjectId = p.id"
        >
          <button class="proj-del" title="删除项目" @click.stop="removeProject(p)">del</button>
          <h3>{{ p.name }}</h3>
          <span class="stage-tag">{{ p.stageLabel }}</span>
          <div class="meta">{{ p.meta }}</div>
          <div class="clip-dot">{{ p.dot }}</div>
        </div>
      </div>
      <div class="proj-hint" v-if="!projCollapsed">随时在下面的对话框里聊聊你的想法，助手会问你是否把它建成一个项目，你同意后项目就会出现在这里。</div>
    </div>

    <div class="chat-title">
      <b>{{ cur?.name || '新想法（尚未建档）' }}</b>
      <span class="stage-tag" v-if="cur">{{ cur.stageLabel }}</span>
      <span>· {{ hasProject ? '与助手讨论这个项目' : '助手会引导你把想法聊清楚，再一起决定要不要建项目' }}</span>
    </div>

    <div class="chat-wrap">
      <div class="chat" ref="chatEl" @scroll="onScroll">
        <div v-if="!messages.length && !streaming" class="view-note" style="margin-top:0;">
          <template v-if="hasProject">继续上次的讨论，或输入新话题。</template>
          <template v-else>还没有项目。直接说说你的想法吧——比如"我想做一个帮小团队自动写周报的工具"，我会陪你把它聊成一个可执行的项目。</template>
        </div>
        <div v-for="(m, i) in messages" :key="m.id ?? 'm' + i"
             class="bubble" :class="m.role === 'user' ? 'user' : 'ai'">
          <div v-if="m.role === 'assistant'" class="who">项目助手</div>
          <div class="md" v-html="renderMd(displayContent(m))"></div>
        </div>

        <!-- 流式生成中的气泡（状态在共享单例里：切页再回来"回复中"依然在） -->
        <div v-if="streaming" class="bubble ai">
          <div class="who">项目助手 · 正在输入<span class="cursor">▌</span></div>
          <div class="md" v-html="renderMd(parseAction(streamText).content)"></div>
        </div>

        <!-- 回复中断提示：最后一条是用户消息且当前频道没有活跃流——
             说明上一轮回复没有完成（刷新页面/异常中断），引导重发而不是让用户疑惑 -->
        <div v-if="messages.length && messages[messages.length - 1].role === 'user' && !streaming" class="view-note">
          ⏸ 上一条消息还没有收到回复（可能因离开页面而中断了生成），直接重新发送即可继续。
        </div>

        <!-- 建项目确认卡片 -->
        <div v-if="pendingProject" class="know-card confirm-card">
          <h4>🗂 助手提议创建新项目</h4>
          <div class="kv"><span class="k">项目名：</span><span><b>{{ pendingProject }}</b></span></div>
          <div class="kv"><span class="k">起始阶段：</span><span>{{ STAGES[0].label }}</span></div>
          <div class="kv"><span class="k">起点说明：</span><span>{{ hasProject ? '助手刚写的【新想法小结】会作为新项目的起点；当前项目的对话保持不变' : '当前"新想法"频道的全部对话将完整搬入新项目' }}</span></div>
          <div class="note-actions">
            <button class="btn btn-sm btn-primary" @click="confirmCreateProject">✓ 确认创建</button>
            <button class="btn btn-sm" @click="dismissProject">先不用</button>
          </div>
        </div>

        <!-- 报告页收纳确认卡片 -->
        <div v-if="pendingReport" class="know-card confirm-card">
          <h4>📥 助手提议把这份产出放入「报告」页</h4>
          <div class="kv"><span class="k">名称：</span><span><b>{{ pendingReport.name }}</b></span></div>
          <div class="kv"><span class="k">格式：</span><span>{{ pendingReport.format === 'html' ? 'HTML（网页/原型，可直接打开）' : 'Markdown（文档）' }}</span></div>
          <div class="kv"><span class="k">说明：</span><span>放入后随时在「报告」页下载</span></div>
          <div class="note-actions">
            <button class="btn btn-sm btn-primary" @click="confirmSaveReport">✓ 放入报告页</button>
            <button class="btn btn-sm" @click="dismissSaveReport">先不用</button>
          </div>
        </div>

        <!-- 阶段推进确认卡片 -->
        <div v-if="pendingStage" class="know-card confirm-card">
          <h4>📍 助手建议进入下一阶段</h4>
          <div class="kv"><span class="k">目标阶段：</span><span><b>{{ pendingStage.label }}</b></span></div>
          <div class="kv"><span class="k">阶段说明：</span><span>{{ pendingStage.intro }}</span></div>
          <label class="kv gen-report-check">
            <input type="checkbox" v-model="genStageReport" :disabled="stageReportBusy" />
            <span>进入前自动整理<b>《{{ cur?.name }}-{{ doneStageShort }}阶段总结》</b>放入报告页</span>
          </label>
          <div class="note-actions">
            <button class="btn btn-sm btn-primary" :disabled="stageReportBusy" @click="confirmAdvanceStage">
              {{ stageReportBusy ? '⏳ 正在整理阶段报告…' : '✓ 进入该阶段' }}
            </button>
            <button class="btn btn-sm" :disabled="stageReportBusy" @click="dismissAdvanceStage">先不急，继续当前阶段</button>
          </div>
        </div>
      </div>

      <!-- 用户上滑离开底部时的悬浮按钮 -->
      <button v-if="!autoFollow" class="jump-bottom" @click="jumpToBottom">
        {{ streaming ? '↓ 回到底部 · 回复中' : '↓ 回到底部' }}
      </button>
    </div>

    <!-- 错误提示 -->
    <div v-if="errorMsg" class="conn-result fail" style="margin-top:14px;">
      ✗ {{ errorMsg }}
      <a href="#" style="color:var(--stamp-red); margin-left:6px;" @click.prevent="errorMsg = ''">关闭</a>
    </div>

    <div class="input-bar">
      <div class="tip">
        <button class="btn btn-icon" @click="fileInput?.click()">📎</button>
        <div class="tipbox"><b>支持上传的附件类型（本地解析，不上传服务器）：</b><br>文本：.md .txt .csv .json<br>文档：.docx（正文）· .pdf（文本层）<br>表格：.xlsx .xls（每个工作表前 200 行）<br>单个不超过 20MB。</div>
        <input ref="fileInput" type="file" multiple hidden
          accept=".md,.txt,.csv,.json,.docx,.pdf,.xlsx,.xls" @change="onPickFiles" />
      </div>
      <textarea class="input-mock" v-model="input" ref="inputEl" rows="1"
        placeholder="我有一个想法…（Enter 发送，Shift+Enter 换行）"
        @keydown.enter.exact.prevent="onSend" @input="autoGrow"></textarea>
      <button v-if="streaming" class="btn" @click="onStop">■ 停止</button>
      <button v-else class="btn btn-primary" @click="onSend">发送</button>
    </div>
    <div v-if="attachedFiles.length" class="attach-list">
      <span v-for="f in attachedFiles" :key="f.name" class="attach">📎 {{ f.name }}</span>
      <a href="#" style="font-size:12px; color:var(--ink-soft);" @click.prevent="attachedFiles = []">清空</a>
    </div>
    <div class="chips">
      <span class="chips-label">你可以试试：</span>
      <button class="chip" v-for="c in chips" :key="c" @click="fillInput(c)">{{ c }}</button>
    </div>
    <ModelBar />
    <div class="view-note">在这里也可以进行【知识答疑】——平台会自动检索知识库作答；知识库没覆盖的新话题，助手会如实说明回答依据。</div>
  </div>
</template>
