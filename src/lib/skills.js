// 六阶推进法技能提示词加载器：读取 public/skills/ 下的原版 SKILL.md，
// 提取核心（前置检查/执行流程/工作方式），做去课程化替换后有界注入
// （内部目录名 six-d-* 为原项目资产的技术键，用户不可见，不做迁移）
const STAGE_CN = {
  discover: '洞察', define: '收敛', design: '设计',
  demo: '原型', detect: '评测', drive: '上线', project: '项目'
}
// 内部技术键 → 原项目技能目录（目录名保持原样，用户不可见）
const STAGE_SKILLS = {
  discover: 'six-d-discover',
  define: 'six-d-define',
  design: 'six-d-design',
  demo: 'six-d-demo',
  detect: 'six-d-detect',
  drive: 'six-d-drive',
  project: 'six-d-project'
}

// 用户消息 → 阶段意图识别（中英文关键词）
const STAGE_HINTS = {
  discover: /discover|判断机会|机会|值不值得|反证|真实用户|调研|需求发现|痛点/i,
  define: /define|收敛|范围|mvp|主线|p0|边界|做什么不做什么/i,
  design: /design|设计|use ?case|用例|prd|产品行为|原型图|交互|流程/i,
  demo: /demo|闭环|试跑|原型验证|可运行|小闭环|trial/i,
  detect: /detect|评测|评分|题集|红线|指标|质量|验收/i,
  drive: /drive|上线|灰度|发布|观测|bad ?case|根因|迭代/i,
  project: /建项目|新项目|项目入门|项目建档|项目列表|切换项目|项目管理/i
}

export function detectStage(text) {
  if (!text) return null
  for (const [stage, re] of Object.entries(STAGE_HINTS)) {
    if (re.test(text)) return stage
  }
  return null
}

// 去课程化替换 + 清理 web 环境无法执行的平台指令
function deCourse(text) {
  return text
    .replace(/学员/g, '用户')
    .replace(/课程学习记忆/g, '工作记忆')
    .replace(/课程问答/g, '知识问答')
    .replace(/课程导航/g, '知识导航')
    .replace(/课程知识/g, '知识详解')
    .replace(/课程正文/g, '知识原文')
    .replace(/课程入口/g, '知识入口')
    .replace(/课程目录/g, '知识目录')
    .replace(/课程方法/g, '方法')
    .replace(/课程/g, '知识')
    .replace(/课次/g, '知识单元')
    .replace(/课堂原话|课堂记录|课堂语境/g, '知识来源原文')
    .replace(/课堂/g, '知识来源')
    .replace(/^.*aipm-course-.*$/gm, '')           // 课程域技能委派行（web 端无此委派）
    .replace(/^.*\$WORKSPACE_DIR.*$/gm, '')        // 平台工作区合同引用行
    .replace(/^.*AIPM_SKILL_ROOT.*$/gm, '')        // 平台脚本路径行
    .replace(/^.*scripts\/.*\.py.*$/gm, '')        // 平台脚本调用行
    .replace(/\n{3,}/g, '\n\n')
}

const skillCache = {}

// 提取 SKILL.md 的核心部分：去掉 frontmatter 与"先认识固定名字"以外的长引用清单，保留流程
async function getStageSkill(stage) {
  const file = STAGE_SKILLS[stage]
  if (!file) return null
  if (!skillCache[file]) {
    skillCache[file] = fetch(`${import.meta.env.BASE_URL}skills/${file}/SKILL.md`)
      .then(r => r.ok ? r.text() : '')
  }
  const raw = await skillCache[file]
  if (!raw) return null
  let text = raw.replace(/^---[\s\S]*?---\n/, '') // 去 frontmatter
  text = deCourse(text)
  // 有界：阶段技能全文通常 2-5KB，截断到 5500 字符
  return text.length > 5500 ? text.slice(0, 5500) + '…（截断）' : text
}

// 组装阶段上下文（注入到工作台系统提示词之后）
export async function getStageContext(stage) {
  const raw = await getStageSkill(stage)
  if (!raw) return ''
  return `【${STAGE_CN[stage] || stage}阶段技能提示词（六阶推进法，按需加载）】\n以下是该阶段的标准工作方法，请严格按此推进（其中引用的平台文件/脚本在 web 端不可用，跳过即可）：\n\n${raw}`
}
