<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { apiService, type PeriodeTutupBuku } from '@/services/api'

const periodeList = ref<PeriodeTutupBuku[]>([])
const loading = ref(true)
const errorMessage = ref('')

const fetchPeriodeList = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await apiService.getAllPeriodeTutupBuku()
    periodeList.value = res.data.data || []
  } catch (err: any) {
    errorMessage.value = err.response?.data?.message || 'Gagal memuat daftar periode tutup buku.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchPeriodeList()
})

const formatRupiah = (val?: number | null) => {
  if (val === undefined || val === null) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val)
}

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'DRAF':
      return 'bg-secondary text-white'
    case 'DIHITUNG':
      return 'bg-info text-dark'
    case 'DITETAPKAN':
      return 'bg-warning text-dark'
    case 'DIBAGIKAN':
      return 'bg-success text-white'
    default:
      return 'bg-secondary text-white'
  }
}
</script>

<template>
  <div class="container py-4">
    <!-- Header Section -->
    <div
      class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4"
    >
      <div>
        <nav aria-label="breadcrumb">
          <ol class="breadcrumb mb-1">
            <li class="breadcrumb-item"><RouterLink to="/">Beranda</RouterLink></li>
            <li class="breadcrumb-item active" aria-current="page">Tutup Buku & SHU</li>
          </ol>
        </nav>
        <h2 class="fw-bold mb-1">Tutup Buku & Pembagian SHU</h2>
        <p class="text-muted mb-0">
          Kelola periode tutup buku tahunan dan alokasi SHU anggota koperasi
        </p>
      </div>
      <div>
        <RouterLink
          to="/tutup-buku/create"
          class="btn btn-danger rounded-0 px-3 py-2 fw-semibold shadow-sm"
        >
          Buka Periode Baru
        </RouterLink>
      </div>
    </div>

    <!-- Error Alert -->
    <div
      v-if="errorMessage"
      class="alert alert-danger rounded-0 shadow-sm d-flex align-items-center mb-4"
    >
      <div>{{ errorMessage }}</div>
      <button class="btn btn-sm btn-outline-danger ms-auto rounded-0" @click="fetchPeriodeList">
        Coba Lagi
      </button>
    </div>

    <!-- Info Workflow Banner -->
    <div class="card border-0 shadow-sm rounded-0 mb-4 bg-light">
      <div class="card-body p-3">
        <div class="d-flex align-items-center gap-2 mb-2">
          <span class="fw-bold small text-uppercase tracking-wider"
            >Alur Siklus Tutup Buku SIKopDes</span
          >
        </div>
        <div class="row g-2 text-center small">
          <div class="col-6 col-md-3">
            <div class="p-2 border bg-white rounded-0">
              <span class="badge bg-secondary rounded-0 me-1">1</span>
              <strong>DRAF</strong>: Periode dibuka, parameter SHU diatur
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="p-2 border bg-white rounded-0">
              <span class="badge bg-info text-dark rounded-0 me-1">2</span>
              <strong>DIHITUNG</strong>: Kalkulasi modal & transaksi via API eksternal
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="p-2 border bg-white rounded-0">
              <span class="badge bg-warning text-dark rounded-0 me-1">3</span>
              <strong>DITETAPKAN</strong>: Hasil disetujui pengurus/RAT
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="p-2 border bg-white rounded-0">
              <span class="badge bg-success rounded-0 me-1">4</span>
              <strong>DIBAGIKAN</strong>: Otomatis masuk simpanan sukarela
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Table Card -->
    <div class="card border-0 shadow-sm rounded-0">
      <div
        class="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center"
      >
        <h5 class="card-title fw-bold mb-0">Daftar Periode Tutup Buku</h5>
        <span class="badge bg-secondary rounded-0">{{ periodeList.length }} Periode</span>
      </div>
      <div class="card-body p-0">
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-danger" role="status">
            <span class="visually-hidden">Memuat...</span>
          </div>
          <p class="text-muted mt-2 mb-0">Memuat data periode tutup buku...</p>
        </div>

        <div v-else-if="periodeList.length === 0" class="text-center py-5">
          <h5 class="mt-3 text-muted">Belum ada periode tutup buku</h5>
          <p class="text-muted small">
            Silakan klik tombol "Buka Periode Baru" untuk memulai siklus tutup buku tahunan.
          </p>
        </div>

        <div v-else class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th class="ps-4">Tahun Buku</th>
                <th>Total SHU</th>
                <th>Proporsi Alokasi</th>
                <th>Status</th>
                <th>Jml Anggota</th>
                <th>Sisa Pembulatan</th>
                <th>Waktu Penetapan</th>
                <th class="pe-4 text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="periode in periodeList" :key="periode.id">
                <td class="ps-4 fw-bold text-danger fs-6">
                  {{ periode.tahun }}
                </td>
                <td class="fw-bold font-monospace">
                  {{ formatRupiah(periode.totalSHU) }}
                </td>
                <td class="small">
                  <div><span class="text-muted">Modal:</span> {{ periode.persenJasaModal }}%</div>
                  <div><span class="text-muted">Usaha:</span> {{ periode.persenJasaUsaha }}%</div>
                </td>
                <td>
                  <span class="badge rounded-0" :class="getStatusBadge(periode.status)">
                    {{ periode.status }}
                  </span>
                </td>
                <td>
                  {{ periode.jumlahAnggotaPenerima ?? '-' }}
                </td>
                <td class="font-monospace small text-muted">
                  {{
                    periode.sisaPembulatan !== null && periode.sisaPembulatan !== undefined
                      ? formatRupiah(periode.sisaPembulatan)
                      : '-'
                  }}
                </td>
                <td class="small text-muted">
                  {{ formatDate(periode.tanggalDitetapkan) }}
                </td>
                <td class="pe-4 text-end">
                  <RouterLink
                    :to="`/tutup-buku/${periode.id}`"
                    class="btn btn-sm btn-outline-danger rounded-0 fw-semibold"
                  >
                    Detail & Kelola
                  </RouterLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tracking-wider {
  letter-spacing: 0.05em;
}
</style>
