// Markdown 渲染统一入口（工作台与知识答疑共用）
import { marked } from 'marked'
import DOMPurify from 'dompurify'

marked.setOptions({ breaks: true, gfm: true })

// CommonMark 的强调定界符规则按西文设计：** 后紧跟中文标点（「、（、【、：等）且
// 前一个字符是汉字时，这对 ** 不被视为"可开启加粗"的定界符，结果加粗原样输出成星号。
// 修复：把内容含中日韩字符的 **加粗** 预编译为 <strong> 内联 HTML——
// marked 对内联 HTML 原样放行，DOMPurify 兜底消毒；纯英文/数字的 ** 仍走原生解析不受影响
const CJK_RE = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef\u2013-\u2026\u00b7]/
const FENCE_SPLIT_RE = /(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`)/g

// 只对围栏/行内代码之外的部分做替换——代码块里的 ** 是展示原文，
// 转成 <strong> 反而会在代码块预览里裸露标签（ISS-31 的回归）
function fixCjkBold(text) {
  return text
    .split(FENCE_SPLIT_RE)
    .map((seg, i) => {
      if (i % 2 === 1) return seg // 捕获组命中的代码片段原样保留
      return seg.replace(/\*\*([^*\n]+)\*\*/g, (m, inner) =>
        CJK_RE.test(inner) ? `<strong>${inner}</strong>` : m
      )
    })
    .join('')
}

export function renderMd(text) {
  if (!text) return ''
  return DOMPurify.sanitize(marked.parse(fixCjkBold(text)))
}
