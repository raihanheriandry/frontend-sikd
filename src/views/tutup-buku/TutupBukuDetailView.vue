<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { apiService, type DetailPeriodeResponse } from '@/services/api'

const route = useRoute()
const router = useRouter()

const periodeId = route.params.id as string

const periode = ref<DetailPeriodeResponse | null>(null)
const loading = ref(true)
const actionLoading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

// Search & Filter
const searchQuery = ref('')
const sortBy = ref('totalSHU')
const sortDir = ref('desc')

// Modals
const showDeleteModal = ref(false)
const showTetapkanModal = ref(false)
const showBagikanModal = ref(false)

const fetchDetail = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await apiService.getPeriodeTutupBukuById(periodeId, {
      search: searchQuery.value || undefined,
      sortBy: sortBy.value,
      sortDir: sortDir.value,
    })
    periode.value = res.data.data
  } catch (err: any) {
    errorMessage.value = err.response?.data?.message || 'Gagal memuat detail periode tutup buku.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchDetail()
})

const handleSearch = () => {
  fetchDetail()
}

// Action: Hitung SHU
const handleHitungSHU = async () => {
  actionLoading.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    const res = await apiService.hitungSHU(periodeId)
    periode.value = res.data.data
    successMessage.value =
      'Perhitungan SHU berhasil dilakukan untuk seluruh anggota yang memenuhi syarat!'
  } catch (err: any) {
    if (err.response?.status === 503) {
      errorMessage.value =
        'Gagal menghubungi service eksternal (Pinjaman KD2 / Transaksi Belanja KD5). Silakan pastikan service eksternal berjalan lalu coba lagi.'
    } else {
      errorMessage.value = err.response?.data?.message || 'Gagal melakukan perhitungan SHU.'
    }
  } finally {
    actionLoading.value = false
  }
}

// Action: Tetapkan SHU
const handleTetapkanSHU = async () => {
  actionLoading.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    await apiService.tetapkanSHU(periodeId)
    showTetapkanModal.value = false
    successMessage.value = 'Hasil perhitungan SHU berhasil ditetapkan secara resmi!'
    await fetchDetail()
  } catch (err: any) {
    errorMessage.value = err.response?.data?.message || 'Gagal menetapkan SHU.'
  } finally {
    actionLoading.value = false
  }
}

// Action: Bagikan SHU
const handleBagikanSHU = async () => {
  actionLoading.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    await apiService.bagikanSHU(periodeId)
    showBagikanModal.value = false
    successMessage.value =
      'SHU berhasil dibagikan! Saldo simpanan sukarela anggota otomatis bertambah.'
    await fetchDetail()
  } catch (err: any) {
    errorMessage.value = err.response?.data?.message || 'Gagal membagikan SHU ke anggota.'
  } finally {
    actionLoading.value = false
  }
}

// Action: Hapus Periode
const handleDeletePeriode = async () => {
  actionLoading.value = true
  errorMessage.value = ''
  try {
    await apiService.deletePeriodeTutupBuku(periodeId)
    showDeleteModal.value = false
    router.push('/tutup-buku')
  } catch (err: any) {
    errorMessage.value = err.response?.data?.message || 'Gagal menghapus periode tutup buku.'
    showDeleteModal.value = false
  } finally {
    actionLoading.value = false
  }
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

const getStatusBadge = (status?: string) => {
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

const alokasiList = computed(() => {
  return periode.value?.alokasi || []
})
</script>

<template>
  <div class="container py-4">
    <!-- Breadcrumb & Header -->
    <div
      class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4"
    >
      <div>
        <nav aria-label="breadcrumb">
          <ol class="breadcrumb mb-1">
            <li class="breadcrumb-item"><RouterLink to="/">Beranda</RouterLink></li>
            <li class="breadcrumb-item">
              <RouterLink to="/tutup-buku">Tutup Buku & SHU</RouterLink>
            </li>
            <li class="breadcrumb-item active" aria-current="page">
              Periode {{ periode?.tahun || '...' }}
            </li>
          </ol>
        </nav>
        <div class="d-flex align-items-center gap-2">
          <h2 class="fw-bold mb-0">Tutup Buku Tahun {{ periode?.tahun || '' }}</h2>
          <span
            v-if="periode"
            class="badge rounded-0 fs-6 px-3 py-1"
            :class="getStatusBadge(periode.status)"
          >
            {{ periode.status }}
          </span>
        </div>
      </div>

      <!-- Action Buttons Top Bar -->
      <div v-if="periode" class="d-flex flex-wrap gap-2">
        <!-- 1. State DRAF -->
        <template v-if="periode.status === 'DRAF'">
          <button
            class="btn btn-primary rounded-0 px-3 fw-semibold"
            :disabled="actionLoading"
            @click="handleHitungSHU"
          >
            <span
              v-if="actionLoading"
              class="spinner-border spinner-border-sm me-1"
              role="status"
            ></span>
            <i v-else class="bi bi-calculator me-1"></i> Hitung SHU
          </button>
          <button
            class="btn btn-outline-danger rounded-0 px-3"
            :disabled="actionLoading"
            @click="showDeleteModal = true"
          >
            Hapus Periode
          </button>
        </template>

        <!-- 2. State DIHITUNG -->
        <template v-if="periode.status === 'DIHITUNG'">
          <button
            class="btn btn-outline-primary rounded-0 px-3 fw-semibold"
            :disabled="actionLoading"
            @click="handleHitungSHU"
          >
            <span
              v-if="actionLoading"
              class="spinner-border spinner-border-sm me-1"
              role="status"
            ></span>
            <i v-else class="bi bi-arrow-clockwise me-1"></i> Hitung Ulang
          </button>
          <button
            class="btn btn-warning rounded-0 px-3 fw-semibold text-dark"
            :disabled="actionLoading"
            @click="showTetapkanModal = true"
          >
            Tetapkan Hasil
          </button>
          <button
            class="btn btn-outline-danger rounded-0 px-3"
            :disabled="actionLoading"
            @click="showDeleteModal = true"
          >
            Hapus Periode
          </button>
        </template>

        <!-- 3. State DITETAPKAN -->
        <template v-if="periode.status === 'DITETAPKAN'">
          <button
            class="btn btn-success rounded-0 px-4 py-2 fw-bold shadow-sm"
            :disabled="actionLoading"
            @click="showBagikanModal = true"
          >
            <span
              v-if="actionLoading"
              class="spinner-border spinner-border-sm me-1"
              role="status"
            ></span>
            <i v-else class="bi bi-send-check me-1"></i> Bagikan SHU ke Simpanan Sukarela
          </button>
        </template>

        <!-- 4. State DIBAGIKAN -->
        <template v-if="periode.status === 'DIBAGIKAN'">
          <span
            class="badge bg-success-subtle text-success border border-success px-3 py-2 fs-6 rounded-0"
          >
            Telah Selesai Dibagikan
          </span>
        </template>
      </div>
    </div>

    <!-- Alert Messages -->
    <div
      v-if="errorMessage"
      class="alert alert-danger rounded-0 shadow-sm d-flex align-items-center mb-4"
    >
      <div>{{ errorMessage }}</div>
    </div>

    <div
      v-if="successMessage"
      class="alert alert-success rounded-0 shadow-sm d-flex align-items-center mb-4"
    >
      <div>{{ successMessage }}</div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-danger" role="status">
        <span class="visually-hidden">Memuat...</span>
      </div>
      <p class="text-muted mt-2 mb-0">Memuat data periode tutup buku...</p>
    </div>

    <template v-else-if="periode">
      <!-- Summary Cards Grid -->
      <div class="row g-3 mb-4">
        <div class="col-sm-6 col-lg-3">
          <div
            class="card border-0 shadow-sm rounded-0 p-3 h-100 bg-white border-start border-4 border-danger"
          >
            <span class="text-muted small text-uppercase fw-semibold">Total Alokasi SHU</span>
            <div class="fs-4 fw-bold font-monospace text-danger mt-1">
              {{ formatRupiah(periode.totalSHU) }}
            </div>
            <div class="small text-muted mt-1">
              Jasa Modal {{ periode.persenJasaModal }}% | Jasa Usaha {{ periode.persenJasaUsaha }}%
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-lg-3">
          <div
            class="card border-0 shadow-sm rounded-0 p-3 h-100 bg-white border-start border-4 border-primary"
          >
            <span class="text-muted small text-uppercase fw-semibold">Total Jasa Modal</span>
            <div class="fs-4 fw-bold font-monospace text-primary mt-1">
              {{ formatRupiah(periode.totalJasaModalDibagikan) }}
            </div>
            <div class="small text-muted mt-1">
              Proporsi: {{ periode.persenJasaModal }}% dari total
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-lg-3">
          <div
            class="card border-0 shadow-sm rounded-0 p-3 h-100 bg-white border-start border-4 border-success"
          >
            <span class="text-muted small text-uppercase fw-semibold">Total Jasa Usaha</span>
            <div class="fs-4 fw-bold font-monospace text-success mt-1">
              {{ formatRupiah(periode.totalJasaUsahaDibagikan) }}
            </div>
            <div class="small text-muted mt-1">
              Proporsi: {{ periode.persenJasaUsaha }}% dari total
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-lg-3">
          <div
            class="card border-0 shadow-sm rounded-0 p-3 h-100 bg-white border-start border-4 border-warning"
          >
            <span class="text-muted small text-uppercase fw-semibold">Penerima & Sisa</span>
            <div class="fs-4 fw-bold mt-1 text-dark">
              {{ periode.jumlahPenerima ?? 0 }}
              <span class="fs-6 fw-normal text-muted">Anggota</span>
            </div>
            <div class="small text-muted mt-1 font-monospace">
              Sisa Bulat: {{ formatRupiah(periode.sisaPembulatan) }}
            </div>
          </div>
        </div>
      </div>

      <!-- State Banners -->
      <div v-if="periode.status === 'DRAF'" class="alert alert-info rounded-0 shadow-sm mb-4">
        Periode ini masih dalam status <strong>DRAF</strong>. Klik tombol
        <strong>Hitung SHU</strong> di atas untuk mengambil data saldo simpanan anggota dan riwayat
        transaksi eksternal untuk mengalkulasi alokasi secara otomatis.
      </div>

      <div
        v-else-if="periode.status === 'DIHITUNG'"
        class="alert alert-warning rounded-0 shadow-sm mb-4"
      >
        Perhitungan SHU telah selesai dilakukan namun <strong>belum ditetapkan</strong>. Periksa
        rincian alokasi pada tabel di bawah. Jika sudah sesuai, klik tombol
        <strong>Tetapkan Hasil</strong> untuk mengunci alokasi.
      </div>

      <div
        v-else-if="periode.status === 'DITETAPKAN'"
        class="alert alert-primary rounded-0 shadow-sm mb-4"
      >
        Hasil perhitungan telah <strong>Ditetapkan</strong> pada
        {{ formatDate(periode.tanggalDitetapkan) }}. Tekan tombol <strong>Bagikan SHU</strong> untuk
        mendistribusikan nominal SHU ke simpanan sukarela masing-masing anggota.
      </div>

      <!-- Table Section: Alokasi SHU Anggota -->
      <div class="card border-0 shadow-sm rounded-0">
        <div class="card-header bg-white border-bottom py-3">
          <div
            class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3"
          >
            <div>
              <h5 class="card-title fw-bold mb-0">Rincian Alokasi SHU Anggota</h5>
              <small class="text-muted"
                >Total {{ alokasiList.length }} anggota terdaftar dalam alokasi</small
              >
            </div>
            <div class="d-flex gap-2">
              <input
                type="text"
                v-model="searchQuery"
                @keyup.enter="handleSearch"
                placeholder="Cari nomor / nama anggota..."
                class="form-control form-control-sm rounded-0"
                style="max-width: 250px"
              />
              <button
                class="btn btn-sm btn-outline-secondary rounded-0 d-flex align-items-center"
                @click="handleSearch"
                title="Cari"
              >
                <i class="bi bi-search me-1"></i> Cari
              </button>
            </div>
          </div>
        </div>

        <div class="card-body p-0">
          <div v-if="alokasiList.length === 0" class="text-center py-5 text-muted">
            <p class="mt-2 mb-0">
              {{
                periode.status === 'DRAF'
                  ? 'Klik "Hitung SHU" untuk mengenerate daftar alokasi anggota.'
                  : 'Tidak ada data anggota ditemukan.'
              }}
            </p>
          </div>

          <div v-else class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th class="ps-4">No. Anggota</th>
                  <th>Nama Anggota</th>
                  <th>Status</th>
                  <th class="text-end">Basis Simpanan</th>
                  <th class="text-end">Basis Transaksi</th>
                  <th class="text-end text-primary">SHU Jasa Modal</th>
                  <th class="text-end text-success">SHU Jasa Usaha</th>
                  <th class="text-end fw-bold">Total SHU</th>
                  <th class="pe-4 text-center">Simpanan Sukarela</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in alokasiList" :key="item.id">
                  <td class="ps-4 font-monospace small">
                    <RouterLink
                      :to="`/anggota/${item.anggotaId}`"
                      class="text-decoration-none fw-semibold"
                    >
                      {{ item.nomorAnggota }}
                    </RouterLink>
                  </td>
                  <td class="fw-semibold">
                    {{ item.namaAnggota }}
                  </td>
                  <td>
                    <span
                      class="badge rounded-0"
                      :class="item.statusAnggota === 'AKTIF' ? 'bg-success' : 'bg-secondary'"
                    >
                      {{ item.statusAnggota }}
                    </span>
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
                  <td class="pe-4 text-center">
                    <RouterLink
                      v-if="item.simpananId"
                      :to="`/simpanan/${item.simpananId}`"
                      class="btn btn-sm btn-outline-success rounded-0 py-0 px-2"
                      title="Lihat Mutasi Simpanan Sukarela"
                    >
                      Sukarela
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

    <!-- Modal Konfirmasi Hapus -->
    <div
      v-if="showDeleteModal"
      class="modal fade show d-block"
      tabindex="-1"
      style="background: rgba(0, 0, 0, 0.5)"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-0 border-0 shadow">
          <div class="modal-header bg-danger text-white rounded-0">
            <h5 class="modal-title fw-bold">Konfirmasi Hapus Periode</h5>
            <button
              type="button"
              class="btn-close btn-close-white"
              @click="showDeleteModal = false"
            ></button>
          </div>
          <div class="modal-body p-4">
            <p>
              Apakah Anda yakin ingin menghapus periode tutup buku tahun
              <strong>{{ periode?.tahun }}</strong
              >?
            </p>
            <p class="text-danger small mb-0">
              Tindakan ini akan menghapus seluruh data draf/hasil perhitungan SHU tahun ini.
            </p>
          </div>
          <div class="modal-footer border-0">
            <button
              type="button"
              class="btn btn-outline-secondary rounded-0"
              @click="showDeleteModal = false"
            >
              Batal
            </button>
            <button
              type="button"
              class="btn btn-danger rounded-0"
              :disabled="actionLoading"
              @click="handleDeletePeriode"
            >
              <span v-if="actionLoading" class="spinner-border spinner-border-sm me-1"></span>
              Ya, Hapus Periode
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Konfirmasi Tetapkan -->
    <div
      v-if="showTetapkanModal"
      class="modal fade show d-block"
      tabindex="-1"
      style="background: rgba(0, 0, 0, 0.5)"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-0 border-0 shadow">
          <div class="modal-header bg-warning text-dark rounded-0">
            <h5 class="modal-title fw-bold">Konfirmasi Penetapan Hasil SHU</h5>
            <button type="button" class="btn-close" @click="showTetapkanModal = false"></button>
          </div>
          <div class="modal-body p-4">
            <p>
              Apakah Anda yakin ingin menetapkan hasil perhitungan SHU untuk tahun
              <strong>{{ periode?.tahun }}</strong
              >?
            </p>
            <div class="alert alert-light border rounded-0 small">
              <div><strong>Total SHU:</strong> {{ formatRupiah(periode?.totalSHU) }}</div>
              <div>
                <strong>Jumlah Anggota Penerima:</strong> {{ periode?.jumlahPenerima }} orang
              </div>
            </div>
            <p class="text-muted small mb-0">
              Setelah ditetapkan, hasil perhitungan terkunci dan siap dibagikan ke rekening simpanan
              sukarela anggota.
            </p>
          </div>
          <div class="modal-footer border-0">
            <button
              type="button"
              class="btn btn-outline-secondary rounded-0"
              @click="showTetapkanModal = false"
            >
              Batal
            </button>
            <button
              type="button"
              class="btn btn-warning rounded-0 fw-semibold"
              :disabled="actionLoading"
              @click="handleTetapkanSHU"
            >
              <span v-if="actionLoading" class="spinner-border spinner-border-sm me-1"></span>
              Ya, Tetapkan SHU
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Konfirmasi Bagikan -->
    <div
      v-if="showBagikanModal"
      class="modal fade show d-block"
      tabindex="-1"
      style="background: rgba(0, 0, 0, 0.5)"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-0 border-0 shadow">
          <div class="modal-header bg-success text-white rounded-0">
            <h5 class="modal-title fw-bold">Konfirmasi Pembagian SHU</h5>
            <button
              type="button"
              class="btn-close btn-close-white"
              @click="showBagikanModal = false"
            ></button>
          </div>
          <div class="modal-body p-4">
            <div class="text-center mb-3">
              <h5 class="mt-2 fw-bold">Distribusikan SHU ke Anggota</h5>
            </div>
            <p>
              Sistem akan membuat transaksi <strong>Simpanan Sukarela</strong> secara otomatis
              kepada <strong>{{ periode?.jumlahPenerima }}</strong> anggota penerima dengan total
              nominal <strong>{{ formatRupiah(periode?.totalSHUDibagikan) }}</strong
              >.
            </p>
            <div class="alert alert-warning rounded-0 small mb-0">
              <strong>PENTING:</strong> Tindakan ini bersifat permanen dan tidak dapat dibatalkan
              kembali!
            </div>
          </div>
          <div class="modal-footer border-0">
            <button
              type="button"
              class="btn btn-outline-secondary rounded-0"
              @click="showBagikanModal = false"
            >
              Batal
            </button>
            <button
              type="button"
              class="btn btn-success rounded-0 fw-bold"
              :disabled="actionLoading"
              @click="handleBagikanSHU"
            >
              <span v-if="actionLoading" class="spinner-border spinner-border-sm me-1"></span>
              Ya, Bagikan Sekarang
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
