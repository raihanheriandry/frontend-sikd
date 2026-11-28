<script setup lang="ts">
import { computed, onMounted } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import ChipFilter from '../components/ChipFilter.vue'
import { rupiah, tanggal } from '@/utils/format'
import { getDaftarPinjaman, type Pinjaman } from '../api'
import { useAsync, useDebouncedWatch, useQueryRef } from '../composables'

// PBI-FE-KD2-08 Daftar Pinjaman (template: halaman daftar)
const search = useQueryRef('q')
const status = useQueryRef('status')
const { data, loading, error, load } = useAsync<Pinjaman[]>(() => getDaftarPinjaman({ search: search.value, status: status.value }), [])
useDebouncedWatch([search, status], load)
onMounted(load)

const adaFilter = computed(() => !!(search.value || status.value))
function reset(): void {
  search.value = ''
  status.value = ''
}

const statusOptions = [
  { value: '', label: 'Semua' },
  { value: 'BERJALAN', label: 'Berjalan' },
  { value: 'LUNAS', label: 'Lunas' },
]
const columns: Column[] = [
  { key: 'id', label: 'ID Pinjaman' },
  { key: 'anggota', label: 'Anggota' },
  { key: 'tanggalPersetujuan', label: 'Disetujui', format: (v) => tanggal(v as string) },
  { key: 'nominalDisetujui', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor', align: 'center', format: (v) => `${v} bln` },
  { key: 'sisaPokok', label: 'Sisa Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'status', label: 'Status' },
]
</script>

<template>
  <PageHeader title="Pinjaman" subtitle="Pinjaman yang sudah disetujui beserta sisa pokoknya."
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pinjaman' }]" />

  <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" :error="error" item-label="pinjaman"
             :empty-title="adaFilter ? 'Tidak ada pinjaman yang sesuai' : 'Belum ada pinjaman'"
             :empty-text="adaFilter ? 'Coba ubah kata kunci atau filter.' : 'Pinjaman dibuat otomatis saat pengajuan disetujui.'"
             @retry="load">
    <template #toolbar>
      <label class="ds-search ds-toolbar__search">
        <AppIcon name="magnifying-glass" :size="16" />
        <input v-model="search" class="ds-input" type="search" placeholder="Cari nama, nomor anggota, atau ID" aria-label="Cari pinjaman" />
      </label>
      <div class="ds-toolbar__end"><button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="reset">Reset</button></div>
    </template>
    <template #chips><ChipFilter v-model="status" :options="statusOptions" /></template>

    <template #cell-id="{ row }"><RouterLink :to="`/pinjaman/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
    <template #cell-anggota="{ row }">
      <span class="ds-cell-main">{{ row.anggota.nama ?? row.anggota.id }}</span>
      <span class="ds-cell-sub">{{ row.anggota.nomorAnggota ?? row.anggota.id }}</span>
    </template>
    <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
  </DataTable>
</template>
