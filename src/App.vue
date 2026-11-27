<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'

const route = useRoute()
const bare = computed(() => route.meta.bare === true)
</script>

<template>
  <div v-if="bare" :class="{ 'legacy-bs': route.meta.legacy }">
    <RouterView />
  </div>
  <AppLayout v-else />
</template>
