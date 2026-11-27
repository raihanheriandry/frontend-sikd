<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import RupiahInput from './RupiahInput.vue'
import { rupiah } from '@/utils/format'

/** Dialog konfirmasi dengan isian nominal (mis. Setujui pengajuan dengan nominal disetujui). */
const props = withDefaults(
  defineProps<{ title: string; label: string; initial: number; max?: number; message?: string; confirmLabel?: string; loading?: boolean }>(),
  { max: undefined, message: '', confirmLabel: 'Simpan', loading: false },
)
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ confirm: [nominal: number] }>()

const uid = useId()
const panel = ref<HTMLElement | null>(null)
const nominal = ref<number | ''>(props.initial)
watch(open, async (isOpen) => {
  if (!isOpen) return
  nominal.value = props.initial
  await nextTick()
  panel.value?.querySelector<HTMLElement>('input')?.focus()
})

const lewatBatas = computed(() => props.max !== undefined && nominal.value !== '' && nominal.value > props.max)
const valid = computed(() => nominal.value !== '' && nominal.value > 0 && !lewatBatas.value)

function tutup(): void {
  if (!props.loading) open.value = false
}
function confirm(): void {
  if (valid.value && !props.loading) emit('confirm', Number(nominal.value))
}
</script>

<template>
  <div v-if="open" class="ds-overlay" role="presentation" @click.self="tutup" @keydown.esc="tutup">
    <div ref="panel" class="ds-modal" role="dialog" aria-modal="true" :aria-labelledby="`${uid}-t`">
      <div class="ds-modal__head">
        <h3 :id="`${uid}-t`">{{ title }}</h3>
        <button type="button" class="ds-icon-btn ds-icon-btn--plain" aria-label="Tutup" @click="tutup"><AppIcon name="x" /></button>
      </div>
      <div class="ds-modal__body">
        <p v-if="message" style="margin: 0">{{ message }}</p>
        <div class="ds-field" :class="{ 'is-invalid': lewatBatas }">
          <label class="ds-field__label" :for="`${uid}-n`">{{ label }} <span class="ds-field__req" aria-hidden="true">*</span></label>
          <RupiahInput :id="`${uid}-n`" v-model="nominal" />
          <div v-if="max !== undefined" class="ds-rule"><span>Maksimal</span><b>{{ rupiah(max) }}</b></div>
          <div class="ds-field__error"><AppIcon name="warning" :size="14" />Nominal melebihi batas maksimal.</div>
        </div>
      </div>
      <div class="ds-modal__foot">
        <button type="button" class="ds-btn ds-btn--secondary" @click="tutup">Batal</button>
        <button type="button" class="ds-btn ds-btn--primary" :disabled="!valid" :aria-busy="loading" @click="confirm">{{ confirmLabel }}</button>
      </div>
    </div>
  </div>
</template>
