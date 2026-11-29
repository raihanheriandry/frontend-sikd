<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import ChipFilter from '../components/ChipFilter.vue'
import { rupiah, tanggal } from '@/utils/format'
import { getDaftarPengajuan, type Pengajuan } from '../api'
import { toNumberOrNull, useAsync, useDebouncedWatch, useQueryRef } from '../composables'

// PBI-FE-KD2-06 Daftar Pengajuan (template: halaman daftar)
const search = useQueryRef('q')
const status = useQueryRef('status')
const minNominal = ref<number | ''>('')
const maxNominal = ref<number | ''>('')

const { data, loading, error, load } = useAsync<Pengajuan[]>(
  () => getDaftarPengajuan({ search: search.value, status: status.value,
    minNominal: toNumberOrNull(minNominal.value), maxNominal: toNumberOrNull(maxNominal.value) }),
  [],
)
useDebouncedWatch([search, status, minNominal, maxNominal], load)
onMounted(load)

const adaFilter = computed(() => !!(search.value || status.value || minNominal.value !== '' || maxNominal.value !== ''))
function reset(): void {
  search.value = ''
  status.value = ''
  minNominal.value = ''
  maxNominal.value = ''
}

const statusOptions = [
  { value: '', label: 'Semua' },
  { value: 'DIAJUKAN', label: 'Diajukan' },
  { value: 'BERJALAN', label: 'Berjalan' },
  { value: 'LUNAS', label: 'Lunas' },
  { value: 'DITOLAK', label: 'Ditolak' },
  { value: 'DIBATALKAN', label: 'Dibatalkan' },
]
const columns: Column[] = [
  { key: 'id', label: 'ID Pengajuan' },
  { key: 'anggota', label: 'Anggota' },
  { key: 'tanggalPengajuan', label: 'Tanggal', format: (v) => tanggal(v as string) },
  { key: 'nominalDiajukan', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor', align: 'center', format: (v) => `${v} bln` },
  { key: 'status', label: 'Status' },
]
</script>

<template>
  <PageHeader title="Pengajuan Pinjaman" subtitle="Pantau dan putuskan pengajuan pinjaman anggota."
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pengajuan' }]">
    <template #actions>
      <RouterLink to="/pengajuan/create" class="ds-btn ds-btn--primary"><AppIcon name="plus" :size="16" />Ajukan Pinjaman</RouterLink>
    </template>
  </PageHeader>

  <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" :error="error" item-label="pengajuan"
             :empty-title="adaFilter ? 'Tidak ada pengajuan yang sesuai' : 'Belum ada pengajuan'"
             :empty-text="adaFilter ? 'Coba ubah kata kunci atau filter.' : 'Pengajuan pinjaman yang dikirim anggota akan muncul di sini.'"
             @retry="load">
    <template #toolbar>
      <label class="ds-search ds-toolbar__search">
        <AppIcon name="magnifying-glass" :size="16" />
        <input v-model="search" class="ds-input" type="search" placeholder="Cari nama, nomor anggota, atau ID" aria-label="Cari pengajuan" />
      </label>
      <div class="ds-toolbar__filters">
        <input v-model="minNominal" class="ds-input" type="number" min="0" placeholder="Nominal min. (Rp)" aria-label="Nominal minimum" style="width: 160px" />
        <input v-model="maxNominal" class="ds-input" type="number" min="0" placeholder="Nominal maks. (Rp)" aria-label="Nominal maksimum" style="width: 160px" />
      </div>
      <div class="ds-toolbar__end"><button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="reset">Reset</button></div>
    </template>
    <template #chips><ChipFilter v-model="status" :options="statusOptions" /></template>
    <template v-if="!adaFilter" #empty-action>
      <RouterLink to="/pengajuan/create" class="ds-btn ds-btn--primary ds-btn--sm">Ajukan Pinjaman</RouterLink>
    </template>

    <template #cell-id="{ row }"><RouterLink :to="`/pengajuan/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
    <template #cell-anggota="{ row }">
      <span class="ds-cell-main">{{ row.anggota.nama ?? row.anggota.id }}</span>
      <span class="ds-cell-sub">{{ row.anggota.nomorAnggota ?? row.anggota.id }}</span>
    </template>
    <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
  </DataTable>
</template>
