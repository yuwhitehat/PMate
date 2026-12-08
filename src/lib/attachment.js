// 附件解析器：纯浏览器本地解析，内容只进对话上下文，不上传任何服务器
// - .md/.txt/.csv/.json → 直接读文本
// - .docx → mammoth（浏览器版）提取正文
// - .pdf  → pdf.js 提取文本层（扫描件无文本层时如实告知，不做 OCR）
// - .xlsx/.xls → SheetJS 逐工作表转制表符文本
// - 图片/PPT/旧版 .doc → 暂不支持内容解析，如实说明，按文件名理解
// 解析库全部动态 import：独立 chunk，用户没用到对应类型就不下载，不增主包体积
//
// 图片视觉输入说明（2026-12-07 决策下线）：qwen3.7-plus 等模型本身支持视觉（官方文档确认），
// 但 token-plan 套餐端点对带图请求持续拒绝（去联网/剥图两级重试均失败，根因未能定位——临时 key
// 已收回无法复现）。待拿到可复现环境后可按 git 历史（ISS-26 降级梯子 + imageToDataUrl）恢复

const TEXT_CAP = 12000       // 单附件进入上下文的字符上限
const PDF_MAX_PAGES = 60
const XLSX_MAX_ROWS = 200

const cap = (t) => t.length > TEXT_CAP ? t.slice(0, TEXT_CAP) + '\n…（内容过长已截断）' : t

// 返回 { ok, text, note }：ok=true 时 text 为进入上下文的正文；ok=false 时 note 为如实说明
export async function parseAttachment(file) {
  const lower = (file.name || '').toLowerCase()
  try {
    if (/\.(md|txt|csv|json)$/i.test(lower)) return { ok: true, text: cap(await file.text()) }
    if (/\.docx$/i.test(lower)) return await parseDocx(file)
    if (/\.pdf$/i.test(lower)) return await parsePdf(file)
    if (/\.(xlsx|xls)$/i.test(lower)) return await parseXlsx(file)
    if (/\.(png|jpe?g|webp|gif)$/i.test(lower)) {
      return { ok: false, note: '图片内容解析暂不支持，本次按文件名理解' }
    }
    if (/\.doc$/i.test(lower)) {
      return { ok: false, note: '旧版 .doc 格式暂不支持，请另存为 .docx 后重新上传' }
    }
    if (/\.pptx?$/i.test(lower)) {
      return { ok: false, note: 'PPT 内容解析暂不支持，本次先按文件名理解' }
    }
    return { ok: false, note: '该类型暂不支持内容解析，本次先按文件名理解' }
  } catch (e) {
    return { ok: false, note: `解析失败（${e.message || e}），本次先按文件名理解` }
  }
}

async function parseDocx(file) {
  const mod = await import('mammoth/mammoth.browser.min.js')
  const mammoth = mod.default ?? mod
  const buf = await file.arrayBuffer()
  const r = await mammoth.extractRawText({ arrayBuffer: buf })
  const text = (r.value || '').trim()
  if (!text) return { ok: false, note: '未提取到文本内容（可能是空文档或纯图片版式）' }
  return { ok: true, text: cap(text) }
}

async function parsePdf(file) {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const buf = await file.arrayBuffer()
  const doc = await pdfjs.getDocument({ data: buf }).promise
  const maxPages = Math.min(doc.numPages, PDF_MAX_PAGES)
  const parts = []
  for (let i = 1; i <= maxPages; i++) {
    const page = await doc.getPage(i)
    const tc = await page.getTextContent()
    const text = tc.items.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim()
    if (text) parts.push(`【第 ${i} 页】${text}`)
  }
  if (!parts.length) {
    return { ok: false, note: `PDF 共 ${doc.numPages} 页但没有可提取的文本层（可能是扫描件/图片版 PDF），暂不支持 OCR` }
  }
  const head = `（PDF 共 ${doc.numPages} 页${maxPages < doc.numPages ? `，已提取前 ${maxPages} 页` : ''}）`
  return { ok: true, text: cap(head + '\n\n' + parts.join('\n\n')) }
}

async function parseXlsx(file) {
  const mod = await import('xlsx')
  const XLSX = mod.default ?? mod
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })
  const out = []
  for (const sheetName of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, raw: false, defval: '' })
    if (!rows.length) continue
    const shown = rows.slice(0, XLSX_MAX_ROWS)
    const more = rows.length > XLSX_MAX_ROWS ? `（已截取前 ${XLSX_MAX_ROWS} 行）` : ''
    out.push(`【工作表：${sheetName}｜共 ${rows.length} 行${more}】\n${shown.map(r => r.join('\t')).join('\n')}`)
  }
  if (!out.length) return { ok: false, note: '表格里没有数据行' }
  return { ok: true, text: cap(out.join('\n\n')) }
}
