<!-- =====================================================================
     SIKopDes Merah Biru — Badge status (Tahap 5)
     File: src/components/ds/StatusBadge.vue
     Pakai: <StatusBadge code="JATUH_TEMPO" />
     Warna & label SELALU dari getStatusMeta(); jangan memberi warna sendiri.
     ===================================================================== -->
<script setup lang="ts">
import { computed } from 'vue'
import { getStatusMeta } from '@/design-system/status'

const props = defineProps<{ code: string | null | undefined }>()
const meta = computed(() => getStatusMeta(props.code))
</script>

<template>
  <span :class="['ds-badge', `ds-badge--${meta.tone}`]" :title="code ?? undefined">{{ meta.label }}</span>
</template>
