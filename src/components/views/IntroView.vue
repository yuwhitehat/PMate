<script setup>
import { go } from '../../lib/store'

const stages = [
  { num: 1, name: '洞察 · 判断机会', desc: '这值不值得做？找真实用户、真实麻烦和反证，给出继续 / 带条件继续 / 停止 / 转向的建议。' },
  { num: 2, name: '收敛 · 划定范围', desc: '把"想做的很多事"收成一条主线：先为谁解决什么问题，第一版做什么、不做什么。' },
  { num: 3, name: '设计 · 行为规格', desc: '说清用户怎么操作、系统怎么回应、出错怎么恢复，产出开发和测试都能看懂的行为规格。' },
  { num: 4, name: '原型 · 闭环验证', desc: '把纸面设计装成能真跑一遍的小闭环，留下真实证据，再决定继续、修改、转向或停止。' },
  { num: 5, name: '评测 · 可追溯结论', desc: '用固定标准检查固定版本：设计评测、执行留证、逐项评分、人工复核，形成可追溯结论。' },
  { num: 6, name: '上线 · 灰度迭代', desc: '设计灰度发布、观测线上信号、分析问题根因，把真实使用变成下一版的证据。' }
]
</script>

<template>
  <div class="view active">
    <div class="intro-hero">
      <div class="txt">
        <h2>这是一个给<span class="hl">有自己想法的同学</span>使用的 AI 工作台：<br>陪你把一个 idea 变成<span class="hl">能真正上线的产品</span>，让每个产品决策都<span class="hl">有方法可依</span>。</h2>
        <p>PMate = PM + Mate——<b>产品经理的工作伙伴</b>。无论你的产品用不用 AI，这里都按同一套经过验证的方法推进：每个阶段产出明确的交付物，每条结论都留有可回查的依据。遇到不懂的方法概念，随时问知识答疑；完成的产出会存入「报告」页，随时带走（文档或原型页面）。</p>
      </div>
    </div>

    <div class="sec-title">项目怎么推进 —— 六阶推进法，六个阶段</div>
    <div class="stage-grid">
      <div class="stage-card" v-for="s in stages" :key="s.num">
        <span class="num">{{ s.num }}</span>
        <h3>{{ s.name }}</h3>
        <p>{{ s.desc }}</p>
      </div>
    </div>

    <div class="sec-title">使用前，四条规则</div>
    <ul class="rules">
      <li><span class="lock">数据隐私</span>&nbsp; <b>你的数据，我们没有</b>：项目、笔记、对话、配置全部只存在你自己的浏览器里，平台不设服务器、不做账号、没有任何人能看到你的内容；换设备前请先「设置 → 导出数据」。</li>
      <li><span class="lock">模型自备</span>&nbsp; 平台不提供官方 token，在设置里填入你自己的 API Key 或套餐即可使用；<b>Key 只保存在你的浏览器本地</b>，不经过、不存储在任何服务器上。</li>
      <li><span class="lock">内容先确认</span>&nbsp; 任何产物写入项目、任何产出放入报告页，都需要你明确确认后才执行。</li>
      <li><span class="lock">诚实优先</span>&nbsp; 知识答疑只依据知识库作答，答不了的直说答不了；证据不足时标"未知"，不编造。</li>
    </ul>
    <div class="view-note first-note">本页只在第一次使用时出现，之后从「项目工作台」进入；随时可在顶部标签页重新查看。</div>
    <div style="text-align:center; margin-top:22px;">
      <button class="btn btn-primary" @click="go('home')">开始使用 →</button>
    </div>
  </div>
</template>
