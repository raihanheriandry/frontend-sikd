<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

/**
 * Kartu statistik (template: beranda modul). Ikon 3D menggambarkan isi angka
 * (wallet, cash, clock, kd2, ...). Slot default = baris keterangan di bawah angka.
 */
withDefaults(
  defineProps<{ label?: string; value?: string; icon?: string; mod?: string; to?: RouteLocationRaw; live?: boolean; alert?: boolean; loading?: boolean }>(),
  { label: '', value: '', icon: 'kd2', mod: 'kd2', to: undefined, live: false, alert: false, loading: false },
)
</script>

<template>
  <div v-if="loading" class="ds-stat" aria-hidden="true">
    <span class="ds-skeleton" style="width: 50%" />
    <span class="ds-skeleton" style="width: 70%; height: 28px" />
    <span class="ds-skeleton" style="width: 40%" />
  </div>
  <component
    :is="to ? RouterLink : 'div'"
    v-else
    v-bind="to ? { to } : {}"
    :class="['ds-stat', 'ds-mod', `ds-mod--${mod}`, { 'kd2-stat--link': to, 'kd2-stat--alert': alert }]"
  >
    <div class="ds-stat__top ds-stat__top--3d">
      <span class="ds-stat__label">{{ label }}</span>
      <svg class="ds-icon3d" viewBox="0 0 64 64" aria-hidden="true"><use :href="`#x3d-${icon}`" /></svg>
    </div>
    <div class="ds-stat__value" :class="{ 'ds-stat__value--live': live }">{{ value }}</div>
    <div v-if="$slots.default" class="ds-stat__foot"><slot /></div>
  </component>
</template>
