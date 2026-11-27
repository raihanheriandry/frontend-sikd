<script setup lang="ts">
import { computed } from 'vue'

/** Input nominal dengan prefix "Rp" dan pemisah ribuan (template: form). v-model berupa angka atau ''. */
defineProps<{ id?: string; placeholder?: string; disabled?: boolean }>()
const model = defineModel<number | ''>({ required: true })

const fmt = (n: number | '') => (n === '' ? '' : new Intl.NumberFormat('id-ID').format(n))
const text = computed(() => fmt(model.value))

function onInput(e: Event): void {
  const el = e.target as HTMLInputElement
  const digits = el.value.replace(/\D/g, '').slice(0, 15)
  model.value = digits ? Number(digits) : ''
  el.value = fmt(model.value)
}
</script>

<template>
  <div class="ds-input-group">
    <span class="ds-input-group__addon">Rp</span>
    <input :id="id" class="ds-input" inputmode="numeric" autocomplete="off" :value="text" :placeholder="placeholder"
           :disabled="disabled" @input="onInput" />
  </div>
</template>
