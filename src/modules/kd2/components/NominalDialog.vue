<script setup lang="ts">
import { ref, watch } from 'vue'
import { rupiah } from '@/utils/format'

const props = withDefaults(
  defineProps<{ title: string; label: string; initial: number; max?: number; confirmLabel?: string; loading?: boolean }>(),
  { max: undefined, confirmLabel: 'Simpan', loading: false },
)
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ confirm: [nominal: number] }>()

const nominal = ref<number | ''>(props.initial)
watch(open, (isOpen) => {
  if (isOpen) nominal.value = props.initial
})

function valid(): boolean {
  const n = Number(nominal.value)
  return nominal.value !== '' && n > 0 && (props.max === undefined || n <= props.max)
}
</script>

<template>
  <div v-if="open" class="ds-overlay" role="presentation">
    <div class="ds-modal" role="dialog" aria-modal="true" :aria-label="title">
      <div class="ds-modal__head"><h2 class="ds-h3">{{ title }}</h2></div>
      <div class="ds-modal__body">
        <label class="ds-field">
          <span class="ds-field__label">{{ label }} <span class="ds-field__req">*</span></span>
          <input v-model.number="nominal" type="number" min="1" class="ds-input" />
          <span v-if="max !== undefined" class="ds-field__hint">Maksimal {{ rupiah(max) }}</span>
        </label>
      </div>
      <div class="ds-modal__foot">
        <button type="button" class="ds-btn ds-btn--secondary" :disabled="loading" @click="open = false">Batal</button>
        <button type="button" class="ds-btn ds-btn--primary" :disabled="loading || !valid()" @click="emit('confirm', Number(nominal))">
          {{ loading ? 'Memproses...' : confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>
