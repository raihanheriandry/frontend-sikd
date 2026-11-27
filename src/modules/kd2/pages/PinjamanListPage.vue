<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { rupiah, tanggal } from '@/utils/format'
import { getDaftarPinjaman, type Pinjaman } from '../api'
import { useAsync, useDebouncedWatch } from '../composables'

// PBI-FE-KD2-08 Daftar Pinjaman
const route = useRoute()
const search = ref('')
const status = ref(typeof route.query.status === 'string' ? route.query.status : '')
const { data, loading, load } = useAsync<Pinjaman[]>(() => getDaftarPinjaman({ search: search.value, status: status.value }), [])
useDebouncedWatch([search, status], load)
onMounted(load)

const columns: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'anggota', label: 'Anggota' },
  { key: 'tanggalPersetujuan', label: 'Disetujui', format: (v) => tanggal(v as string) },
  { key: 'nominalDisetujui', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor', align: 'center' },
  { key: 'sisaPokok', label: 'Sisa Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'status', label: 'Status' },
  { key: 'aksi', label: 'Aksi' },
]
</script>

<template>
  <PageHeader title="Daftar Pinjaman" />
  <div class="ds-card ds-card__body">
    <div class="kd2-filters">
      <label class="ds-field grow"><span class="ds-field__label">Cari</span>
        <input v-model="search" class="ds-input" placeholder="Nama, nomor anggota, atau ID pinjaman" /></label>
      <label class="ds-field"><span class="ds-field__label">Status</span>
        <select v-model="status" class="ds-select">
          <option value="">Semua Status</option>
          <option value="BERJALAN">Berjalan</option>
          <option value="LUNAS">Lunas</option>
        </select></label>
    </div>
    <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" empty-text="Tidak ada pinjaman yang sesuai.">
      <template #cell-anggota="{ row }">{{ row.anggota.nama ?? row.anggota.id }}<span class="kd2-sub">{{ row.anggota.nomorAnggota ?? row.anggota.id }}</span></template>
      <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
      <template #cell-aksi="{ row }"><RouterLink :to="`/pinjaman/${row.id}`" class="ds-btn ds-btn--secondary ds-btn--sm">Detail</RouterLink></template>
    </DataTable>
  </div>
</template>
