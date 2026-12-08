import { ref } from 'vue'

// 聊天区自动滚动：
// - 流式期间用 requestAnimationFrame 批量贴底（直接改 scrollTop，瞬时无动画，
//   避免每个 delta 都触发一次平滑滚动动画互相打断导致"追不上"）
// - 用户向上滚动阅读时停止自动跟随（不打扰），悬浮"回到底部"按钮一键回来
export function useAutoScroll(chatEl) {
  const autoFollow = ref(true)
  let rafPending = false

  function onScroll() {
    const el = chatEl.value
    if (!el) return
    autoFollow.value = el.scrollHeight - el.scrollTop - el.clientHeight < 60
  }

  function scrollToBottom(force = false) {
    if (!force && !autoFollow.value) return
    if (rafPending) return
    rafPending = true
    requestAnimationFrame(() => {
      rafPending = false
      const el = chatEl.value
      if (!el) return
      el.scrollTop = el.scrollHeight
      autoFollow.value = el.scrollHeight - el.scrollTop - el.clientHeight < 60
    })
  }

  function jumpToBottom() {
    autoFollow.value = true
    scrollToBottom(true)
  }

  return { autoFollow, onScroll, scrollToBottom, jumpToBottom }
}
