<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, LinearScale, Tooltip,
} from 'chart.js'
import AppIcon from '@/components/ds/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import StatCard from '../components/StatCard.vue'
import EmptyState from '../components/EmptyState.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import { getStatusMeta } from '@/design-system/status'
import { angkaId, rupiah, rupiahRingkas } from '@/utils/format'
import { getStatistik, type Statistik } from '../api'
import { useAsync } from '../composables'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, DoughnutController, ArcElement, Tooltip)

/**
 * PBI-FE-KD2-13 Statistik (template: halaman statistik).
 * Filter periode satu baris, maks. 4 kartu ringkasan, grafik batang untuk perbandingan per periode,
 * donut untuk komposisi status (warna dari tone status), dan tampilan tabel untuk aksesibilitas.
 * Semua warna grafik dibaca dari token --mb-*.
 */
const tahunIni = new Date().getFullYear()
const daftarTahun = Array.from({ length: 5 }, (_, i) => tahunIni - i)
const tahun = ref(tahunIni)
const periode = ref<'BULANAN' | 'KUARTALAN'>('BULANAN')
const modeTabel = ref(false)

const { data, loading, error, load } = useAsync<Statistik | null>(() => getStatistik(periode.value, tahun.value), null)

const totalPengajuan = computed(() => data.value?.komposisiStatus.reduce((a, k) => a + k.jumlah, 0) ?? 0)
const kosong = computed(() => !!data.value && data.value.totalPinjaman === 0 && data.value.totalPembayaran === 0 && totalPengajuan.value === 0)
const komposisi = computed(() => (data.value?.komposisiStatus ?? [])
  .filter((k) => k.jumlah > 0)
  .map((k) => ({ ...k, ...getStatusMeta(k.status) })))

const canvasPeriode = ref<HTMLCanvasElement | null>(null)
const canvasKomposisi = ref<HTMLCanvasElement | null>(null)
let charts: Chart[] = []

const token = (nama: string) => getComputedStyle(document.documentElement).getPropertyValue(nama).trim()

function gambar(s: Statistik): void {
  charts.forEach((c) => c.destroy())
  charts = []
  const font = { family: token('--mb-font-body'), size: 11 }
  const tooltip = {
    backgroundColor: token('--mb-netral-900'), padding: 10, cornerRadius: 10, titleFont: { ...font, weight: 700 as const }, bodyFont: font,
  }
  if (canvasPeriode.value) {
    charts.push(new Chart(canvasPeriode.value, {
      type: 'bar',
      data: {
        labels: s.items.map((i) => i.label),
        datasets: [
          { label: 'Pinjaman disetujui', data: s.items.map((i) => i.totalNominalDisetujui), backgroundColor: token('--mb-chart-1'), borderRadius: 6, maxBarThickness: 22 },
          { label: 'Pembayaran diterima', data: s.items.map((i) => i.totalPembayaran), backgroundColor: token('--mb-chart-2'), borderRadius: 6, maxBarThickness: 22 },
        ],
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { ...tooltip, callbacks: { label: (c) => ` ${c.dataset.label}: ${rupiah(Number(c.raw))}` } } },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: token('--mb-text-muted'), font } },
          y: { grid: { color: token('--mb-netral-200') }, border: { display: false }, ticks: { color: token('--mb-text-muted'), font, callback: (v) => rupiahRingkas(Number(v)) } },
        },
      },
    }))
  }
  if (canvasKomposisi.value) {
    charts.push(new Chart(canvasKomposisi.value, {
      type: 'doughnut',
      data: {
        labels: komposisi.value.map((k) => k.label),
        datasets: [{
          data: komposisi.value.map((k) => k.jumlah),
          backgroundColor: komposisi.value.map((k) => token(`--mb-tone-${k.tone}-solid`)),
          borderWidth: 0, spacing: 3, borderRadius: 4,
        }],
      },
      options: { maintainAspectRatio: false, cutout: '74%', plugins: { legend: { display: false }, tooltip } },
    }))
  }
}

async function muat(): Promise<void> {
  await load()
  await nextTick()
  if (data.value && !kosong.value) gambar(data.value)
}
watch([tahun, periode], muat)
onMounted(muat)
onBeforeUnmount(() => charts.forEach((c) => c.destroy()))

const tabelCols: Column[] = [
  { key: 'label', label: 'Periode' },
  { key: 'jumlahPinjaman', label: 'Pinjaman', align: 'right', format: (v) => angkaId(v as number) },
  { key: 'totalNominalDisetujui', label: 'Nominal disetujui', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'totalPembayaran', label: 'Pembayaran', align: 'right', format: (v) => rupiah(v as number) },
]
</script>

<template>
  <PageHeader title="Statistik Simpan Pinjam" subtitle="Pinjaman yang disetujui, pembayaran yang diterima, dan status pengajuan."
              icon="umum" :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Statistik' }]" />

  <div class="kd2-row" style="margin-bottom: var(--mb-space-4)">
    <div class="ds-seg" role="group" aria-label="Jenis periode">
      <button type="button" :aria-pressed="periode === 'BULANAN'" @click="periode = 'BULANAN'">Bulanan</button>
      <button type="button" :aria-pressed="periode === 'KUARTALAN'" @click="periode = 'KUARTALAN'">Kuartalan</button>
    </div>
    <select v-model.number="tahun" class="ds-select" style="width: auto; min-height: 36px; border-radius: var(--mb-radius-full)" aria-label="Tahun">
      <option v-for="t in daftarTahun" :key="t" :value="t">{{ t }}</option>
    </select>
    <span class="ds-caption">Seluruh anggota koperasi</span>
    <button type="button" class="ds-btn ds-btn--ghost ds-btn--sm" style="margin-left: auto" :aria-pressed="modeTabel" @click="modeTabel = !modeTabel">
      <AppIcon :name="modeTabel ? 'chart-bar' : 'list'" :size="16" />{{ modeTabel ? 'Lihat sebagai grafik' : 'Lihat sebagai tabel' }}
    </button>
  </div>

  <div class="kd2-g kd2-g-4" style="margin-bottom: var(--mb-space-4)">
    <template v-if="loading && !data"><StatCard v-for="n in 4" :key="n" loading /></template>
    <template v-else-if="data">
      <StatCard label="Pinjaman disetujui" :value="angkaId(data.totalPinjaman)" icon="kd2">pinjaman pada {{ tahun }}</StatCard>
      <StatCard label="Nominal disetujui" :value="rupiahRingkas(data.totalNominalDisetujui)" icon="cash">{{ rupiah(data.totalNominalDisetujui) }}</StatCard>
      <StatCard label="Pembayaran diterima" :value="rupiahRingkas(data.totalPembayaran)" icon="wallet" mod="kd1">{{ rupiah(data.totalPembayaran) }}</StatCard>
      <StatCard label="Pengajuan masuk" :value="angkaId(totalPengajuan)" icon="umum" mod="umum">semua status</StatCard>
    </template>
  </div>

  <div v-if="error" class="ds-card"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="muat" /></div>
  <div v-else-if="loading && !data" class="kd2-g kd2-g-main">
    <div class="ds-card ds-card__body"><span class="ds-skeleton" style="height: 260px; border-radius: 12px" /></div>
    <div class="ds-card ds-card__body"><span class="ds-skeleton" style="height: 260px; border-radius: 12px" /></div>
  </div>
  <div v-else-if="kosong" class="ds-card">
    <EmptyState icon="umum" title="Belum ada data periode ini" desc="Statistik muncul setelah ada pengajuan, pinjaman, atau pembayaran pada tahun yang dipilih." />
  </div>

  <div v-show="data && !kosong && !error" class="kd2-g kd2-g-main" :aria-busy="loading">
    <div class="ds-card">
      <div class="ds-card__head">
        <h3>Pinjaman disetujui dan pembayaran</h3>
        <span class="ds-caption">per {{ periode === 'BULANAN' ? 'bulan' : 'kuartal' }}, {{ tahun }}</span>
      </div>
      <div v-show="!modeTabel" class="ds-card__body">
        <ul class="ds-legend">
          <li><i style="background: var(--mb-chart-1)" />Pinjaman disetujui</li>
          <li><i style="background: var(--mb-chart-2)" />Pembayaran diterima</li>
        </ul>
        <div class="ds-chart kd2-chart"><canvas ref="canvasPeriode" role="img" aria-label="Grafik batang pinjaman disetujui dan pembayaran per periode" /></div>
      </div>
      <DataTable v-if="modeTabel && data" bare :per-page="0" :columns="tabelCols" :rows="data.items" row-key="label" />
    </div>

    <div class="ds-card">
      <div class="ds-card__head"><h3>Status pengajuan</h3></div>
      <div class="ds-card__body">
        <div v-show="!modeTabel">
          <div class="ds-chart" style="height: 200px">
            <canvas ref="canvasKomposisi" role="img" aria-label="Grafik donut komposisi status pengajuan" />
            <div style="position: absolute; inset: 0; display: grid; place-content: center; text-align: center; pointer-events: none">
              <span class="ds-caption">Pengajuan</span>
              <span class="ds-stat__value">{{ angkaId(totalPengajuan) }}</span>
            </div>
          </div>
          <ul class="ds-legend" style="justify-content: center; margin: var(--mb-space-4) 0 0">
            <li v-for="k in komposisi" :key="k.status" :class="['ds-legend__pill', `ds-legend__pill--${k.tone}`]"><span>{{ k.label }}</span><b>{{ k.jumlah }}</b></li>
          </ul>
        </div>
        <dl v-if="modeTabel" class="ds-dl">
          <div v-for="k in komposisi" :key="k.status"><dt>{{ k.label }}</dt><dd>{{ k.jumlah }}</dd></div>
        </dl>
      </div>
    </div>
  </div>
</template>
