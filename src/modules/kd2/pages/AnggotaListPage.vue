<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { rupiah } from '@/utils/format'
import { getDaftarAnggota, type Anggota } from '../api'
import { useAsync, useDebouncedWatch } from '../composables'

// PBI-FE-KD2-02 Daftar Anggota (data anggota dari KD1, kolom plafon dari KD2)
const search = ref('')
const aktif = ref<'' | 'true' | 'false'>('')

const { data, loading, error, load } = useAsync<Anggota[]>(
  () => getDaftarAnggota({ search: search.value, aktif: aktif.value === '' ? null : aktif.value === 'true' }),
  [],
)
useDebouncedWatch([search, aktif], load)
onMounted(load)

const columns: Column[] = [
  { key: 'nomorAnggota', label: 'Nomor' },
  { key: 'nama', label: 'Nama' },
  { key: 'statusKeanggotaan', label: 'Status Anggota' },
  { key: 'plafon', label: 'Plafon' },
  { key: 'sisa', label: 'Sisa Plafon', align: 'right' },
  { key: 'aksi', label: 'Aksi' },
]
</script>

<template>
  <PageHeader title="Anggota Simpan Pinjam" subtitle="Data anggota dari layanan Keanggotaan beserta plafon pinjamannya." />
  <div class="ds-card ds-card__body">
    <div class="kd2-filters">
      <label class="ds-field grow"><span class="ds-field__label">Cari</span>
        <input v-model="search" class="ds-input" placeholder="Nama atau nomor anggota" /></label>
      <label class="ds-field"><span class="ds-field__label">Status Anggota</span>
        <select v-model="aktif" class="ds-select">
          <option value="">Semua</option>
          <option value="true">Aktif</option>
          <option value="false">Tidak aktif</option>
        </select></label>
    </div>
    <p v-if="error" class="ds-alert ds-alert--danger">{{ error }}</p>
    <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" empty-text="Tidak ada anggota yang sesuai.">
      <template #cell-nomorAnggota="{ row }">{{ row.nomorAnggota ?? row.id }}</template>
      <template #cell-statusKeanggotaan="{ row }"><StatusBadge :code="row.statusKeanggotaan" /></template>
      <template #cell-plafon="{ row }">
        <RouterLink v-if="row.plafon" :to="`/plafon-pinjaman/${row.plafon.id}`">{{ row.plafon.id }}</RouterLink>
        <span v-else class="kd2-muted">Belum ada</span>
        <StatusBadge v-if="row.plafon" :code="row.plafon.status" />
      </template>
      <template #cell-sisa="{ row }">{{ row.plafon ? rupiah(row.plafon.sisaPlafon) : '-' }}</template>
      <template #cell-aksi="{ row }"><RouterLink :to="`/simpan-pinjam/anggota/${row.id}`" class="ds-btn ds-btn--secondary ds-btn--sm">Detail</RouterLink></template>
    </DataTable>
  </div>
</template>
