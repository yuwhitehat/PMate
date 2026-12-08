<script setup>
import { computed, onMounted } from 'vue'
import { store } from '../lib/store'
import { fetchModels } from '../lib/llm'

// 可复用的模型快切条：任何需要调模型的界面插入 <ModelBar /> 即可
// 进入时静默拉取官方模型列表；未选过模型则自动默认第一个
onMounted(async () => {
  if (store.settings.apiKey && store.settings.baseUrl && !store.modelOptions.length) {
    try {
      store.modelOptions = await fetchModels(store.settings)
      if (!store.settings.model && store.modelOptions.length) {
        store.settings.model = store.modelOptions[0]
      }
    } catch { /* 静默失败：拉不到模型列表不阻塞页面，可在设置里「测试连通」排查 */ }
  }
})

const PROVIDER_LABELS = { deepseek: 'DeepSeek 官方', bailian: '阿里云百炼·Token 套餐', openai: 'OpenAI（GPT 官方）', custom: '自定义接口' }
const providerLabel = computed(() => PROVIDER_LABELS[store.settings.provider] || '自定义接口')
</script>

<template>
  <div class="model-bar">
    <span>🧠 当前模型：</span>
    <select v-if="store.modelOptions.length" v-model="store.settings.model" class="model-select">
      <option value="" disabled>选择模型</option>
      <option v-for="m in store.modelOptions" :key="m" :value="m">{{ m }}</option>
    </select>
    <span v-else class="model-none" @click="store.settingsOpen = true">{{ store.settings.model || '未选择 · 去「设置」测试连通后可拉取模型列表' }}</span>
    <span class="model-src">{{ providerLabel }}</span>
  </div>
</template>
