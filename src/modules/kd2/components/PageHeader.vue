<script setup lang="ts">
import { useRouter, type RouteLocationRaw } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'

export interface Crumb { label: string; to?: RouteLocationRaw }

/**
 * Header halaman (template: daftar/detail/form).
 * - `back` ada  -> tombol kembali (halaman detail & form); tidak ada -> ikon 3D modul (halaman daftar).
 * - slot `badge` untuk status di samping judul, `actions` untuk tombol, `tabs` untuk tab data terkait.
 */
const props = withDefaults(
  defineProps<{ title: string; subtitle?: string; back?: RouteLocationRaw; crumbs?: Crumb[]; icon?: string }>(),
  { subtitle: undefined, back: undefined, crumbs: () => [], icon: 'kd2' },
)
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
        <svg class="ds-icon3d" viewBox="0 0 64 64"><use :href="`#x3d-${icon}`" /></svg>
      </span>
      <div>
        <ol v-if="crumbs.length" class="ds-breadcrumb">
          <li v-for="(c, i) in crumbs" :key="i" :aria-current="i === crumbs.length - 1 ? 'page' : undefined">
            <RouterLink v-if="c.to && i < crumbs.length - 1" :to="c.to">{{ c.label }}</RouterLink>
            <template v-else>{{ c.label }}</template>
          </li>
        </ol>
        <div class="ds-page-header__title"><h1>{{ title }}</h1><slot name="badge" /></div>
        <p v-if="subtitle" class="ds-page-header__desc">{{ subtitle }}</p>
      </div>
    </div>
    <div v-if="$slots.actions" class="ds-page-header__actions"><slot name="actions" /></div>
    <div v-if="$slots.tabs" style="flex-basis: 100%"><slot name="tabs" /></div>
  </header>
</template>
