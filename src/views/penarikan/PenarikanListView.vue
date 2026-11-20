<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { apiService, type Penarikan } from '@/services/api'

const authStore = useAuthStore()

const penarikanList = ref<Penarikan[]>([])
const loading = ref(true)
const errorMessage = ref('')

// Filters
const filterSumber = ref('ALL')
const filterStatus = ref('ALL')
const filterTanggalMulai = ref('')
const filterTanggalSelesai = ref('')
const searchQuery = ref('')

const fetchPenarikanList = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await apiService.getAllPenarikan({
      sumber: filterSumber.value,
      status: filterStatus.value,
      tanggalMulai: filterTanggalMulai.value || undefined,
      tanggalSelesai: filterTanggalSelesai.value || undefined,
      search: searchQuery.value || undefined,
      // Jika role ANGGOTA, BE otomatis menerapkan filter anggotaId miliknya
    })
    penarikanList.value = res.data.data || []
  } catch (err: any) {
    errorMessage.value = err.response?.data?.message || 'Gagal memuat data penarikan simpanan.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchPenarikanList()
})

const handleFilter = () => {
  fetchPenarikanList()
}

const handleReset = () => {
  filterSumber.value = 'ALL'
  filterStatus.value = 'ALL'
  filterTanggalMulai.value = ''
  filterTanggalSelesai.value = ''
  searchQuery.value = ''
  fetchPenarikanList()
}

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

const getSumberBadge = (sumber: string) => {
  return sumber === 'MANUAL' ? 'bg-primary text-white' : 'bg-info text-dark'
}

const getStatusBadge = (status: string) => {
  return status === 'BERHASIL' ? 'bg-success text-white' : 'bg-danger text-white'
}
</script>

<template>
  <div class="container py-4">
    <!-- Header -->
    <div
      class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4"
    >
      <div>
        <nav aria-label="breadcrumb">
          <ol class="breadcrumb mb-1">
            <li class="breadcrumb-item"><RouterLink to="/">Beranda</RouterLink></li>
            <li class="breadcrumb-item active" aria-current="page">Penarikan Simpanan</li>
          </ol>
        </nav>
        <h2 class="fw-bold mb-1">
          {{ authStore.isAnggota ? 'Riwayat Penarikan Saya' : 'Penarikan Simpanan Sukarela' }}
        </h2>
        <p class="text-muted mb-0">
          {{
            authStore.isAnggota
              ? 'Daftar transaksi penarikan saldo simpanan sukarela Anda'
              : 'Kelola dan pantau mutasi penarikan simpanan sukarela manual maupun via layanan'
          }}
        </p>
      </div>

      <!-- Action Button (Admin/Pengurus Only) -->
      <div v-if="authStore.canManageSimpanan">
        <RouterLink
          to="/penarikan/create"
          class="btn btn-danger rounded-0 px-3 py-2 fw-semibold shadow-sm"
        >
          Catat Penarikan Baru
        </RouterLink>
      </div>
    </div>

    <!-- Error Alert -->
    <div
      v-if="errorMessage"
      class="alert alert-danger rounded-0 shadow-sm d-flex align-items-center mb-4"
    >
      <div>{{ errorMessage }}</div>
      <button class="btn btn-sm btn-outline-danger ms-auto rounded-0" @click="fetchPenarikanList">
        Coba Lagi
      </button>
    </div>

    <!-- Filter Card -->
    <div class="card border-0 shadow-sm rounded-0 mb-4">
      <div class="card-body p-3">
        <div class="row g-3">
          <!-- Search -->
          <div class="col-md-3">
            <label class="form-label small fw-semibold text-muted mb-1">Cari Anggota / ID</label>
            <input
              type="text"
              v-model="searchQuery"
              @keyup.enter="handleFilter"
              class="form-control form-control-sm rounded-0"
              placeholder="Ketik kata kunci..."
            />
          </div>

          <!-- Sumber -->
          <div class="col-md-2 col-6">
            <label class="form-label small fw-semibold text-muted mb-1">Sumber</label>
            <select
              v-model="filterSumber"
              @change="handleFilter"
              class="form-select form-select-sm rounded-0"
            >
              <option value="ALL">Semua Sumber</option>
              <option value="MANUAL">MANUAL (Kasir/Pengurus)</option>
              <option value="LAYANAN">LAYANAN (Integrasi)</option>
            </select>
          </div>

          <!-- Status -->
          <div class="col-md-2 col-6">
            <label class="form-label small fw-semibold text-muted mb-1">Status</label>
            <select
              v-model="filterStatus"
              @change="handleFilter"
              class="form-select form-select-sm rounded-0"
            >
              <option value="ALL">Semua Status</option>
              <option value="BERHASIL">BERHASIL</option>
              <option value="DIBATALKAN">DIBATALKAN</option>
            </select>
          </div>

          <!-- Tanggal Mulai -->
          <div class="col-md-2 col-6">
            <label class="form-label small fw-semibold text-muted mb-1">Tgl Mulai</label>
            <input
              type="date"
              v-model="filterTanggalMulai"
              @change="handleFilter"
              class="form-control form-control-sm rounded-0"
            />
          </div>

          <!-- Tanggal Selesai -->
          <div class="col-md-2 col-6">
            <label class="form-label small fw-semibold text-muted mb-1">Tgl Selesai</label>
            <input
              type="date"
              v-model="filterTanggalSelesai"
              @change="handleFilter"
              class="form-control form-control-sm rounded-0"
            />
          </div>

          <!-- Filter Action Buttons -->
          <div class="col-md-1 d-flex align-items-end gap-1">
            <button
              class="btn btn-sm btn-outline-secondary rounded-0 w-100 d-flex align-items-center justify-content-center"
              title="Reset Filter"
              @click="handleReset"
            >
              <i class="bi bi-arrow-counterclockwise me-1"></i> Reset
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Table Card -->
    <div class="card border-0 shadow-sm rounded-0">
      <div
        class="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center"
      >
        <h5 class="card-title fw-bold mb-0">Daftar Transaksi Penarikan</h5>
        <span class="badge bg-secondary rounded-0">{{ penarikanList.length }} Data</span>
      </div>
      <div class="card-body p-0">
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-danger" role="status">
            <span class="visually-hidden">Memuat...</span>
          </div>
          <p class="text-muted mt-2 mb-0">Memuat data penarikan...</p>
        </div>

        <div v-else-if="penarikanList.length === 0" class="text-center py-5">
          <h5 class="mt-3 text-muted">Tidak ada transaksi penarikan</h5>
          <p class="text-muted small">
            Belum ada riwayat penarikan yang sesuai dengan kriteria pencarian.
          </p>
        </div>

        <div v-else class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th class="ps-4">ID Penarikan</th>
                <th>Waktu Transaksi</th>
                <th v-if="!authStore.isAnggota">Anggota</th>
                <th class="text-end">Nominal</th>
                <th>Sumber</th>
                <th>Status</th>
                <th class="pe-4">Keterangan / Alasan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in penarikanList" :key="item.id">
                <td class="ps-4 font-monospace small fw-bold">
                  {{ item.id }}
                </td>
                <td class="small text-muted">
                  {{ formatDate(item.tanggal) }}
                </td>
                <td v-if="!authStore.isAnggota">
                  <RouterLink
                    :to="`/anggota/${item.anggotaId}`"
                    class="text-decoration-none fw-semibold"
                  >
                    {{ item.namaAnggota }}
                  </RouterLink>
                  <div class="extra-small text-muted font-monospace">{{ item.nomorAnggota }}</div>
                </td>
                <td class="text-end font-monospace fw-bold fs-6 text-danger">
                  -{{ formatRupiah(item.nominal) }}
                </td>
                <td>
                  <span class="badge rounded-0" :class="getSumberBadge(item.sumber)">
                    {{ item.sumber }}
                  </span>
                  <div v-if="item.referensiId" class="extra-small text-muted font-monospace">
                    Ref: {{ item.referensiId }}
                  </div>
                </td>
                <td>
                  <span class="badge rounded-0" :class="getStatusBadge(item.status)">
                    {{ item.status }}
                  </span>
                </td>
                <td class="pe-4 small">
                  <div v-if="item.keterangan">{{ item.keterangan }}</div>
                  <div v-if="item.alasanBatal" class="text-danger small mt-1">
                    Batal: {{ item.alasanBatal }}
                  </div>
                  <div v-if="!item.keterangan && !item.alasanBatal" class="text-muted">-</div>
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
.extra-small {
  font-size: 0.75rem;
}
</style>
