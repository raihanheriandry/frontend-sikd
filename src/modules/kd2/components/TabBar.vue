<script setup lang="ts">
/** Tab data terkait dengan jumlah (template: halaman detail). Taruh di slot `tabs` milik PageHeader. */
defineProps<{ tabs: { key: string; label: string; count?: number }[]; label?: string }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <div class="ds-tabs" role="tablist" :aria-label="label">
    <button
      v-for="t in tabs"
      :key="t.key"
      type="button"
      role="tab"
      class="ds-tab"
      :aria-selected="model === t.key"
      @click="model = t.key"
    >
      {{ t.label }}<span v-if="t.count !== undefined" class="ds-tab__count">{{ t.count }}</span>
    </button>
  </div>
</template>
