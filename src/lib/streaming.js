import { reactive } from 'vue'

// 跨视图共享的流式回复状态（按频道 id 键控）：
// 聊天视图是 v-if 条件渲染——切标签页即销毁重建，流式状态若存在组件实例的 ref 里，
// 离开再回来"正在回复中"就消失了，用户会误以为消息没发出而重发。
// 提升到模块级单例后：运行中的请求在闭包里继续更新这份状态，新实例挂载时按 pid 接上显示。
// key 为频道 id（真实项目 UUID / -1 想法频道 / 0 答疑频道），支持两个频道同时流式互不干扰
export const streamState = reactive({})

export function startStream(pid) {
  streamState[pid] = { text: '' }
}

export function appendStream(pid, delta) {
  const s = streamState[pid]
  if (s) s.text += delta
}

export function endStream(pid) {
  delete streamState[pid]
  aborters.delete(pid)
}

// 每个频道独立的中断控制器
const aborters = new Map()
export function setAborter(pid, a) { a ? aborters.set(pid, a) : aborters.delete(pid) }
export function getAborter(pid) { return aborters.get(pid) }
