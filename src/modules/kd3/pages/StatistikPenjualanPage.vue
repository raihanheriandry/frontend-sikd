<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ArcElement, BarController, BarElement, CategoryScale,
  Chart, LinearScale, Tooltip, Legend,
} from 'chart.js'
import AppIcon from '@/components/ds/AppIcon.vue'
import {
  getDaftarGerai,
  getDaftarPenjualan,
  getDetailPenjualan,
  type GeraiItem,
  type PenjualanItem,
} from '@/modules/kd3/api'
import { rupiah, rupiahRingkas } from '@/utils/format'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const tahunSekarang = new Date().getFullYear()
const tahun = ref(tahunSekarang)
const periode = ref<'BULANAN' | 'KUARTALAN'>('BULANAN')
const geraiId = ref('')

const daftarTahun = Array.from({ length: 5 }, (_, i) => tahunSekarang - i)
const gerai = ref<GeraiItem[]>([])
const transaksi = ref<PenjualanItem[]>([])
const produkTerlaris = ref<Array<{ nama: string; jumlah: number; omzet: number }>>([])

const loading = ref(false)
const error = ref('')
const canvas = ref<HTMLCanvasElement | null>(null)
let chart: Chart | null = null

const totalOmzet = computed(() =>
  transaksi.value
    .filter(t => t.status === 'SELESAI')
    .reduce((sum, t) => sum + Number(t.total || 0), 0),
)

const transaksiSelesai = computed(() =>
  transaksi.value.filter(t => t.status === 'SELESAI'),
)

const omzetTunai = computed(() =>
  transaksiSelesai.value
    .filter(t => t.metodePembayaran === 'TUNAI')
    .reduce((sum, t) => sum + Number(t.total || 0), 0),
)

const omzetTempo = computed(() =>
  transaksiSelesai.value
    .filter(t => t.metodePembayaran === 'TEMPO')
    .reduce((sum, t) => sum + Number(t.total || 0), 0),
)

const rataTransaksi = computed(() =>
  transaksiSelesai.value.length
    ? totalOmzet.value / transaksiSelesai.value.length
    : 0,
)

const labelPeriode = computed(() => {
  if (periode.value === 'BULANAN') {
    return ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
  }
  return ['Kuartal 1', 'Kuartal 2', 'Kuartal 3', 'Kuartal 4']
})

const dataGrafik = computed(() => {
  const tunai = labelPeriode.value.map(() => 0)
  const tempo = labelPeriode.value.map(() => 0)

  for (const item of transaksiSelesai.value) {
    if (!item.tanggalTransaksi) continue
    const date = new Date(item.tanggalTransaksi)
    if (Number.isNaN(date.getTime())) continue

    const month = date.getMonth()
    const index = periode.value === 'BULANAN'
      ? month
      : Math.floor(month / 3)

    if (item.metodePembayaran === 'TUNAI') {
      tunai[index] = (tunai[index] ?? 0) + Number(item.total || 0)
    } else if (item.metodePembayaran === 'TEMPO') {
      tempo[index] = (tempo[index] ?? 0) + Number(item.total || 0)
    }
  }

  return { tunai, tempo }
})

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
      labels: labelPeriode.value,
      datasets: [
        {
          label: 'Tunai',
          data: dataGrafik.value.tunai,
          backgroundColor: 'rgba(66, 133, 244, 0.75)',
          borderRadius: 5,
        },
        {
          label: 'Tempo',
          data: dataGrafik.value.tempo,
          backgroundColor: 'rgba(46, 125, 90, 0.75)',
          borderRadius: 5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: context =>
              `${context.dataset.label}: ${rupiah(Number(context.raw || 0))}`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: value => rupiahRingkas(Number(value)),
          },
        },
      },
    },
  })
}

async function load() {
  loading.value = true
  error.value = ''
  hancurkanChart()

  try {
    const startDate = `${tahun.value}-01-01`
    const endDate = `${tahun.value}-12-31`

    const result = await getDaftarPenjualan({
      ...(geraiId.value ? { geraiId: geraiId.value } : {}),
      startDate,
      endDate,
    })

    transaksi.value = result.filter(item => {
      if (!item.tanggalTransaksi) return false
      return new Date(item.tanggalTransaksi).getFullYear() === tahun.value
    })

    // Agregasi lima produk terlaris dari detail transaksi.
    const selesai = transaksi.value.filter(t => t.status === 'SELESAI')
    const detailResults = await Promise.allSettled(
      selesai.map(t => getDetailPenjualan(t.id)),
    )

    const rekap = new Map<string, { nama: string; jumlah: number; omzet: number }>()

    for (const result of detailResults) {
      if (result.status !== 'fulfilled') continue

      for (const item of result.value.items ?? []) {
        const nama = item.namaProduk || item.produk?.nama || 'Produk'
        const jumlah = Number(item.jumlah || 0)
        const subtotal = Number(item.subtotal || 0)
        const current = rekap.get(nama) || { nama, jumlah: 0, omzet: 0 }

        current.jumlah += jumlah
        current.omzet += subtotal
        rekap.set(nama, current)
      }
    }

    produkTerlaris.value = [...rekap.values()]
      .sort((a, b) => b.jumlah - a.jumlah)
      .slice(0, 5)

  } catch {
    error.value = 'Statistik penjualan gagal dimuat. Pastikan backend KD3 aktif dan API penjualan dapat diakses.'
    transaksi.value = []
    produkTerlaris.value = []
  } finally {
    loading.value = false
    // Canvas baru dirender setelah state loading=false karena template memakai v-if/v-else.
    await nextTick()
    if (!error.value) gambarChart()
  }
}

watch([tahun, periode], load)

onMounted(async () => {
  try {
    gerai.value = await getDaftarGerai({ status: true })
  } catch {
    error.value = 'Daftar gerai gagal dimuat.'
  }
  await load()
})

onBeforeUnmount(hancurkanChart)
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon">
          <svg class="ds-icon3d" viewBox="0 0 64 64">
            <use href="#x3d-kd3" />
          </svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Gerai &amp; Persediaan</li>
            <li aria-current="page">Statistik Penjualan</li>
          </ol>
          <h1 class="ds-h1">Statistik Penjualan</h1>
          <p class="ds-page-header__desc">
            Pantau omzet, metode pembayaran, dan produk terlaris.
          </p>
        </div>
      </div>
    </header>

    <section class="ds-card">
      <div class="ds-section-heading">
        <h2 class="ds-h3">Filter Statistik</h2>
      </div>
      <div class="ds-form-grid">
        <label class="ds-field">
          <span class="ds-field__label">Periode Grafik</span>
          <select v-model="periode" class="ds-select">
            <option value="BULANAN">Bulanan</option>
            <option value="KUARTALAN">Kuartalan</option>
          </select>
        </label>

        <label class="ds-field">
          <span class="ds-field__label">Tahun</span>
          <select v-model.number="tahun" class="ds-select">
            <option v-for="t in daftarTahun" :key="t" :value="t">{{ t }}</option>
          </select>
        </label>

        <label class="ds-field">
          <span class="ds-field__label">Gerai</span>
          <select v-model="geraiId" class="ds-select">
            <option value="">Semua Gerai</option>
            <option v-for="g in gerai" :key="g.id" :value="g.id">
              {{ g.nama }}
            </option>
          </select>
        </label>

        <div class="ds-field">
          <span class="ds-field__label">&nbsp;</span>
          <button class="ds-btn ds-btn--secondary" :disabled="loading" @click="load">
            Terapkan Filter
          </button>
        </div>
      </div>
    </section>

    <div v-if="error" class="ds-empty ds-empty--error" role="alert">
      <AppIcon name="alert-circle" :size="24" />
      <p>{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
    </div>

    <div v-else-if="loading" class="ds-empty">
      <p>Memuat statistik penjualan...</p>
    </div>

    <template v-else>
      <section class="ds-grid ds-grid--4">
        <article class="ds-card">
          <span class="ds-field__label">Total Omzet</span>
          <strong class="ds-h2">{{ rupiah(totalOmzet) }}</strong>
          <span class="ds-body">Transaksi selesai</span>
        </article>
        <article class="ds-card">
          <span class="ds-field__label">Omzet Tunai</span>
          <strong class="ds-h2">{{ rupiah(omzetTunai) }}</strong>
          <span class="ds-body">Pembayaran tunai</span>
        </article>
        <article class="ds-card">
          <span class="ds-field__label">Omzet Tempo</span>
          <strong class="ds-h2">{{ rupiah(omzetTempo) }}</strong>
          <span class="ds-body">Pembayaran tempo</span>
        </article>
        <article class="ds-card">
          <span class="ds-field__label">Rata-rata Transaksi</span>
          <strong class="ds-h2">{{ rupiah(rataTransaksi) }}</strong>
          <span class="ds-body">{{ transaksiSelesai.length }} transaksi selesai</span>
        </article>
      </section>

      <section class="ds-card">
        <div class="ds-section-heading">
          <div>
            <h2 class="ds-h3">Omzet per Periode</h2>
            <p class="ds-body">Perbandingan omzet berdasarkan metode pembayaran.</p>
          </div>
        </div>
        <div style="height: 340px; position: relative">
          <canvas ref="canvas" aria-label="Grafik omzet tunai dan tempo"></canvas>
        </div>
      </section>

      <section class="ds-table-card">
        <div class="ds-section-heading">
          <div>
            <h2 class="ds-h3">Lima Produk Terlaris</h2>
            <p class="ds-body">Diurutkan berdasarkan jumlah unit terjual.</p>
          </div>
        </div>

        <div v-if="!produkTerlaris.length" class="ds-empty">
          <AppIcon name="package" :size="28" />
          <p>Belum ada data produk terjual pada periode ini.</p>
        </div>

        <div v-else class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Nama Produk</th>
                <th>Jumlah Terjual</th>
                <th>Total Omzet</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in produkTerlaris" :key="item.nama">
                <td>{{ index + 1 }}</td>
                <td><strong>{{ item.nama }}</strong></td>
                <td>{{ item.jumlah }}</td>
                <td>{{ rupiah(item.omzet) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>