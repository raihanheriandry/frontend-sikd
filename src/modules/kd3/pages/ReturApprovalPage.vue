<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { api } from '@/services/http'
import { useAccess } from '@/composables/useAccess'

interface Retur {
  returId: string
  idTransaksi?: string
  geraiId?: string
  tanggalRetur?: string
  alasan?: string
  totalRefund?: number
  metodeRefund?: string
  status?: string
  detail?: Array<{
    namaProduk?: string
    jumlah?: number
    kondisi?: string
    nilaiRefund?: number
  }>
}

const route = useRoute()
const router = useRouter()
const { canWrite, isScoped, isOwn } = useAccess()

const rows = ref<Retur[]>([])
const loading = ref(false)
const error = ref('')

const status = ref(String(route.query.status || ''))
const idTransaksi = ref('')
const geraiId = ref('')
const metodeRefund = ref('')
const tanggalMulai = ref('')
const tanggalAkhir = ref('')

const menunggu = computed(() =>
  rows.value.filter(r => r.status === 'MENUNGGU_PERSETUJUAN').length,
)

function badgeClass(value?: string) {
  if (value === 'DISETUJUI' || value === 'SELESAI') return 'ds-badge ds-badge--success'
  if (value === 'DITOLAK') return 'ds-badge ds-badge--danger'
  return 'ds-badge ds-badge--warning'
}

function tanggal(value?: string) {
  if (!value) return '-'
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString('id-ID', { dateStyle: 'medium' })
}

function uang(value?: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

async function load() {
  loading.value = true
  error.value = ''

  try {
    const response = await api.kd3.get('/api/retur', {
      params: {
        status: status.value || undefined,
        idTransaksi: idTransaksi.value.trim() || undefined,
        geraiId: !isScoped.value && !isOwn.value
          ? geraiId.value.trim() || undefined
          : undefined,
        metodeRefund: metodeRefund.value || undefined,
        tanggalMulai: tanggalMulai.value || undefined,
        tanggalAkhir: tanggalAkhir.value || undefined,
      },
    })

    const body = response.data?.data ?? response.data
    rows.value = Array.isArray(body) ? body : body?.data ?? []
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } }
      message?: string
    }
    error.value =
      err.response?.data?.message ||
      err.message ||
      'Daftar retur gagal dimuat.'
  } finally {
    loading.value = false
  }
}

watch(status, async value => {
  await router.replace({
    query: { ...route.query, status: value || undefined },
  })
  await load()
})

function resetFilter() {
  idTransaksi.value = ''
  geraiId.value = ''
  metodeRefund.value = ''
  tanggalMulai.value = ''
  tanggalAkhir.value = ''
  status.value = ''
  // Watch status akan memanggil load.
}

onMounted(load)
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
            <li aria-current="page">Daftar Retur</li>
          </ol>
          <h1 class="ds-h1">Daftar dan Persetujuan Retur</h1>
          <p class="ds-page-header__desc">
            Pantau pengajuan retur, status pengembalian, dan informasi refund.
          </p>
        </div>
      </div>

      <RouterLink
        v-if="canWrite"
        to="/retur/laporan"
        class="ds-btn ds-btn--secondary"
      >
        <AppIcon name="chart-column" :size="16" />
        Laporan Retur
      </RouterLink>
    </header>

    <section class="ds-card">
      <h2 class="ds-h3">Filter Retur</h2>

      <div class="ds-form-grid">
        <label class="ds-field">
          <span class="ds-field__label">Status Retur</span>
          <select v-model="status" class="ds-select">
            <option value="">Semua Status</option>
            <option value="MENUNGGU_PERSETUJUAN">Menunggu Persetujuan</option>
            <option value="DISETUJUI">Disetujui</option>
            <option value="DITOLAK">Ditolak</option>
            <option value="SELESAI">Selesai</option>
          </select>
        </label>

        <label class="ds-field">
          <span class="ds-field__label">ID Transaksi</span>
          <input
            v-model="idTransaksi"
            class="ds-input"
            placeholder="Cari ID transaksi"
          />
        </label>

        <label v-if="!isScoped && !isOwn" class="ds-field">
          <span class="ds-field__label">ID Gerai</span>
          <input
            v-model="geraiId"
            class="ds-input"
            placeholder="Masukkan ID gerai"
          />
        </label>

        <label class="ds-field">
          <span class="ds-field__label">Metode Refund</span>
          <select v-model="metodeRefund" class="ds-select">
            <option value="">Semua Metode</option>
            <option value="TUNAI">Tunai</option>
            <option value="TRANSFER">Transfer</option>
            <option value="SALDO">Saldo</option>
          </select>
        </label>

        <label class="ds-field">
          <span class="ds-field__label">Tanggal Mulai</span>
          <input v-model="tanggalMulai" type="date" class="ds-input" />
        </label>

        <label class="ds-field">
          <span class="ds-field__label">Tanggal Akhir</span>
          <input v-model="tanggalAkhir" type="date" class="ds-input" />
        </label>
      </div>

      <div class="ds-form-actions">
        <button class="ds-btn ds-btn--secondary" @click="resetFilter">
          Reset Filter
        </button>
        <button class="ds-btn ds-btn--primary" @click="load">
          <AppIcon name="search" :size="16" />
          Terapkan Filter
        </button>
      </div>

      <div class="ds-field">
        <span class="ds-field__label">Ringkasan hasil filter</span>
        <strong class="ds-h2">{{ menunggu }} retur menunggu persetujuan</strong>
      </div>
    </section>

    <div v-if="error" class="ds-empty ds-empty--error" role="alert">
      <AppIcon name="alert-circle" :size="24" />
      <p>{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
    </div>

    <div v-else-if="loading" class="ds-empty">
      <p>Memuat daftar retur...</p>
    </div>

    <section v-else-if="!rows.length" class="ds-empty">
      <AppIcon name="package" :size="30" />
      <h2 class="ds-h3">Tidak ada data retur</h2>
      <p class="ds-body">Belum ada retur dengan filter tersebut.</p>
    </section>

    <section v-else class="ds-table-card">
      <div class="ds-section-heading">
        <div>
          <h2 class="ds-h3">Daftar Retur</h2>
          <p class="ds-body">{{ rows.length }} data ditemukan</p>
        </div>
      </div>

      <div class="ds-table-wrap">
        <table class="ds-table">
          <thead>
            <tr>
              <th>ID Retur</th>
              <th>ID Transaksi</th>
              <th>Gerai</th>
              <th>Tanggal Retur</th>
              <th>Alasan</th>
              <th>Total Refund</th>
              <th>Metode Refund</th>
              <th>Status</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.returId">
              <td><strong>{{ r.returId }}</strong></td>
              <td>{{ r.idTransaksi || '-' }}</td>
              <td>{{ r.geraiId || '-' }}</td>
              <td>{{ tanggal(r.tanggalRetur) }}</td>
              <td>{{ r.alasan || '-' }}</td>
              <td>{{ uang(r.totalRefund) }}</td>
              <td>{{ r.metodeRefund || '-' }}</td>
              <td>
                <span :class="badgeClass(r.status)">
                  {{ (r.status || '-').replaceAll('_', ' ') }}
                </span>
              </td>
              <td>
                <RouterLink
                  :to="`/retur/${encodeURIComponent(r.returId)}`"
                  class="ds-btn ds-btn--secondary ds-btn--sm"
                >
                  Lihat Detail
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>