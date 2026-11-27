<script setup lang="ts">
import { computed, onMounted } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import ChipFilter from '../components/ChipFilter.vue'
import { rupiah } from '@/utils/format'
import { getDaftarAnggota, type Anggota } from '../api'
import { useAsync, useDebouncedWatch, useQueryRef } from '../composables'

// PBI-FE-KD2-02 Daftar Anggota (template: halaman daftar). Data anggota dari KD1, kolom plafon dari KD2
const search = useQueryRef('q')
const aktif = useQueryRef('aktif')

const { data, loading, error, load } = useAsync<Anggota[]>(
  () => getDaftarAnggota({ search: search.value, aktif: aktif.value === '' ? null : aktif.value === 'true' }),
  [],
)
useDebouncedWatch([search, aktif], load)
onMounted(load)

const adaFilter = computed(() => !!(search.value || aktif.value))
function reset(): void {
  search.value = ''
  aktif.value = ''
}

const aktifOptions = [
  { value: '', label: 'Semua' },
  { value: 'true', label: 'Aktif' },
  { value: 'false', label: 'Tidak Aktif' },
]
const columns: Column[] = [
  { key: 'nomorAnggota', label: 'Nomor Anggota' },
  { key: 'nama', label: 'Nama' },
  { key: 'statusKeanggotaan', label: 'Status Anggota' },
  { key: 'plafon', label: 'Plafon' },
  { key: 'sisa', label: 'Sisa Plafon', align: 'right' },
]
</script>

<template>
  <PageHeader title="Anggota & Plafon" subtitle="Data anggota dari layanan Keanggotaan beserta plafon pinjamannya."
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Anggota & Plafon' }]" />

  <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" :error="error" item-label="anggota"
             :empty-title="adaFilter ? 'Tidak ada anggota yang sesuai' : 'Belum ada anggota'"
             :empty-text="adaFilter ? 'Coba ubah kata kunci atau filter.' : 'Anggota terdaftar di modul Keanggotaan akan muncul di sini.'"
             @retry="load">
    <template #toolbar>
      <label class="ds-search ds-toolbar__search">
        <AppIcon name="magnifying-glass" :size="16" />
        <input v-model="search" class="ds-input" type="search" placeholder="Cari nama atau nomor anggota" aria-label="Cari anggota" />
      </label>
      <div class="ds-toolbar__end"><button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="reset">Reset</button></div>
    </template>
    <template #chips><ChipFilter v-model="aktif" :options="aktifOptions" /></template>

    <template #cell-nomorAnggota="{ row }">
      <RouterLink :to="`/simpan-pinjam/anggota/${row.id}`" class="ds-code">{{ row.nomorAnggota ?? row.id }}</RouterLink>
    </template>
    <template #cell-nama="{ row }"><span class="ds-cell-main">{{ row.nama ?? '-' }}</span></template>
    <template #cell-statusKeanggotaan="{ row }"><StatusBadge :code="row.statusKeanggotaan" /></template>
    <template #cell-plafon="{ row }">
      <span v-if="row.plafon" class="kd2-row" style="gap: 8px">
        <RouterLink :to="`/plafon-pinjaman/${row.plafon.id}`" class="ds-code">{{ row.plafon.id }}</RouterLink>
        <StatusBadge :code="row.plafon.status" />
      </span>
      <span v-else class="ds-text-secondary">Belum ada</span>
    </template>
    <template #cell-sisa="{ row }">{{ row.plafon ? rupiah(row.plafon.sisaPlafon) : '-' }}</template>
  </DataTable>
</template>
