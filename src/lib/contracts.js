// 平台合同加载器：原版合同原文（verbatim）注入，作为对话的最高优先级行为约束
// 合同文件直接复制自 aipm-assistant/workspace/contracts/（移植原则：原功能原文复制）
const cache = {}

async function getText(path) {
  if (!cache[path]) {
    cache[path] = fetch(`${import.meta.env.BASE_URL}contracts/${path}`).then(r => r.ok ? r.text() : '')
  }
  return cache[path]
}

// 真值边界合同：每类信息只有一个权威来源，禁止跨域改写，违规拒绝写入
export async function getTruthBoundariesContext() {
  const raw = await getText('truth-boundaries.yaml')
  if (!raw) return ''
  return `【平台合同原文 · 真值边界（truth-boundaries，最高优先级）】
以下 YAML 是本平台的行为合同原文。执行要求：
- 每类信息只认合同指定的权威来源（authority）；其他来源声称的同类信息一律不作为事实采纳。
- 不同信息域之间禁止互相改写（cross_rewrite: forbidden）——不能把能力状态写成项目状态、不能把知识库状态写成进度结论。
- 违反本合同的动作 = 拒绝执行（on_violation: reject_without_write），宁可拒答也不越界。
- 合同中提到的平台文件路径（packages/...、$USER_DIR/...）在本 Web 端对应浏览器本地数据库中的同类数据；authority 指向的"唯一权威来源"语义不变。

${raw}`
}
