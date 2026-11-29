<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { api } from '@/services/http'
import { getDaftarGerai, type GeraiItem } from '@/modules/kd3/api'
import {
  Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend,
} from 'chart.js'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

interface ReturItem {
  returId: string
  geraiId?: string
  tanggalRetur?: string
  totalRefund?: number
  status?: string
  detail?: Array<{
    produkId?: string
    namaProduk?: string
    jumlah?: number
    nilaiRefund?: number
  }>
}

const gerai = ref<GeraiItem[]>([])
const geraiId = ref('')
const tanggalMulai = ref('')
const tanggalAkhir = ref('')
const rows = ref<ReturItem[]>([])
const loading = ref(false)
const error = ref('')
const canvas = ref<HTMLCanvasElement | null>(null)
let chart: Chart | null = null

const totalRefund = computed(() =>
  rows.value.reduce((sum, r) => sum + Number(r.totalRefund || 0), 0),
)

const totalUnit = computed(() =>
  rows.value.reduce((sum, r) =>
    sum + (r.detail || []).reduce((s, d) => s + Number(d.jumlah || 0), 0), 0),
)

const rekap = computed(() => {
  const map = new Map<string, { id: string; nama: string; jumlah: number; refund: number }>()
  for (const retur of rows.value) {
    for (const detail of retur.detail || []) {
      const id = detail.produkId || detail.namaProduk || 'produk-lain'
      const current = map.get(id) || {
        id,
        nama: detail.namaProduk || id,
        jumlah: 0,
        refund: 0,
      }
      current.jumlah += Number(detail.jumlah || 0)
      current.refund += Number(detail.nilaiRefund || 0)
      map.set(id, current)
    }
  }
  return [...map.values()].sort((a, b) => b.jumlah - a.jumlah)
})

const teratas = computed(() => rekap.value.slice(0, 5))

function uang(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function hancurkanChart() {
  chart?.destroy()
  chart = null
}

function gambarChart() {
  if (!canvas.value) return
  hancurkanChart()
  chart = new Chart(canvas.value, {
    type: 'bar',
    data: {
      labels: teratas.value.map(x => x.nama),
      datasets: [{
        label: 'Jumlah Unit Diretur',
        data: teratas.value.map(x => x.jumlah),
        backgroundColor: 'rgba(46, 125, 90, 0.75)',
        borderRadius: 5,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
    },
  })
}

async function load() {
  loading.value = true
  error.value = ''
  hancurkanChart()
  try {
    const response = await api.kd3.get('/api/retur', {
      params: {
        geraiId: geraiId.value || undefined,
        tanggalMulai: tanggalMulai.value || undefined,
        tanggalAkhir: tanggalAkhir.value || undefined,
      },
    })
    const body = response.data?.data ?? response.data
    rows.value = (Array.isArray(body) ? body : body?.data ?? [])
      .filter((r: ReturItem) => r.status === 'DISETUJUI')

    await nextTick()
    gambarChart()
  } catch (e: unknown) {
    const err = e as { response?: { data?: { message?: string } }; message?: string }
    error.value = err.response?.data?.message || err.message || 'Laporan retur gagal dimuat.'
    rows.value = []
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    gerai.value = await getDaftarGerai({ status: true })
  } catch {
    // Filter gerai tetap dapat digunakan tanpa daftar opsi.
  }
  await load()
})

watch([geraiId, tanggalMulai, tanggalAkhir], load)
onBeforeUnmount(hancurkanChart)
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd3" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li><RouterLink to="/retur">Persetujuan Retur</RouterLink></li>
            <li aria-current="page">Laporan Retur</li>
          </ol>
          <h1 class="ds-h1">Laporan Retur</h1>
          <p class="ds-page-header__desc">Rekap produk dan jumlah barang yang telah disetujui untuk diretur.</p>
        </div>
      </div>
    </header>

    <section class="ds-card">
      <div class="ds-section-heading"><h2 class="ds-h3">Filter Laporan</h2></div>
      <div class="ds-form-grid">
        <label class="ds-field">
          <span class="ds-field__label">Tanggal Mulai</span>
          <input v-model="tanggalMulai" type="date" class="ds-input" />
        </label>
        <label class="ds-field">
          <span class="ds-field__label">Tanggal Akhir</span>
          <input v-model="tanggalAkhir" type="date" class="ds-input" />
        </label>
        <label class="ds-field">
          <span class="ds-field__label">Gerai</span>
          <select v-model="geraiId" class="ds-select">
            <option value="">Semua Gerai</option>
            <option v-for="g in gerai" :key="g.id" :value="g.id">{{ g.nama }}</option>
          </select>
        </label>
        <div class="ds-field">
          <span class="ds-field__label">&nbsp;</span>
          <button class="ds-btn ds-btn--secondary" :disabled="loading" @click="load">Terapkan Filter</button>
        </div>
      </div>
    </section>

    <div v-if="error" class="ds-empty ds-empty--error" role="alert">
      <AppIcon name="alert-circle" :size="24" />
      <p>{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
    </div>
    <div v-else-if="loading" class="ds-empty"><p>Memuat laporan...</p></div>

    <template v-else>
      <section class="ds-grid ds-grid--3">
        <article class="ds-card">
          <span class="ds-field__label">Total Retur Disetujui</span>
          <strong class="ds-h2">{{ rows.length }}</strong>
        </article>
        <article class="ds-card">
          <span class="ds-field__label">Total Unit Diretur</span>
          <strong class="ds-h2">{{ totalUnit }}</strong>
        </article>
        <article class="ds-card">
          <span class="ds-field__label">Total Refund</span>
          <strong class="ds-h2">{{ uang(totalRefund) }}</strong>
        </article>
      </section>

      <section class="ds-card">
        <div class="ds-section-heading">
          <div>
            <h2 class="ds-h3">Lima Produk dengan Retur Terbanyak</h2>
            <p class="ds-body">Berdasarkan jumlah unit pada retur yang disetujui.</p>
          </div>
        </div>
        <div style="height: 320px; position: relative">
          <canvas ref="canvas" aria-label="Grafik lima produk dengan retur terbanyak"></canvas>
        </div>
      </section>

      <section class="ds-table-card">
        <div class="ds-section-heading"><h2 class="ds-h3">Rekap Retur per Produk</h2></div>
        <div v-if="!rekap.length" class="ds-empty">
          <p>Belum ada data retur disetujui pada periode ini.</p>
        </div>
        <div v-else class="ds-table-wrap">
          <table class="ds-table">
            <thead><tr><th>Produk</th><th>Jumlah Diretur</th><th>Total Refund</th></tr></thead>
            <tbody>
              <tr v-for="item in rekap" :key="item.id">
                <td><strong>{{ item.nama }}</strong></td>
                <td>{{ item.jumlah }}</td>
                <td>{{ uang(item.refund) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>