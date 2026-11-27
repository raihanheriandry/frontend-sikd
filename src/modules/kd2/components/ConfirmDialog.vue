<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'

/**
 * Dialog (template: modal alasan & konfirmasi).
 * - Konfirmasi: judul berupa pertanyaan, isi menyebut data yang terdampak, tombol primary.
 * - Alasan wajib (`requireReason`): textarea + penghitung, tombol nonaktif sampai >= minReason karakter.
 * - Berisiko (`danger`): alertdialog di tengah, ikon peringatan, tombol merah.
 * Esc / klik latar / Batal menutup tanpa mengubah apa pun.
 */
const props = withDefaults(
  defineProps<{
    title: string
    message?: string
    confirmLabel?: string
    requireReason?: boolean
    reasonLabel?: string
    danger?: boolean
    loading?: boolean
    minReason?: number
    maxReason?: number
  }>(),
  { message: '', confirmLabel: 'Ya, Lanjutkan', requireReason: false, reasonLabel: 'Alasan', danger: false, loading: false, minReason: 10, maxReason: 300 },
)
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ confirm: [reason: string] }>()

const uid = useId()
const panel = ref<HTMLElement | null>(null)
const reason = ref('')
const panjang = computed(() => reason.value.trim().length)
const alasanValid = computed(() => !props.requireReason || panjang.value >= props.minReason)
const alasanKurang = computed(() => props.requireReason && panjang.value > 0 && panjang.value < props.minReason)

watch(open, async (isOpen) => {
  if (!isOpen) return
  reason.value = ''
  await nextTick()
  panel.value?.querySelector<HTMLElement>('textarea, .ds-modal__foot .ds-btn:last-child')?.focus()
})

function tutup(): void {
  if (!props.loading) open.value = false
}
function confirm(): void {
  if (!alasanValid.value || props.loading) return
  emit('confirm', reason.value.trim())
}
</script>

<template>
  <div v-if="open" class="ds-overlay" role="presentation" @click.self="tutup" @keydown.esc="tutup">
    <div ref="panel" class="ds-modal" :class="{ 'ds-modal--center': danger }" :role="danger ? 'alertdialog' : 'dialog'"
         aria-modal="true" :aria-labelledby="`${uid}-t`">
      <div class="ds-modal__head">
        <svg v-if="danger" class="ds-modal__icon ds-status-icon ds-status-icon--danger" aria-hidden="true"><use href="#s-warning" /></svg>
        <h3 :id="`${uid}-t`">{{ title }}</h3>
        <button v-if="!danger" type="button" class="ds-icon-btn ds-icon-btn--plain" aria-label="Tutup" @click="tutup"><AppIcon name="x" /></button>
      </div>
      <div class="ds-modal__body" style="text-align: left">
        <p v-if="message" style="margin: 0" :style="danger ? { textAlign: 'center' } : undefined">{{ message }}</p>
        <div v-if="requireReason" class="ds-field" :class="{ 'is-invalid': alasanKurang }">
          <label class="ds-field__label" :for="`${uid}-r`">{{ reasonLabel }} <span class="ds-field__req" aria-hidden="true">*</span></label>
          <textarea :id="`${uid}-r`" v-model="reason" class="ds-textarea" :maxlength="maxReason" placeholder="Tulis alasan yang jelas" />
          <div class="ds-field__hint">{{ reason.length }}/{{ maxReason }} · minimal {{ minReason }} karakter</div>
          <div class="ds-field__error"><AppIcon name="warning" :size="14" />Alasan minimal {{ minReason }} karakter.</div>
        </div>
      </div>
      <div class="ds-modal__foot">
        <button type="button" class="ds-btn ds-btn--secondary" @click="tutup">Batal</button>
        <button type="button" class="ds-btn" :class="danger || requireReason ? 'ds-btn--danger' : 'ds-btn--primary'"
                :disabled="!alasanValid" :aria-busy="loading" @click="confirm">{{ confirmLabel }}</button>
      </div>
    </div>
  </div>
</template>
