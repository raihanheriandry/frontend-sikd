<script setup lang="ts" generic="T extends Record<string, unknown>">
import { computed, ref, watch } from 'vue'
import EmptyState from './EmptyState.vue'

export interface Column {
  key: string
  label: string
  align?: 'left' | 'right' | 'center'
  format?: (value: unknown) => string
}

/**
 * Tabel (template: halaman daftar).
 * Slot `toolbar` (cari + filter + reset), `chips` (filter status), `empty-action`, `cell-<key>`.
 * State: loading = baris skeleton, kosong = EmptyState, error = EmptyState error + Coba lagi.
 * Kolom `aksi` otomatis rata kanan; kolom align right memakai angka tabular.
 * `bare` = tanpa bingkai kartu (dipakai di dalam ds-card). `perPage` 0 = tanpa pagination.
 */
const props = withDefaults(
  defineProps<{
    columns: Column[]
    rows: T[]
    rowKey: string
    loading?: boolean
    error?: string
    emptyTitle?: string
    emptyText?: string
    emptyIcon?: string
    perPage?: number
    bare?: boolean
    itemLabel?: string
  }>(),
  { loading: false, error: '', emptyTitle: 'Belum ada data', emptyText: '', emptyIcon: 'kd2', perPage: 10, bare: false, itemLabel: 'data' },
)
defineEmits<{ retry: [] }>()

const SKELETON_W = [70, 80, 55, 60, 50, 45, 35]

const page = ref(1)
watch(() => props.rows, () => { page.value = 1 })

const pages = computed(() => (props.perPage > 0 ? Math.max(1, Math.ceil(props.rows.length / props.perPage)) : 1))
const start = computed(() => (props.perPage > 0 ? (page.value - 1) * props.perPage : 0))
const visible = computed(() => (props.perPage > 0 ? props.rows.slice(start.value, start.value + props.perPage) : props.rows))
const showPager = computed(() => props.perPage > 0 && !props.loading && !props.error && props.rows.length > 0)

const pageList = computed<(number | '…')[]>(() => {
  const n = pages.value
  const c = page.value
  if (n <= 7) return Array.from({ length: n }, (_, i) => i + 1)
  const keep = [...new Set([1, c - 1, c, c + 1, n])].filter((p) => p >= 1 && p <= n).sort((a, b) => a - b)
  const out: (number | '…')[] = []
  keep.forEach((p, i) => {
    const prev = keep[i - 1]
    if (prev !== undefined && p - prev > 1) out.push('…')
    out.push(p)
  })
  return out
})

const cellClass = (col: Column) => ({ 'is-num': col.align === 'right', 'is-action': col.key === 'aksi' })
const cellStyle = (col: Column) => (col.align === 'center' ? { textAlign: 'center' as const } : undefined)
</script>

<template>
  <div :class="{ 'ds-table-card': !bare }">
    <div v-if="$slots.toolbar" class="ds-toolbar"><slot name="toolbar" /></div>
    <div v-if="$slots.chips" class="ds-chips-row" role="group" aria-label="Filter status"><slot name="chips" /></div>

    <EmptyState v-if="error" error title="Data gagal dimuat" :desc="error" @retry="$emit('retry')" />
    <div v-else class="ds-table-wrap">
      <table class="ds-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key" scope="col" :class="cellClass(col)" :style="cellStyle(col)">
              <span v-if="col.key === 'aksi'" class="kd2-sr-only">{{ col.label }}</span>
              <template v-else>{{ col.label }}</template>
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading">
            <tr v-for="n in 5" :key="`sk-${n}`" class="kd2-row-static" aria-hidden="true">
              <td v-for="(col, i) in columns" :key="col.key">
                <span class="ds-skeleton" :style="{ width: `${SKELETON_W[i % 7]}%`, marginLeft: col.align === 'right' ? 'auto' : undefined }" />
              </td>
            </tr>
          </template>
          <tr v-else-if="rows.length === 0" class="kd2-row-static">
            <td :colspan="columns.length" style="padding: 0; height: auto; white-space: normal">
              <EmptyState :icon="emptyIcon" :title="emptyTitle" :desc="emptyText"><slot name="empty-action" /></EmptyState>
            </td>
          </tr>
          <template v-else>
            <tr v-for="row in visible" :key="String(row[rowKey])">
              <td v-for="col in columns" :key="col.key" :class="cellClass(col)" :style="cellStyle(col)">
                <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">
                  {{ col.format ? col.format(row[col.key]) : (row[col.key] ?? '-') }}
                </slot>
              </td>
            </tr>
          </template>
        </tbody>
        <tfoot v-if="$slots.foot && !loading && rows.length > 0"><slot name="foot" /></tfoot>
      </table>
    </div>

    <div v-if="showPager" class="ds-pagination">
      <span>Menampilkan {{ start + 1 }}–{{ Math.min(start + perPage, rows.length) }} dari {{ rows.length }} {{ itemLabel }}</span>
      <div v-if="pages > 1" class="ds-pagination__pages">
        <button type="button" class="ds-page-btn" :disabled="page === 1" aria-label="Halaman sebelumnya" @click="page--">‹</button>
        <template v-for="(p, i) in pageList" :key="i">
          <span v-if="p === '…'" class="ds-page-btn" aria-hidden="true">…</span>
          <button v-else type="button" class="ds-page-btn" :aria-current="p === page ? 'page' : undefined" @click="page = p">{{ p }}</button>
        </template>
        <button type="button" class="ds-page-btn" :disabled="page === pages" aria-label="Halaman berikutnya" @click="page++">›</button>
      </div>
      <span />
    </div>
  </div>
</template>
