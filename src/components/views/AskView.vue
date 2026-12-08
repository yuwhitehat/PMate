<script setup>
import { ref, computed, nextTick } from 'vue'
import { store } from '../../lib/store'
import { db, loadMessages, addMessage } from '../../lib/db'
import { streamChatCompletion } from '../../lib/chat'
import { streamState, startStream, appendStream, endStream, setAborter, getAborter } from '../../lib/streaming'
import { ASK_SYSTEM } from '../../lib/prompts'
import { routeKnowledge, looksLikeKnowledgeQuestion } from '../../lib/knowledge'
import { getTruthBoundariesContext } from '../../lib/contracts'
import { renderMd } from '../../lib/md'
import ModelBar from '../ModelBar.vue'
import { useAutoScroll } from '../../lib/useAutoScroll'

// 知识答疑会话：projectId = 0（独立于任何项目的答疑频道，同样持久化在本地）
const ASK_PID = 0

const input = ref('')
const inputEl = ref(null)
const messages = ref([])
const errorMsg = ref('')
const lastSources = ref(null)   // 最近一次回答的知识出处（渲染出处卡）
const lastQA = ref(null)        // 最近一次问答 {q, a}，供"带入项目讨论"使用
let currentRouteMeta = null     // 当前回答的知识出处（随回复一起落库）
const chatEl = ref(null)
const { autoFollow, onScroll, scrollToBottom, jumpToBottom } = useAutoScroll(chatEl)

// 流式状态是模块级共享单例（streaming.js）：切标签页销毁重建后仍能恢复"回复中"显示
const streaming = computed(() => !!streamState[ASK_PID])
const streamText = computed(() => streamState[ASK_PID]?.text || '')

// renderMd 统一走 src/lib/md.js（含中文加粗兼容修复）

loadMessages(ASK_PID).then(ms => { messages.value = ms; scrollToBottom(true) })

const chips = [
  '什么是 MVP？',
  '洞察阶段该怎么找反证？',
  '评测红线是什么意思？',
  '灰度发布要怎么设计？'
]

async function buildContext(query) {
  // 知识检索：对用户只呈现三种结果——有据引用 / 需要澄清一句 / 没有则联网+如实说明
  let route = null
  try { route = await routeKnowledge(query) } catch { /* 检索失败不阻塞回答 */ }
  let system = ASK_SYSTEM
  lastSources.value = null
  currentRouteMeta = null
  if (route?.status === 'published') {
    system += `\n\n【知识库依据（本次回答必须优先依据以下原文）】\n知识单元：${route.unitLabel}《${route.title}》\n${route.sections.map(s => `【${s.heading}】\n${s.body}`).join('\n\n')}\n\n回答要求：① 以上材料能覆盖的问题，用材料回答并可引用其中表述；② 材料未覆盖的部分（包括联网检索、模型自身知识）必须明确标注"来自联网搜索"或"通用补充"，绝不与知识库内容混同；③ 不得声称知识库里存在它没有的内容。`
    lastSources.value = {
      sources: [{ label: route.unitLabel, unitTitle: route.title, heading: route.sections.map(s => s.heading).join(' / ') }],
      methods: route.methods || []
    }
    // 注意：必须用原始数据直接构造纯对象，不能 { ...lastSources.value }——
    // ref 读出来的值是深层响应式 Proxy，嵌套数组无法被 IndexedDB 结构化克隆（DataCloneError）
    currentRouteMeta = {
      sources: [{ label: route.unitLabel, unitTitle: route.title, heading: route.sections.map(s => s.heading).join(' / ') }],
      methods: [...(route.methods || [])]
    }
  } else if (route?.status === 'needs_clarification') {
    system += `\n\n【检索结果：需要澄清】知识库里可能有相关内容，但方向不明确。先只问一个最必要的澄清问题来定位，不要强行回答。`
  } else if (looksLikeKnowledgeQuestion(query)) {
    // 知识库没有（含已登记但无依据、超纲新话题）：联网 + 如实说明，不使用任何内部术语
    const searchNote = store.settings.webSearch
      ? '平台已请求联网检索（若当前服务商支持），如检索成功请在回答中标注"来自联网搜索"；'
      : ''
    system += `\n\n【本次回答的性质声明】知识库中没有这个问题的直接依据。回答时必须在开头用一句话说明："这个话题知识库里没有现成内容，${searchNote}以下回答基于联网结果/我的通用知识，重要决策请再核实。"然后正常回答；有把握的正常讲，没把握的明说；严禁生成"知识出处"之类的信息。`
  }
  // 平台合同（真值边界原文）：最高优先级行为约束
  let contractCtx = ''
  try { contractCtx = await getTruthBoundariesContext() } catch { /* 加载失败不阻塞 */ }
  return [
    { role: 'system', content: system },
    ...(contractCtx ? [{ role: 'system', content: contractCtx }] : []),
    ...messages.value.slice(-14).map(m => ({ role: m.role, content: m.content.slice(0, 6000) }))
  ]
}

// 输入框自动增高（多行换行显示，封顶 160px 内部滚动）
function autoGrow() {
  const el = inputEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 160) + 'px'
}

async function onSend() {
  if (streaming.value) return
  const text = input.value.trim()
  if (!text) return
  input.value = ''
  nextTick(() => { if (inputEl.value) inputEl.value.style.height = 'auto' })

  const um = { projectId: ASK_PID, role: 'user', content: text, createdAt: Date.now() }
  messages.value.push(um)
  await addMessage(um)
  scrollToBottom()

  startStream(ASK_PID)
  errorMsg.value = ''
  setAborter(ASK_PID, new AbortController())
  try {
    await streamChatCompletion({
      settings: store.settings,
      messages: await buildContext(text),
      onDelta: (d) => { appendStream(ASK_PID, d); scrollToBottom() },
      signal: getAborter(ASK_PID).signal
    })
    const am = { projectId: ASK_PID, role: 'assistant', content: streamState[ASK_PID]?.text || '（空回复）', createdAt: Date.now(), meta: currentRouteMeta }
    am.id = await addMessage(am)
    messages.value.push(am)
    lastQA.value = { q: text, a: am.content }
  } catch (e) {
    if (e.name === 'AbortError') {
      const partialText = streamState[ASK_PID]?.text || ''
      if (partialText.trim()) {
        const partial = { projectId: ASK_PID, role: 'assistant', content: partialText + '\n\n*（已停止生成）*', createdAt: Date.now() }
        messages.value.push(partial)
        await addMessage(partial)
      }
    } else {
      errorMsg.value = e.message
    }
  } finally {
    endStream(ASK_PID)
    scrollToBottom()
  }
}

function onStop() { getAborter(ASK_PID)?.abort() }

// 带入项目讨论：带问题文本跳到工作台输入框
function bringToProject() {
  if (!lastQA.value) return
  store.transferText = `把这个问题带入项目讨论：${lastQA.value.q}`
  store.tab = 'home'
}
</script>

<template>
  <div class="view active chatview">
    <div class="chat-wrap">
    <div class="chat" ref="chatEl" @scroll="onScroll">
      <div v-if="!messages.length && !streaming" class="view-note" style="margin-top:0;">
        问产品方法问题，答不了的我会直说。历史问答会保存在你的浏览器里。
      </div>
      <div v-for="(m, i) in messages" :key="m.id ?? 'm' + i"
           class="bubble" :class="m.role === 'user' ? 'user' : 'ai'">
        <div v-if="m.role === 'assistant'" class="who">知识答疑</div>
        <div class="md" v-html="renderMd(m.content)"></div>
      </div>
      <div v-if="streaming" class="bubble ai">
        <div class="who">知识答疑 · 正在输入<span class="cursor">▌</span></div>
        <div class="md" v-html="renderMd(streamText)"></div>
      </div>

      <!-- 回复中断提示：最后一条是用户消息且答疑频道没有活跃流 -->
      <div v-if="messages.length && messages[messages.length - 1].role === 'user' && !streaming" class="view-note">
        ⏸ 上一条消息还没有收到回复（可能因离开页面而中断了生成），直接重新发送即可继续。
      </div>

      <!-- 知识出处卡（检索命中时显示） -->
      <div v-if="lastSources && !streaming" class="know-card">
        <h4>📎 知识出处（可回查）</h4>
        <div class="kv"><span class="k">知识单元：</span><span>{{ lastSources.sources[0].label }}《{{ lastSources.sources[0].unitTitle }}》</span></div>
        <div class="kv" v-if="lastSources.sources[0].heading"><span class="k">相关小节：</span><span>{{ lastSources.sources[0].heading }}</span></div>
        <div class="kv" v-if="lastSources.methods?.length"><span class="k">方法编号：</span><span>{{ lastSources.methods.join('、') }}</span></div>
        <div class="note-actions">
          <button class="btn btn-sm" @click="bringToProject">⤴ 带入项目讨论</button>
        </div>
      </div>
    </div>

    <!-- 用户上滑离开底部时的悬浮按钮 -->
    <button v-if="!autoFollow" class="jump-bottom" @click="jumpToBottom">
      {{ streaming ? '↓ 回到底部 · 回复中' : '↓ 回到底部' }}
    </button>
    </div>

    <div v-if="errorMsg" class="conn-result fail" style="margin-top:14px;">
      ✗ {{ errorMsg }}
      <a href="#" style="color:var(--stamp-red); margin-left:6px;" @click.prevent="errorMsg = ''">关闭</a>
    </div>

    <div class="input-bar">
      <textarea class="input-mock" v-model="input" ref="inputEl" rows="1"
        placeholder="问一个产品方法问题…（Enter 发送，Shift+Enter 换行）"
        @keydown.enter.exact.prevent="onSend" @input="autoGrow"></textarea>
      <button v-if="streaming" class="btn" @click="onStop">■ 停止</button>
      <button v-else class="btn btn-primary" @click="onSend">提问</button>
    </div>
    <div class="chips">
      <span class="chips-label">你可以试试：</span>
      <button class="chip" v-for="c in chips" :key="c" @click="input = c">{{ c }}</button>
    </div>
    <ModelBar />
    <div class="view-note">知识库已接入：14 个知识单元、352 条登记问答路由；命中时回答附知识出处，未命中的问题如实说明，不硬凑。</div>
  </div>
</template>
