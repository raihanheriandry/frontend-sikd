<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import TabBar from '../components/TabBar.vue'
import EmptyState from '../components/EmptyState.vue'
import DetailSkeleton from '../components/DetailSkeleton.vue'
import { rupiah, tanggal, tanggalWaktu } from '@/utils/format'
import { getDetailPinjaman, type PinjamanDetail } from '../api'
import { useAsync, labelKode, labelMetode } from '../composables'

/**
 * PBI-FE-KD2-08 Detail Pinjaman (template: halaman detail).
 * Kartu utama = sisa pokok + progress; kartu "angsuran berikutnya" = jadwal pertama yang belum lunas (dengan tombol Bayar);
 * tab Jadwal Angsuran / Riwayat Pembayaran; panel ringkasan jasa & denda + skema.
 */
const route = useRoute()
const id = String(route.params.id)
const { data, loading, error, load } = useAsync<PinjamanDetail | null>(() => getDetailPinjaman(id), null)
onMounted(load)

const persen = computed(() => {
  const r = data.value?.ringkasan
  return r && r.nominalDisetujui > 0 ? Math.round((r.totalPokokTerbayar * 100) / r.nominalDisetujui) : 0
})
const jadwalBayar = computed(() => data.value?.jadwalAngsuran.find((j) => j.status !== 'LUNAS') ?? null)
const persenJasa = (bp: number) => `${Math.floor(bp / 100)},${String(bp % 100).padStart(2, '0')}%`
const namaAnggota = computed(() => data.value?.pinjaman.anggota.nama ?? data.value?.pinjaman.anggota.id ?? '')

const tab = ref('jadwal')
const tabs = computed(() => [
  { key: 'jadwal', label: 'Jadwal Angsuran', count: data.value?.jadwalAngsuran.length ?? 0 },
  { key: 'riwayat', label: 'Riwayat Pembayaran', count: data.value?.riwayatPembayaran.length ?? 0 },
])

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
  { key: 'id', label: 'ID Pembayaran' },
  { key: 'tanggalPembayaran', label: 'Tanggal', format: (v) => tanggalWaktu(v as string) },
  { key: 'jenis', label: 'Jenis', format: (v) => labelKode(v as string) },
  { key: 'nomorAngsuran', label: 'Angsuran Ke', align: 'center', format: (v) => (v == null ? '-' : String(v)) },
  { key: 'nominal', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'metode', label: 'Metode', format: (v) => labelMetode(v as string) },
]
</script>

<template>
  <PageHeader :title="id" back="/pinjaman"
              :subtitle="data ? `${namaAnggota} · disetujui ${tanggal(data.pinjaman.tanggalPersetujuan)} · ${data.pinjaman.tenorBulan} bulan` : undefined"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pinjaman', to: '/pinjaman' }, { label: id }]">
    <template v-if="data" #badge><StatusBadge :code="data.pinjaman.status" /></template>
    <template v-if="data" #actions>
      <RouterLink v-if="data.aksiTersedia.lunasi" :to="`/pembayaran/pelunasan/create?pinjamanId=${id}`" class="ds-btn ds-btn--primary">Lunasi Pinjaman</RouterLink>
    </template>
    <template v-if="data" #tabs><TabBar v-model="tab" :tabs="tabs" label="Data terkait pinjaman" /></template>
  </PageHeader>

  <DetailSkeleton v-if="loading && !data" />
  <div v-else-if="error && !data" class="ds-card"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="load" /></div>

  <template v-else-if="data">
    <div class="kd2-g kd2-g-main">
      <div class="kd2-hero">
        <span class="ds-overline">Sisa pokok · {{ id }}</span>
        <div class="kd2-hero__big">{{ rupiah(data.ringkasan.sisaPokok) }}</div>
        <div class="ds-caption" style="margin-top: 4px">
          dari {{ rupiah(data.ringkasan.nominalDisetujui) }} · {{ persen }}% pokok terbayar ·
          {{ data.ringkasan.jumlahAngsuranLunas }} dari {{ data.ringkasan.jumlahAngsuran }} angsuran lunas
        </div>
        <div class="ds-progress ds-progress--lg kd2-mt-4" role="progressbar" :aria-valuenow="persen" aria-valuemin="0" aria-valuemax="100"
             :aria-label="`Pokok terbayar ${persen}%`"><span :style="{ width: `${persen}%` }" /></div>
      </div>

      <div class="kd2-loan-card">
        <template v-if="jadwalBayar">
          <span class="ds-overline ds-text-muted">Angsuran berikutnya · ke-{{ jadwalBayar.nomorAngsuran }}</span>
          <div class="ds-stat__value" style="margin: 6px 0">{{ rupiah(jadwalBayar.totalTagihan) }}</div>
          <StatusBadge :code="jadwalBayar.status" />
          <p class="ds-body ds-text-secondary" style="margin: 10px 0 0">
            Jatuh tempo {{ tanggal(jadwalBayar.tanggalJatuhTempo) }}.
            <template v-if="jadwalBayar.denda">Ada denda keterlambatan {{ rupiah(jadwalBayar.denda.sisa) }} ({{ jadwalBayar.denda.hariTerlambat }} hari).</template>
          </p>
          <div class="kd2-row kd2-mt-4">
            <RouterLink :to="`/jadwal/${jadwalBayar.id}`" class="ds-label">Lihat rincian</RouterLink>
            <RouterLink v-if="data.aksiTersedia.bayarAngsuran" style="margin-left: auto" class="ds-btn ds-btn--primary ds-btn--sm"
                        :to="`/pembayaran/angsuran/create?pinjamanId=${id}&jadwalId=${jadwalBayar.id}`">Bayar Angsuran</RouterLink>
          </div>
        </template>
        <div v-else class="kd2-row">
          <svg class="ds-status-icon ds-status-icon--success" aria-hidden="true"><use href="#s-success" /></svg>
          <span class="ds-body-strong">Semua angsuran sudah lunas</span>
        </div>
      </div>
    </div>

    <div class="kd2-g kd2-g-main kd2-mt-4">
      <div class="ds-card">
        <div class="ds-card__head"><h3>{{ tab === 'jadwal' ? 'Jadwal angsuran' : 'Riwayat pembayaran' }}</h3></div>
        <DataTable v-if="tab === 'jadwal'" bare :per-page="0" :columns="jadwalCols" :rows="data.jadwalAngsuran" row-key="id"
                   empty-title="Belum ada jadwal">
          <template #cell-nomorAngsuran="{ row }"><RouterLink :to="`/jadwal/${row.id}`">{{ row.nomorAngsuran }}</RouterLink></template>
          <template #cell-pokok="{ row }">{{ rupiah(row.pokokTerbayar) }} / {{ rupiah(row.pokokTerjadwal) }}</template>
          <template #cell-jasa="{ row }">{{ rupiah(row.jasaTerbayar) }} / {{ rupiah(row.jasaTerjadwal) }}</template>
          <template #cell-denda="{ row }">
            <span v-if="row.denda" class="kd2-row" style="gap: 8px; justify-content: flex-end">{{ rupiah(row.denda.nominal) }} <StatusBadge :code="row.denda.status" /></span>
            <span v-else class="ds-text-muted">-</span>
          </template>
          <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
          <template #cell-aksi="{ row }">
            <RouterLink v-if="data.aksiTersedia.bayarAngsuran && jadwalBayar?.id === row.id"
                        :to="`/pembayaran/angsuran/create?pinjamanId=${id}&jadwalId=${row.id}`" class="ds-btn ds-btn--ghost ds-btn--sm">Bayar</RouterLink>
          </template>
        </DataTable>
        <DataTable v-else bare :per-page="0" :columns="bayarCols" :rows="data.riwayatPembayaran" row-key="id"
                   empty-title="Belum ada pembayaran" empty-text="Pembayaran angsuran dan pelunasan akan tercatat di sini.">
          <template #cell-id="{ row }"><RouterLink :to="`/pembayaran/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
        </DataTable>
      </div>

      <div class="kd2-g">
        <div class="ds-card">
          <div class="ds-card__head"><h3>Jasa dan denda</h3></div>
          <div class="ds-card__body kd2-dl-body">
            <dl class="ds-dl">
              <div>
                <dt>Skema jasa</dt>
                <dd v-if="data.skemaJasa">{{ data.skemaJasa.nama ?? data.skemaJasa.id }}<small>{{ persenJasa(data.skemaJasa.jasaBasisPoin) }} per bulan</small></dd>
                <dd v-else>-</dd>
              </div>
              <div><dt>Total jasa</dt><dd>{{ rupiah(data.ringkasan.totalJasa) }}</dd></div>
              <div><dt>Jasa terbayar</dt><dd>{{ rupiah(data.ringkasan.totalJasaTerbayar) }}</dd></div>
              <div><dt>Sisa jasa</dt><dd>{{ rupiah(data.ringkasan.sisaJasa) }}</dd></div>
              <div><dt>Denda berjalan</dt><dd>{{ rupiah(data.ringkasan.totalDendaBerjalan) }}</dd></div>
              <div><dt>Angsuran jatuh tempo</dt><dd>{{ data.ringkasan.jumlahAngsuranJatuhTempo }}</dd></div>
            </dl>
          </div>
        </div>
        <div class="ds-card">
          <div class="ds-card__head"><h3>Informasi pinjaman</h3></div>
          <div class="ds-card__body kd2-dl-body">
            <dl class="ds-dl">
              <div><dt>Anggota</dt><dd>{{ namaAnggota }}<small>{{ data.pinjaman.anggota.nomorAnggota ?? data.pinjaman.anggota.id }}</small></dd></div>
              <div><dt>Plafon</dt><dd><RouterLink :to="`/plafon-pinjaman/${data.pinjaman.plafon.id}`" class="ds-code">{{ data.pinjaman.plafon.id }}</RouterLink></dd></div>
              <div><dt>Nominal disetujui</dt><dd>{{ rupiah(data.pinjaman.nominalDisetujui) }}</dd></div>
              <div><dt>Tenor</dt><dd>{{ data.pinjaman.tenorBulan }} bulan</dd></div>
              <div><dt>Tujuan</dt><dd>{{ data.pinjaman.tujuan }}</dd></div>
              <div><dt>Disetujui</dt><dd>{{ tanggalWaktu(data.pinjaman.tanggalPersetujuan) }}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  </template>
</template>
