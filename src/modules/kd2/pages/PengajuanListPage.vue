<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { rupiah, tanggal } from '@/utils/format'
import { getDaftarPengajuan, type Pengajuan } from '../api'
import { toNumberOrNull, useAsync, useDebouncedWatch } from '../composables'

// PBI-FE-KD2-06 Daftar Pengajuan
const route = useRoute()
const search = ref('')
const status = ref(typeof route.query.status === 'string' ? route.query.status : '')
const minNominal = ref<number | ''>('')
const maxNominal = ref<number | ''>('')

const { data, loading, load } = useAsync<Pengajuan[]>(
  () => getDaftarPengajuan({ search: search.value, status: status.value,
    minNominal: toNumberOrNull(minNominal.value), maxNominal: toNumberOrNull(maxNominal.value) }),
  [],
)
useDebouncedWatch([search, status, minNominal, maxNominal], load)
onMounted(load)

const columns: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'anggota', label: 'Anggota' },
  { key: 'tanggalPengajuan', label: 'Tanggal', format: (v) => tanggal(v as string) },
  { key: 'nominalDiajukan', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor (bulan)', align: 'center' },
  { key: 'status', label: 'Status' },
  { key: 'aksi', label: 'Aksi' },
]
</script>

<template>
  <PageHeader title="Daftar Pengajuan Pinjaman">
    <template #actions><RouterLink to="/pengajuan/create" class="ds-btn ds-btn--primary">Ajukan Pinjaman</RouterLink></template>
  </PageHeader>
  <div class="ds-card ds-card__body">
    <div class="kd2-filters">
      <label class="ds-field grow"><span class="ds-field__label">Cari</span>
        <input v-model="search" class="ds-input" placeholder="Nama, nomor anggota, atau ID pengajuan" /></label>
      <label class="ds-field"><span class="ds-field__label">Status</span>
        <select v-model="status" class="ds-select">
          <option value="">Semua Status</option>
          <option value="DIAJUKAN">Diajukan</option>
          <option value="BERJALAN">Berjalan</option>
          <option value="LUNAS">Lunas</option>
          <option value="DITOLAK">Ditolak</option>
          <option value="DIBATALKAN">Dibatalkan</option>
        </select></label>
      <label class="ds-field"><span class="ds-field__label">Nominal Minimum</span>
        <input v-model="minNominal" type="number" min="0" class="ds-input" placeholder="Rp" /></label>
      <label class="ds-field"><span class="ds-field__label">Nominal Maksimum</span>
        <input v-model="maxNominal" type="number" min="0" class="ds-input" placeholder="Rp" /></label>
    </div>
    <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" empty-text="Tidak ada pengajuan yang sesuai.">
      <template #cell-anggota="{ row }">{{ row.anggota.nama ?? row.anggota.id }}<span class="kd2-sub">{{ row.anggota.nomorAnggota ?? row.anggota.id }}</span></template>
      <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
      <template #cell-aksi="{ row }"><RouterLink :to="`/pengajuan/${row.id}`" class="ds-btn ds-btn--secondary ds-btn--sm">Detail</RouterLink></template>
    </DataTable>
  </div>
</template>
