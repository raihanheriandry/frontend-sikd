<script setup lang="ts">
/** Chip filter status satu klik (template: halaman daftar). Taruh di slot `chips` milik DataTable. */
defineProps<{ options: { value: string; label: string; count?: number }[] }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <button
    v-for="o in options"
    :key="o.value"
    type="button"
    class="ds-chip"
    :aria-pressed="model === o.value"
    @click="model = o.value"
  >
    {{ o.label }}<span v-if="o.count !== undefined" class="ds-chip__count">{{ o.count }}</span>
  </button>
</template>
