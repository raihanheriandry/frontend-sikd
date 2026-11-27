<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Legend, LinearScale, Tooltip,
} from 'chart.js'
import PageHeader from '../components/PageHeader.vue'
import { rupiah } from '@/utils/format'
import { labelKode } from '../composables'
import { getStatistik, type Statistik } from '../api'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, DoughnutController, ArcElement, Tooltip, Legend)

/** PBI-FE-KD2-13 Statistik: pinjaman disetujui dan pembayaran per periode, serta komposisi status pengajuan. */
const tahunIni = new Date().getFullYear()
const tahun = ref(tahunIni)
const periode = ref<'BULANAN' | 'KUARTALAN'>('BULANAN')
const data = ref<Statistik | null>(null)
const loading = ref(false)

const canvasPinjaman = ref<HTMLCanvasElement | null>(null)
const canvasPembayaran = ref<HTMLCanvasElement | null>(null)
const canvasKomposisi = ref<HTMLCanvasElement | null>(null)
let charts: Chart[] = []

const WARNA = ['#1f5f8b', '#067647', '#b54708', '#b42318', '#667085', '#7a5af8']
const rupiahTick = { callback: (v: string | number) => rupiah(Number(v)) }

function gambar(s: Statistik): void {
  charts.forEach((c) => c.destroy())
  charts = []
  const labels = s.items.map((i) => i.label)
  if (canvasPinjaman.value) {
    charts.push(new Chart(canvasPinjaman.value, {
      type: 'bar',
      data: { labels, datasets: [{ label: 'Nominal disetujui', data: s.items.map((i) => i.totalNominalDisetujui), backgroundColor: WARNA[0] }] },
      options: { maintainAspectRatio: false, scales: { y: { ticks: rupiahTick } } },
    }))
  }
  if (canvasPembayaran.value) {
    charts.push(new Chart(canvasPembayaran.value, {
      type: 'bar',
      data: { labels, datasets: [{ label: 'Total pembayaran', data: s.items.map((i) => i.totalPembayaran), backgroundColor: WARNA[1] }] },
      options: { maintainAspectRatio: false, scales: { y: { ticks: rupiahTick } } },
    }))
  }
  if (canvasKomposisi.value) {
    charts.push(new Chart(canvasKomposisi.value, {
      type: 'doughnut',
      data: {
        labels: s.komposisiStatus.map((k) => labelKode(k.status)),
        datasets: [{ data: s.komposisiStatus.map((k) => k.jumlah), backgroundColor: WARNA }],
      },
      options: { maintainAspectRatio: false },
    }))
  }
}

async function load(): Promise<void> {
  loading.value = true
  try {
    data.value = await getStatistik(periode.value, tahun.value)
    await nextTick()
    gambar(data.value)
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  } finally {
    loading.value = false
  }
}

onMounted(load)
onBeforeUnmount(() => charts.forEach((c) => c.destroy()))
</script>

<template>
  <PageHeader title="Statistik Simpan Pinjam" />
  <div class="ds-card ds-card__body">
    <div class="kd2-filters">
      <label class="ds-field"><span class="ds-field__label">Tahun</span>
        <input v-model.number="tahun" type="number" min="2000" :max="tahunIni + 1" class="ds-input" /></label>
      <label class="ds-field"><span class="ds-field__label">Periode</span>
        <select v-model="periode" class="ds-select">
          <option value="BULANAN">Bulanan</option>
          <option value="KUARTALAN">Kuartalan</option>
        </select></label>
      <button type="button" class="ds-btn ds-btn--primary" :disabled="loading" @click="load">Tampilkan</button>
    </div>
    <div v-if="data" class="kd2-stats">
      <div class="ds-stat"><span class="ds-stat__label">Jumlah Pinjaman</span><span class="ds-stat__value">{{ data.totalPinjaman }}</span></div>
      <div class="ds-stat"><span class="ds-stat__label">Total Disetujui</span><span class="ds-stat__value">{{ rupiah(data.totalNominalDisetujui) }}</span></div>
      <div class="ds-stat"><span class="ds-stat__label">Total Pembayaran</span><span class="ds-stat__value">{{ rupiah(data.totalPembayaran) }}</span></div>
    </div>
  </div>
  <div v-show="data" class="kd2-grid">
    <div class="ds-card ds-card__body"><h2 class="kd2-card-title">Pinjaman Disetujui per Periode</h2><div class="kd2-chart"><canvas ref="canvasPinjaman" /></div></div>
    <div class="ds-card ds-card__body"><h2 class="kd2-card-title">Pembayaran per Periode</h2><div class="kd2-chart"><canvas ref="canvasPembayaran" /></div></div>
    <div class="ds-card ds-card__body"><h2 class="kd2-card-title">Komposisi Status Pengajuan</h2><div class="kd2-chart"><canvas ref="canvasKomposisi" /></div></div>
  </div>
</template>
