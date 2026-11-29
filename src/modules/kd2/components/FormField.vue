<script setup lang="ts">
import { useId } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'

/**
 * Field form (template: form tambah/ubah). Label di atas, * untuk wajib, hint abu-abu,
 * error merah menggantikan hint. Slot default menerima `{ id }` untuk dipasang ke input,
 * slot `rule` untuk kotak info batas (ds-rule) di bawah input.
 */
defineProps<{ label: string; required?: boolean; optional?: boolean; error?: string; hint?: string; full?: boolean }>()
const id = useId()
</script>

<template>
  <div class="ds-field" :class="{ 'is-invalid': !!error, 'is-full': full }">
    <label class="ds-field__label" :for="id">
      {{ label }}
      <span v-if="required" class="ds-field__req" aria-hidden="true">*</span>
      <span v-if="optional" class="ds-field__opt">(opsional)</span>
    </label>
    <slot :id="id" />
    <slot name="rule" />
    <div v-if="error" class="ds-field__error" role="alert"><AppIcon name="warning" :size="14" />{{ error }}</div>
    <div v-else-if="hint" class="ds-field__hint"><AppIcon name="info" :size="14" />{{ hint }}</div>
  </div>
</template>
