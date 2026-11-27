<script setup lang="ts">
import AppIcon from '@/components/ds/AppIcon.vue'

/** State kosong / error (template: "Kosong" & "Error"). Slot default untuk tombol aksi. */
withDefaults(defineProps<{ title: string; desc?: string; icon?: string; error?: boolean }>(), {
  desc: '', icon: 'kd2', error: false,
})
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="ds-empty ds-mod ds-mod--kd2" :class="{ 'ds-empty--error': error }" :role="error ? 'alert' : undefined">
    <span v-if="error" class="ds-empty__icon"><AppIcon name="cloud-slash" :size="34" /></span>
    <span v-else class="ds-empty__icon ds-empty__icon--3d">
      <svg class="ds-icon3d" viewBox="0 0 64 64" aria-hidden="true"><use :href="`#x3d-${icon}`" /></svg>
    </span>
    <h3>{{ title }}</h3>
    <p v-if="desc">{{ desc }}</p>
    <slot />
    <button v-if="error" type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="$emit('retry')">Coba lagi</button>
  </div>
</template>
