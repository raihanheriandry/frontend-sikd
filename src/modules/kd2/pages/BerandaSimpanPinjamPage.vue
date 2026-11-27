<script setup lang="ts">
import { onMounted } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { rupiah, tanggal } from '@/utils/format'
import { getDashboard, type Dashboard } from '../api'
import { useAsync } from '../composables'

// PBI-FE-KD2-01 Beranda Simpan Pinjam
const { data, loading, load } = useAsync<Dashboard | null>(getDashboard, null)

const columns: Column[] = [
  { key: 'pinjamanId', label: 'Pinjaman' },
  { key: 'namaAnggota', label: 'Anggota' },
  { key: 'nomorAngsuran', label: 'Angsuran Ke', align: 'center' },
  { key: 'tanggalJatuhTempo', label: 'Jatuh Tempo', format: (v) => tanggal(v as string) },
  { key: 'hariKeterlambatan', label: 'Terlambat (hari)', align: 'right' },
  { key: 'sisaPokok', label: 'Sisa Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'status', label: 'Status' },
]

onMounted(load)
</script>

<template>
  <PageHeader title="Beranda Simpan Pinjam" subtitle="Ringkasan plafon, pengajuan, dan pinjaman koperasi." />

  <div v-if="data" class="kd2-stats">
    <RouterLink to="/plafon-pinjaman?status=AKTIF" class="kd2-stat-link">
      <div class="ds-stat"><span class="ds-stat__label">Plafon Aktif</span><span class="ds-stat__value">{{ data.jumlahPlafonAktif }}</span></div>
    </RouterLink>
    <div class="ds-stat"><span class="ds-stat__label">Total Limit Plafon Aktif</span><span class="ds-stat__value">{{ rupiah(data.totalLimitPlafonAktif) }}</span></div>
    <div class="ds-stat"><span class="ds-stat__label">Total Plafon Terpakai</span><span class="ds-stat__value">{{ rupiah(data.totalPlafonTerpakai) }}</span></div>
    <RouterLink to="/pengajuan?status=DIAJUKAN" class="kd2-stat-link">
      <div class="ds-stat"><span class="ds-stat__label">Pengajuan Menunggu</span><span class="ds-stat__value">{{ data.jumlahPengajuanDiajukan }}</span></div>
    </RouterLink>
    <RouterLink to="/pinjaman?status=BERJALAN" class="kd2-stat-link">
      <div class="ds-stat"><span class="ds-stat__label">Pinjaman Berjalan</span><span class="ds-stat__value">{{ data.jumlahPinjamanBerjalan }}</span></div>
    </RouterLink>
    <RouterLink to="/jadwal/jatuh-tempo" class="kd2-stat-link">
      <div class="ds-stat kd2-alert-strip"><span class="ds-stat__label">Angsuran Jatuh Tempo</span><span class="ds-stat__value">{{ data.jumlahAngsuranJatuhTempo }}</span></div>
    </RouterLink>
  </div>

  <h2 class="kd2-section-title">Angsuran Jatuh Tempo Teratas</h2>
  <DataTable :columns="columns" :rows="data?.angsuranJatuhTempoTeratas ?? []" row-key="jadwalId" :loading="loading"
             empty-text="Tidak ada angsuran yang jatuh tempo.">
    <template #cell-pinjamanId="{ row }"><RouterLink :to="`/pinjaman/${row.pinjamanId}`">{{ row.pinjamanId }}</RouterLink></template>
    <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
  </DataTable>
  <p><RouterLink to="/jadwal/jatuh-tempo">Lihat semua angsuran jatuh tempo</RouterLink></p>
</template>
