<script setup lang="ts" generic="T extends Record<string, unknown>">

export interface Column {
  key: string
  label: string
  align?: 'left' | 'right' | 'center'
  format?: (value: unknown) => string
}

defineProps<{
  columns: Column[]
  rows: T[]
  rowKey: string
  loading?: boolean
  emptyText?: string
}>()
</script>

<template>
  <div class="ds-table-card">
    <div class="ds-table-wrap">
      <table class="ds-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key" :style="{ textAlign: col.align ?? 'left' }">{{ col.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td :colspan="columns.length">
              <div class="kd2-table-state"><span class="ds-spinner" aria-hidden="true" /> Memuat data...</div>
            </td>
          </tr>
          <tr v-else-if="rows.length === 0">
            <td :colspan="columns.length">
              <div class="kd2-table-state ds-text-muted">{{ emptyText ?? 'Belum ada data.' }}</div>
            </td>
          </tr>
          <template v-else>
            <tr v-for="row in rows" :key="String(row[rowKey])">
              <td
                v-for="col in columns"
                :key="col.key"
                :class="{ 'ds-num': col.align === 'right' }"
                :style="{ textAlign: col.align ?? 'left' }"
              >
                <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">
                  {{ col.format ? col.format(row[col.key]) : (row[col.key] ?? '-') }}
                </slot>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>
