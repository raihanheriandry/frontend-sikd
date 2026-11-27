<script setup lang="ts">
import { useRouter, type RouteLocationRaw } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'


const props = defineProps<{ title: string; subtitle?: string; back?: RouteLocationRaw }>()
const router = useRouter()

function goBack(): void {
  if (window.history.state?.back) {
    router.back()
  } else if (props.back) {
    router.push(props.back)
  }
}
</script>

<template>
  <header class="ds-page-header ds-page-header--mod">
    <div class="ds-page-header__main" style="align-items: center">
      <button v-if="back" type="button" class="ds-icon-btn" aria-label="Kembali" @click="goBack">
        <AppIcon name="arrow-left" />
      </button>
      <span v-else class="ds-page-header__icon" aria-hidden="true">
        <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd2" /></svg>
      </span>
      <div>
        <h1>{{ title }}</h1>
        <p v-if="subtitle" class="ds-page-header__desc">{{ subtitle }}</p>
      </div>
    </div>
    <div v-if="$slots.actions" class="ds-page-header__actions"><slot name="actions" /></div>
  </header>
</template>
