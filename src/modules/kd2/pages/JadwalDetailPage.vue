<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { rupiah, tanggal, tanggalWaktu } from '@/utils/format'
import { getDetailJadwal, type JadwalDetail } from '../api'
import { useAsync, labelKode } from '../composables'

// PBI-FE-KD2-09 Detail Jadwal Angsuran beserta pembayarannya
const route = useRoute()
const id = String(route.params.id)
const { data, loading, load } = useAsync<JadwalDetail | null>(() => getDetailJadwal(id), null)
onMounted(load)

const bayarCols: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'tanggalPembayaran', label: 'Tanggal', format: (v) => tanggalWaktu(v as string) },
  { key: 'nominal', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'porsiDenda', label: 'Denda', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'porsiJasa', label: 'Jasa', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'porsiPokok', label: 'Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'metode', label: 'Metode', format: (v) => labelKode(v as string) },
]
</script>

<template>
  <PageHeader title="Detail Jadwal Angsuran" :subtitle="id" :back="data ? `/pinjaman/${data.jadwal.pinjamanId}` : '/pinjaman'" />
  <p v-if="loading && !data">Memuat data...</p>
  <template v-if="data">
    <div class="kd2-grid">
      <div class="ds-card ds-card__body">
        <h2 class="kd2-card-title">Jadwal</h2>
        <dl class="kd2-dl">
          <dt>Pinjaman</dt><dd><RouterLink :to="`/pinjaman/${data.jadwal.pinjamanId}`">{{ data.jadwal.pinjamanId }}</RouterLink></dd>
          <dt>Anggota</dt><dd>{{ data.anggota?.nama ?? data.anggota?.id ?? '-' }}</dd>
          <dt>Angsuran Ke</dt><dd>{{ data.jadwal.nomorAngsuran }}</dd>
          <dt>Jatuh Tempo</dt><dd>{{ tanggal(data.jadwal.tanggalJatuhTempo) }}</dd>
          <dt>Status</dt><dd><StatusBadge :code="data.jadwal.status" /></dd>
        </dl>
      </div>
      <div class="ds-card ds-card__body">
        <h2 class="kd2-card-title">Tagihan</h2>
        <dl class="kd2-dl">
          <dt>Pokok</dt><dd>{{ rupiah(data.jadwal.pokokTerbayar) }} / {{ rupiah(data.jadwal.pokokTerjadwal) }} (sisa {{ rupiah(data.jadwal.sisaPokokJadwal) }})</dd>
          <dt>Jasa</dt><dd>{{ rupiah(data.jadwal.jasaTerbayar) }} / {{ rupiah(data.jadwal.jasaTerjadwal) }} (sisa {{ rupiah(data.jadwal.sisaJasa) }})</dd>
          <template v-if="data.jadwal.denda">
            <dt>Denda</dt><dd>{{ rupiah(data.jadwal.denda.terbayar) }} / {{ rupiah(data.jadwal.denda.nominal) }}
              ({{ data.jadwal.denda.hariTerlambat }} hari) <StatusBadge :code="data.jadwal.denda.status" /></dd>
          </template>
          <dt>Total Tagihan</dt><dd>{{ rupiah(data.jadwal.totalTagihan) }}</dd>
        </dl>
      </div>
    </div>
    <h2 class="kd2-section-title">Pembayaran Jadwal Ini</h2>
    <DataTable :columns="bayarCols" :rows="data.pembayaran" row-key="id" empty-text="Belum ada pembayaran untuk jadwal ini.">
      <template #cell-id="{ row }"><RouterLink :to="`/pembayaran/${row.id}`">{{ row.id }}</RouterLink></template>
    </DataTable>
  </template>
</template>
