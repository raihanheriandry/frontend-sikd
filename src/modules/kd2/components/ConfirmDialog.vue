<script setup lang="ts">
import { ref, watch } from 'vue'


const props = withDefaults(
  defineProps<{
    title: string
    message?: string
    confirmLabel?: string
    requireReason?: boolean
    reasonLabel?: string
    danger?: boolean
    loading?: boolean
  }>(),
  { message: '', confirmLabel: 'Ya, Lanjutkan', requireReason: false, reasonLabel: 'Alasan', danger: false, loading: false },
)
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ confirm: [reason: string] }>()

const reason = ref('')
watch(open, (isOpen) => {
  if (isOpen) reason.value = ''
})

function confirm(): void {
  if (props.requireReason && !reason.value.trim()) return
  emit('confirm', reason.value.trim())
}
</script>

<template>
  <div v-if="open" class="ds-overlay" role="presentation">
    <div class="ds-modal" role="dialog" aria-modal="true" :aria-label="title">
      <div class="ds-modal__head"><h2 class="ds-h3">{{ title }}</h2></div>
      <div class="ds-modal__body">
        <p v-if="message" class="ds-body">{{ message }}</p>
        <label v-if="requireReason" class="ds-field">
          <span class="ds-field__label">{{ reasonLabel }} <span class="ds-field__req">*</span></span>
          <textarea v-model="reason" rows="3" class="ds-textarea" />
        </label>
      </div>
      <div class="ds-modal__foot">
        <button type="button" class="ds-btn ds-btn--secondary" :disabled="loading" @click="open = false">Batal</button>
        <button
          type="button"
          class="ds-btn"
          :class="danger ? 'ds-btn--danger' : 'ds-btn--primary'"
          :disabled="loading || (requireReason && !reason.trim())"
          @click="confirm"
        >
          {{ loading ? 'Memproses...' : confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>
