<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { rupiah, tanggal, tanggalWaktu } from '@/utils/format'
import { getDetailPinjaman, type PinjamanDetail } from '../api'
import { useAsync, labelKode } from '../composables'

/**
 * PBI-FE-KD2-08 Detail Pinjaman: data pinjaman, progress pokok, ringkasan jasa/denda + skema,
 * jadwal (pokok, jasa, denda) dengan tombol Bayar pada jadwal pertama yang belum lunas, riwayat pembayaran.
 */
const route = useRoute()
const id = String(route.params.id)
const { data, loading, load } = useAsync<PinjamanDetail | null>(() => getDetailPinjaman(id), null)
onMounted(load)

const persen = computed(() => {
  const r = data.value?.ringkasan
  return r && r.nominalDisetujui > 0 ? Math.round((r.totalPokokTerbayar * 100) / r.nominalDisetujui) : 0
})
const jadwalBayar = computed(() => data.value?.jadwalAngsuran.find((j) => j.status !== 'LUNAS') ?? null)
const persenJasa = (bp: number) => `${Math.floor(bp / 100)},${String(bp % 100).padStart(2, '0')}%`

const jadwalCols: Column[] = [
  { key: 'nomorAngsuran', label: 'Ke', align: 'center' },
  { key: 'tanggalJatuhTempo', label: 'Jatuh Tempo', format: (v) => tanggal(v as string) },
  { key: 'pokok', label: 'Pokok (terbayar/jadwal)', align: 'right' },
  { key: 'jasa', label: 'Jasa (terbayar/jadwal)', align: 'right' },
  { key: 'denda', label: 'Denda', align: 'right' },
  { key: 'status', label: 'Status' },
  { key: 'aksi', label: 'Aksi' },
]
const bayarCols: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'tanggalPembayaran', label: 'Tanggal', format: (v) => tanggalWaktu(v as string) },
  { key: 'jenis', label: 'Jenis', format: (v) => labelKode(v as string) },
  { key: 'nomorAngsuran', label: 'Angsuran Ke', align: 'center', format: (v) => (v == null ? '-' : String(v)) },
  { key: 'nominal', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'metode', label: 'Metode' },
]
</script>

<template>
  <PageHeader title="Detail Pinjaman" :subtitle="id" back="/pinjaman">
    <template v-if="data" #actions>
      <RouterLink v-if="data.aksiTersedia.lunasi" :to="`/pembayaran/pelunasan/create?pinjamanId=${id}`" class="ds-btn ds-btn--primary">Lunasi Pinjaman</RouterLink>
    </template>
  </PageHeader>

  <p v-if="loading && !data">Memuat data...</p>
  <template v-if="data">
    <div class="kd2-grid">
      <div class="ds-card ds-card__body">
        <h2 class="kd2-card-title">Pinjaman</h2>
        <dl class="kd2-dl">
          <dt>Anggota</dt><dd>{{ data.pinjaman.anggota.nama ?? '-' }} ({{ data.pinjaman.anggota.nomorAnggota ?? data.pinjaman.anggota.id }})</dd>
          <dt>Plafon</dt><dd><RouterLink :to="`/plafon-pinjaman/${data.pinjaman.plafon.id}`">{{ data.pinjaman.plafon.id }}</RouterLink></dd>
          <dt>Nominal Disetujui</dt><dd>{{ rupiah(data.pinjaman.nominalDisetujui) }}</dd>
          <dt>Tenor</dt><dd>{{ data.pinjaman.tenorBulan }} bulan</dd>
          <dt>Tujuan</dt><dd>{{ data.pinjaman.tujuan }}</dd>
          <dt>Disetujui</dt><dd>{{ tanggalWaktu(data.pinjaman.tanggalPersetujuan) }}</dd>
          <dt>Status</dt><dd><StatusBadge :code="data.pinjaman.status" /></dd>
        </dl>
        <p class="ds-field__label" style="margin-top: 12px">Pokok terbayar {{ persen }}%</p>
        <div class="kd2-progress"><span :style="{ width: `${persen}%` }" /></div>
        <p class="kd2-muted">{{ rupiah(data.ringkasan.totalPokokTerbayar) }} dari {{ rupiah(data.ringkasan.nominalDisetujui) }}</p>
      </div>
      <div class="ds-card ds-card__body">
        <h2 class="kd2-card-title">Ringkasan Jasa dan Denda</h2>
        <dl class="kd2-dl">
          <dt>Skema Jasa</dt>
          <dd v-if="data.skemaJasa">{{ data.skemaJasa.nama ?? data.skemaJasa.id }} ({{ persenJasa(data.skemaJasa.jasaBasisPoin) }} per bulan)</dd>
          <dd v-else>-</dd>
          <dt>Total Jasa</dt><dd>{{ rupiah(data.ringkasan.totalJasa) }}</dd>
          <dt>Jasa Terbayar</dt><dd>{{ rupiah(data.ringkasan.totalJasaTerbayar) }}</dd>
          <dt>Sisa Jasa</dt><dd>{{ rupiah(data.ringkasan.sisaJasa) }}</dd>
          <dt>Sisa Pokok</dt><dd>{{ rupiah(data.ringkasan.sisaPokok) }}</dd>
          <dt>Denda Berjalan</dt><dd>{{ rupiah(data.ringkasan.totalDendaBerjalan) }}</dd>
          <dt>Angsuran Lunas</dt><dd>{{ data.ringkasan.jumlahAngsuranLunas }} dari {{ data.ringkasan.jumlahAngsuran }}</dd>
          <dt>Jatuh Tempo</dt><dd>{{ data.ringkasan.jumlahAngsuranJatuhTempo }}</dd>
        </dl>
      </div>
    </div>

    <h2 class="kd2-section-title">Jadwal Angsuran</h2>
    <DataTable :columns="jadwalCols" :rows="data.jadwalAngsuran" row-key="id">
      <template #cell-nomorAngsuran="{ row }"><RouterLink :to="`/jadwal/${row.id}`">{{ row.nomorAngsuran }}</RouterLink></template>
      <template #cell-pokok="{ row }">{{ rupiah(row.pokokTerbayar) }} / {{ rupiah(row.pokokTerjadwal) }}</template>
      <template #cell-jasa="{ row }">{{ rupiah(row.jasaTerbayar) }} / {{ rupiah(row.jasaTerjadwal) }}</template>
      <template #cell-denda="{ row }">
        <template v-if="row.denda">{{ rupiah(row.denda.nominal) }} <StatusBadge :code="row.denda.status" /></template>
        <span v-else class="kd2-muted">-</span>
      </template>
      <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
      <template #cell-aksi="{ row }">
        <RouterLink v-if="data.aksiTersedia.bayarAngsuran && jadwalBayar?.id === row.id"
                    :to="`/pembayaran/angsuran/create?pinjamanId=${id}&jadwalId=${row.id}`" class="ds-btn ds-btn--primary ds-btn--sm">Bayar</RouterLink>
      </template>
    </DataTable>

    <h2 class="kd2-section-title">Riwayat Pembayaran</h2>
    <DataTable :columns="bayarCols" :rows="data.riwayatPembayaran" row-key="id" empty-text="Belum ada pembayaran.">
      <template #cell-id="{ row }"><RouterLink :to="`/pembayaran/${row.id}`">{{ row.id }}</RouterLink></template>
    </DataTable>
  </template>
</template>
