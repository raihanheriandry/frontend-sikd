<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { apiService, type RiwayatSHUAnggota } from '@/services/api'

const route = useRoute()
const authStore = useAuthStore()

// Anggota ID target: ambil dari route params jika ada (misal diakses pengurus), atau dari authStore untuk ANGGOTA
const targetAnggotaId = computed(() => {
  return (route.params.anggotaId as string) || authStore.user?.anggotaId || ''
})

const shuList = ref<RiwayatSHUAnggota[]>([])
const loading = ref(true)
const errorMessage = ref('')

const fetchSHU = async () => {
  if (!targetAnggotaId.value) {
    loading.value = false
    errorMessage.value = 'Data anggota tidak ditemukan.'
    return
  }

  loading.value = true
  errorMessage.value = ''
  try {
    const res = await apiService.getRiwayatSHUAnggota(targetAnggotaId.value)
    shuList.value = res.data.data || []
  } catch (err: any) {
    errorMessage.value = err.response?.data?.message || 'Gagal memuat riwayat SHU.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchSHU()
})

const formatRupiah = (val?: number | null) => {
  if (val === undefined || val === null) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val)
}

const totalSHUAllTime = computed(() => {
  return shuList.value.reduce((acc, curr) => acc + (curr.totalSHU || 0), 0)
})

const totalModalAllTime = computed(() => {
  return shuList.value.reduce((acc, curr) => acc + (curr.shuJasaModal || 0), 0)
})

const totalUsahaAllTime = computed(() => {
  return shuList.value.reduce((acc, curr) => acc + (curr.shuJasaUsaha || 0), 0)
})

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'DIBAGIKAN':
      return 'bg-success text-white'
    case 'DITETAPKAN':
      return 'bg-warning text-dark'
    default:
      return 'bg-secondary text-white'
  }
}
</script>

<template>
  <div class="container py-4">
    <!-- Header -->
    <div class="mb-4">
      <nav aria-label="breadcrumb">
        <ol class="breadcrumb mb-1">
          <li class="breadcrumb-item"><RouterLink to="/">Beranda</RouterLink></li>
          <li class="breadcrumb-item active" aria-current="page">Riwayat SHU</li>
        </ol>
      </nav>
      <div class="d-flex justify-content-between align-items-center">
        <div>
          <h2 class="fw-bold mb-1">Riwayat Sisa Hasil Usaha (SHU)</h2>
          <p class="text-muted mb-0">
            Catatan perolehan SHU atas kontribusi simpanan dan transaksi anggota
          </p>
        </div>
      </div>
    </div>

    <!-- Error Alert -->
    <div
      v-if="errorMessage"
      class="alert alert-danger rounded-0 shadow-sm d-flex align-items-center mb-4"
    >
      <div>{{ errorMessage }}</div>
      <button class="btn btn-sm btn-outline-danger ms-auto rounded-0" @click="fetchSHU">
        Coba Lagi
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-danger" role="status">
        <span class="visually-hidden">Memuat...</span>
      </div>
      <p class="text-muted mt-2 mb-0">Memuat riwayat SHU...</p>
    </div>

    <template v-else>
      <!-- Summary Cards -->
      <div class="row g-3 mb-4">
        <div class="col-md-4">
          <div
            class="card border-0 shadow-sm rounded-0 p-3 h-100 bg-white border-start border-4 border-danger"
          >
            <span class="text-muted small text-uppercase fw-semibold">Total SHU Diterima</span>
            <div class="fs-4 fw-bold font-monospace text-danger mt-1">
              {{ formatRupiah(totalSHUAllTime) }}
            </div>
            <div class="small text-muted mt-1">{{ shuList.length }} periode tutup buku</div>
          </div>
        </div>

        <div class="col-md-4">
          <div
            class="card border-0 shadow-sm rounded-0 p-3 h-100 bg-white border-start border-4 border-primary"
          >
            <span class="text-muted small text-uppercase fw-semibold">Akumulasi Jasa Modal</span>
            <div class="fs-4 fw-bold font-monospace text-primary mt-1">
              {{ formatRupiah(totalModalAllTime) }}
            </div>
            <div class="small text-muted mt-1">Dari partisipasi simpanan</div>
          </div>
        </div>

        <div class="col-md-4">
          <div
            class="card border-0 shadow-sm rounded-0 p-3 h-100 bg-white border-start border-4 border-success"
          >
            <span class="text-muted small text-uppercase fw-semibold">Akumulasi Jasa Usaha</span>
            <div class="fs-4 fw-bold font-monospace text-success mt-1">
              {{ formatRupiah(totalUsahaAllTime) }}
            </div>
            <div class="small text-muted mt-1">Dari pinjaman & belanja di gerai</div>
          </div>
        </div>
      </div>

      <!-- Main Table Card -->
      <div class="card border-0 shadow-sm rounded-0">
        <div class="card-header bg-white border-bottom py-3">
          <h5 class="card-title fw-bold mb-0">Daftar SHU per Tahun Buku</h5>
        </div>
        <div class="card-body p-0">
          <div v-if="shuList.length === 0" class="text-center py-5">
            <h5 class="mt-3 text-muted">Belum ada riwayat SHU</h5>
            <p class="text-muted small">
              Anda belum menerima pembagian SHU dari periode tutup buku yang telah dibagikan.
            </p>
          </div>

          <div v-else class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th class="ps-4">Tahun Buku</th>
                  <th class="text-end">Basis Simpanan</th>
                  <th class="text-end">Basis Transaksi</th>
                  <th class="text-end text-primary">SHU Jasa Modal</th>
                  <th class="text-end text-success">SHU Jasa Usaha</th>
                  <th class="text-end fw-bold">Total SHU</th>
                  <th>Status Pembagian</th>
                  <th class="pe-4 text-center">Mutasi Simpanan</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in shuList" :key="item.id">
                  <td class="ps-4 fw-bold text-danger fs-6">
                    {{ item.tahun }}
                  </td>
                  <td class="text-end font-monospace small text-muted">
                    {{ formatRupiah(item.totalSimpanan) }}
                  </td>
                  <td class="text-end font-monospace small text-muted">
                    {{ formatRupiah(item.totalTransaksi) }}
                  </td>
                  <td class="text-end font-monospace text-primary fw-semibold">
                    {{ formatRupiah(item.shuJasaModal) }}
                  </td>
                  <td class="text-end font-monospace text-success fw-semibold">
                    {{ formatRupiah(item.shuJasaUsaha) }}
                  </td>
                  <td class="text-end font-monospace fw-bold fs-6 text-dark">
                    {{ formatRupiah(item.totalSHU) }}
                  </td>
                  <td>
                    <span class="badge rounded-0" :class="getStatusBadge(item.statusPeriode)">
                      {{ item.statusPeriode }}
                    </span>
                  </td>
                  <td class="pe-4 text-center">
                    <RouterLink
                      v-if="item.simpananId"
                      :to="`/simpanan/${item.simpananId}`"
                      class="btn btn-sm btn-outline-success rounded-0 py-0 px-2"
                    >
                      Simpanan Sukarela
                    </RouterLink>
                    <span v-else class="text-muted small">-</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
