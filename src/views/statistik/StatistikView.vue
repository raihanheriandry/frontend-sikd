<script setup lang="ts">
import { nextTick, onUnmounted, ref, watch } from 'vue'
import Chart from 'chart.js/auto'
import { apiService, type StatistikData } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { getStatusMeta } from '@/design-system/status'
import { angkaId, rupiah, rupiahRingkas } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'

const tahun = ref<number>(new Date().getFullYear())
const periodeType = ref<'ALL' | 'MONTHLY' | 'QUARTERLY'>('ALL')
const filterValue = ref<string>('ALL')

const statusCanvasRef = ref<HTMLCanvasElement | null>(null)
const trendCanvasRef = ref<HTMLCanvasElement | null>(null)

let statusChartInstance: Chart | null = null
let trendChartInstance: Chart | null = null

const {
  data: statistik,
  state,
  run,
  retry,
} = useAsync<StatistikData>(
  async () => {
    const res = await apiService.getStatistik(tahun.value, periodeType.value, filterValue.value)
    return res.data.data
  },
  { immediate: true, isEmpty: (d) => !d },
)

const readToken = (varName: string, fallback: string): string => {
  if (typeof window === 'undefined') return fallback
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  return val || fallback
}

const destroyCharts = () => {
  if (statusChartInstance) {
    statusChartInstance.destroy()
    statusChartInstance = null
  }
  if (trendChartInstance) {
    trendChartInstance.destroy()
    trendChartInstance = null
  }
}

const renderCharts = () => {
  if (!statistik.value) return
  destroyCharts()

  const toneColor: Record<string, string> = {
    success: readToken('--mb-tone-success-solid', 'rgb(6 122 46)'),
    info: readToken('--mb-tone-info-solid', 'rgb(18 111 215)'),
    warning: readToken('--mb-tone-warning-solid', 'rgb(242 235 90)'),
    danger: readToken('--mb-tone-danger-solid', 'rgb(220 38 38)'),
    frozen: readToken('--mb-tone-frozen-solid', 'rgb(185 206 252)'),
    neutral: readToken('--mb-tone-neutral-solid', 'rgb(71 85 105)'),
  }

  // Warna unik per status anggota agar status dengan tone sama tetap terlihat berbeda di grafik
  const statusColor: Record<string, string> = {
    MENUNGGU_VERIFIKASI: toneColor.warning!,
    MENUNGGU_SETORAN_POKOK: readToken('--mb-chart-3', 'rgb(217 162 27)'),
    AKTIF: toneColor.success!,
    DIBEKUKAN: toneColor.frozen!,
    NONAKTIF: toneColor.neutral!,
    DITOLAK: toneColor.danger!,
    KELUAR: readToken('--mb-netral-400', 'rgb(156 163 175)'),
  }

  const gridColor = readToken('--mb-netral-200', 'rgb(229 231 235)')
  const textColor = readToken('--mb-text-secondary', 'rgb(107 114 128)')

  // 1. Komposisi Status Anggota
  if (statusCanvasRef.value) {
    const labels: string[] = []
    const values: number[] = []
    const colors: string[] = []

    for (const [key, val] of Object.entries(statistik.value.anggotaByStatus ?? {})) {
      const normalizedKey = key.trim().toUpperCase()
      const meta = getStatusMeta(normalizedKey)
      labels.push(meta.label)
      values.push(val)
      colors.push(statusColor[normalizedKey] ?? toneColor[meta.tone] ?? toneColor.neutral!)
    }

    statusChartInstance = new Chart(statusCanvasRef.value, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderWidth: 2,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: textColor, usePointStyle: true },
          },
        },
      },
    })
  }

  // 2. Tren Simpanan Bulanan
  if (trendCanvasRef.value) {
    const tren = statistik.value.trenSimpanan ?? []
    trendChartInstance = new Chart(trendCanvasRef.value, {
      type: 'bar',
      data: {
        labels: tren.map((t) => t.label),
        datasets: [
          {
            label: 'Simpanan Pokok',
            data: tren.map((t) => t.totalPokok),
            backgroundColor: readToken('--mb-chart-1', 'rgb(31 79 192)'),
          },
          {
            label: 'Simpanan Wajib',
            data: tren.map((t) => t.totalWajib),
            backgroundColor: readToken('--mb-chart-2', 'rgb(14 147 132)'),
          },
          {
            label: 'Simpanan Sukarela',
            data: tren.map((t) => t.totalSukarela),
            backgroundColor: readToken('--mb-chart-3', 'rgb(217 162 27)'),
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            ticks: { color: textColor },
          },
          y: {
            stacked: true,
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              callback: (value) => rupiahRingkas(Number(value)),
            },
          },
        },
        plugins: {
          legend: {
            position: 'top',
            labels: { color: textColor, usePointStyle: true },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${rupiah(ctx.parsed.y)}`,
            },
          },
        },
      },
    })
  }
}

watch(
  statistik,
  async (val) => {
    if (val) {
      await nextTick()
      renderCharts()
    }
  },
  { flush: 'post' },
)

const handlePeriodeTypeChange = () => {
  if (periodeType.value === 'ALL') {
    filterValue.value = 'ALL'
  } else if (periodeType.value === 'MONTHLY') {
    filterValue.value = String(new Date().getMonth() + 1)
  } else {
    filterValue.value = `Q${Math.floor(new Date().getMonth() / 3) + 1}`
  }
  run()
}

onUnmounted(() => {
  destroyCharts()
})
</script>

<template>
  <div class="statistik-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-umum" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li aria-current="page">Statistik</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Statistik Keanggotaan &amp; Simpanan</h1>
          </div>
          <p class="ds-page-header__desc">
            Ringkasan pertumbuhan anggota, komposisi status, dan tren setoran simpanan koperasi.
          </p>
        </div>
      </div>
    </header>

    <div class="statistik-stack">
      <!-- Filter Bar -->
      <section class="ds-table-card">
        <div class="ds-toolbar">
          <div class="ds-toolbar__filters">
            <select v-model.number="tahun" class="ds-select" aria-label="Pilih tahun" @change="run">
              <option :value="2024">Tahun 2024</option>
              <option :value="2025">Tahun 2025</option>
              <option :value="2026">Tahun 2026</option>
              <option :value="2027">Tahun 2027</option>
            </select>

            <select
              v-model="periodeType"
              class="ds-select"
              aria-label="Pilih tipe periode"
              @change="handlePeriodeTypeChange"
            >
              <option value="ALL">Satu Tahun Penuh</option>
              <option value="MONTHLY">Bulanan</option>
              <option value="QUARTERLY">Kuartalan</option>
            </select>

            <select
              v-if="periodeType === 'MONTHLY'"
              v-model="filterValue"
              class="ds-select"
              aria-label="Pilih bulan"
              @change="run"
            >
              <option value="1">Januari</option>
              <option value="2">Februari</option>
              <option value="3">Maret</option>
              <option value="4">April</option>
              <option value="5">Mei</option>
              <option value="6">Juni</option>
              <option value="7">Juli</option>
              <option value="8">Agustus</option>
              <option value="9">September</option>
              <option value="10">Oktober</option>
              <option value="11">November</option>
              <option value="12">Desember</option>
            </select>

            <select
              v-else-if="periodeType === 'QUARTERLY'"
              v-model="filterValue"
              class="ds-select"
              aria-label="Pilih kuartal"
              @change="run"
            >
              <option value="Q1">Kuartal 1 (Jan – Mar)</option>
              <option value="Q2">Kuartal 2 (Apr – Jun)</option>
              <option value="Q3">Kuartal 3 (Jul – Sep)</option>
              <option value="Q4">Kuartal 4 (Okt – Des)</option>
            </select>

            <button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="run">
              Terapkan
            </button>
          </div>
        </div>
      </section>

      <!-- Loading -->
      <div v-if="state === 'loading'" class="statistik-stack">
        <div class="stat-grid-4">
          <div v-for="n in 4" :key="n" class="ds-stat">
            <span class="ds-skeleton" style="width: 55%; height: 14px" />
            <span class="ds-skeleton" style="width: 75%; height: 28px" />
          </div>
        </div>
        <div class="charts-grid">
          <div class="ds-card"><div class="ds-card__body"><span class="ds-skeleton" style="height: 280px" /></div></div>
          <div class="ds-card"><div class="ds-card__body"><span class="ds-skeleton" style="height: 280px" /></div></div>
        </div>
      </div>

      <!-- Error -->
      <section v-else-if="state === 'error'" class="ds-card">
        <div class="ds-empty ds-empty--error">
          <div class="ds-empty__icon" aria-hidden="true">
            <AppIcon name="cloud-slash" :size="34" />
          </div>
          <h2 class="ds-h3">Gagal memuat data statistik</h2>
          <p class="ds-body">Data statistik belum dapat diambil saat ini. Silakan coba lagi.</p>
          <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
        </div>
      </section>

      <!-- Success -->
      <template v-else-if="statistik">
        <div class="stat-grid-4">
          <div class="ds-stat">
            <span class="ds-stat__label">Anggota Baru</span>
            <div class="ds-stat__value ds-num">{{ angkaId(statistik.anggotaBaruCount) }}</div>
            <div class="ds-stat__foot">Terdaftar pada periode terpilih</div>
          </div>

          <div class="ds-stat">
            <span class="ds-stat__label">Simpanan Pokok</span>
            <div class="ds-stat__value ds-num">
              {{ rupiah(statistik.totalSimpananByJenis.POKOK ?? 0) }}
            </div>
            <div class="ds-stat__foot">Setoran periode terpilih</div>
          </div>

          <div class="ds-stat">
            <span class="ds-stat__label">Simpanan Wajib</span>
            <div class="ds-stat__value ds-num">
              {{ rupiah(statistik.totalSimpananByJenis.WAJIB ?? 0) }}
            </div>
            <div class="ds-stat__foot">Setoran periode terpilih</div>
          </div>

          <div class="ds-stat ds-mod ds-mod--kd1">
            <span class="ds-stat__label">Total Seluruh Setoran</span>
            <div class="ds-stat__value ds-num">
              {{ rupiah(statistik.totalSimpananByJenis.TOTAL ?? 0) }}
            </div>
            <div class="ds-stat__foot">Pokok + Wajib + Sukarela</div>
          </div>
        </div>

        <div class="charts-grid">
          <section class="ds-card">
            <div class="ds-card__head">
              <h2 class="ds-h3">Komposisi Status Anggota</h2>
            </div>
            <div class="ds-card__body">
              <div class="ds-chart chart-box">
                <canvas ref="statusCanvasRef" />
              </div>
            </div>
          </section>

          <section class="ds-card">
            <div class="ds-card__head">
              <div>
                <h2 class="ds-h3">Tren Simpanan Tahun {{ statistik.tahun }}</h2>
                <p class="ds-caption">Akumulasi setoran pokok, wajib, dan sukarela per periode.</p>
              </div>
            </div>
            <div class="ds-card__body">
              <div class="ds-chart chart-box">
                <canvas ref="trendCanvasRef" />
              </div>
            </div>
          </section>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.statistik-stack {
  display: grid;
  gap: var(--mb-space-6);
}

.stat-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mb-space-4);
}

@media (max-width: 1023px) {
  .stat-grid-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .stat-grid-4 {
    grid-template-columns: 1fr;
  }
}

.charts-grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: var(--mb-space-6);
}

@media (max-width: 1023px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}

.chart-box {
  height: 320px;
}
</style>
