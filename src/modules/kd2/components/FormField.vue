<script setup lang="ts">

defineProps<{ label: string; required?: boolean; error?: string; hint?: string }>()
</script>

<template>
  <label class="ds-field" :class="{ 'is-invalid': !!error }">
    <span class="ds-field__label">{{ label }} <span v-if="required" class="ds-field__req">*</span></span>
    <slot />
    <span v-if="error" class="ds-field__error">{{ error }}</span>
    <span v-else-if="hint" class="ds-field__hint">{{ hint }}</span>
  </label>
</template>
