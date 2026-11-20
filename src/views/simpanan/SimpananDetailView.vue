<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { apiService, type Simpanan } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { formatDate, formatDateTime, formatRupiah, getJenisSimpananBadge } from '@/utils/formatters'

const route = useRoute()
const authStore = useAuthStore()
const simpananId = route.params.id as string

const simpanan = ref<Simpanan | null>(null)
const loading = ref(true)
const actionLoading = ref(false)
const error = ref<string | null>(null)
const successMsg = ref<string | null>(null)

// Modal State for Cancellation (PBI-FE-KD1-14)
const showBatalModal = ref(false)
const batalAlasan = ref('')
const batalError = ref<string | null>(null)

const canManage = computed(() => authStore.canManageSimpanan)

// Check if this simpanan was generated from SHU allocation
const isFromSHU = computed(() => {
  if (!simpanan.value) return false
  const ket = (simpanan.value.keterangan || '').toLowerCase()
  return ket.includes('shu') || ket.includes('sisa hasil usaha')
})

const canModify = computed(() => {
  if (!simpanan.value) return false
  if (!canManage.value) return false
  if (simpanan.value.status === 'DIBATALKAN') return false
  if (simpanan.value.jenisSimpanan === 'POKOK') return false
  if (isFromSHU.value) return false
  return true
})

const fetchDetail = async () => {
  loading.value = true
  error.value = null
  try {
    const res = await apiService.getSimpananById(simpananId)
    simpanan.value = res.data.data
  } catch (err: any) {
    error.value = err.response?.data?.message || err.message || 'Gagal memuat detail simpanan'
  } finally {
    loading.value = false
  }
}

const openBatalModal = () => {
  batalAlasan.value = ''
  batalError.value = null
  showBatalModal.value = true
}

const handleBatalSubmit = async () => {
  if (!batalAlasan.value.trim()) {
    batalError.value = 'Alasan pembatalan transaksi simpanan wajib diisi'
    return
  }

  actionLoading.value = true
  batalError.value = null

  try {
    await apiService.batalSimpanan(simpananId, batalAlasan.value.trim())
    successMsg.value = 'Transaksi simpanan berhasil dibatalkan.'
    showBatalModal.value = false
    await fetchDetail()
  } catch (err: any) {
    batalError.value =
      err.response?.data?.message || err.message || 'Gagal membatalkan transaksi simpanan'
  } finally {
    actionLoading.value = false
  }
}

onMounted(() => {
  fetchDetail()
})
</script>

<template>
  <div class="simpanan-detail-view">
    <div class="row justify-content-center">
      <div class="col-12 col-md-8 col-lg-7">
        <!-- Back Link -->
        <RouterLink to="/simpanan" class="btn btn-sm btn-outline-secondary mb-3">
          &larr; Kembali ke Daftar Simpanan
        </RouterLink>

        <!-- Success Alert -->
        <div v-if="successMsg" class="alert alert-success alert-dismissible fade show" role="alert">
          {{ successMsg }}
          <button type="button" class="btn-close" @click="successMsg = null"></button>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-danger" role="status">
            <span class="visually-hidden">Memuat data...</span>
          </div>
          <p class="mt-2 text-muted small">Memuat detail transaksi simpanan...</p>
        </div>

        <!-- Error -->
        <div v-else-if="error" class="alert alert-danger" role="alert">
          {{ error }}
        </div>

        <!-- Detail Card -->
        <div v-else-if="simpanan" class="card border-0 shadow-sm">
          <div
            class="card-header bg-white py-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2"
          >
            <div>
              <div class="d-flex align-items-center gap-2">
                <h4 class="fw-bold mb-0 text-dark">Detail Transaksi Simpanan</h4>
                <span
                  class="badge"
                  :class="
                    simpanan.status === 'DIBATALKAN'
                      ? 'bg-danger text-white'
                      : 'bg-success text-white'
                  "
                >
                  {{ simpanan.status || 'AKTIF' }}
                </span>
              </div>
              <span class="text-muted small font-monospace">ID Transaksi: {{ simpanan.id }}</span>
            </div>

            <!-- Action Buttons for Admin/Pengurus (PBI-FE-KD1-14) -->
            <div v-if="canModify" class="d-flex flex-wrap gap-2">
              <RouterLink
                :to="`/simpanan/${simpanan.id}/update`"
                class="btn btn-outline-primary btn-sm fw-semibold"
              >
                Ubah
              </RouterLink>
              <button class="btn btn-danger btn-sm fw-semibold" @click="openBatalModal">
                Batalkan
              </button>
            </div>
          </div>

          <div class="card-body p-4">
            <!-- Amount Banner -->
            <div
              class="text-center py-4 rounded-3 mb-4"
              :class="simpanan.status === 'DIBATALKAN' ? 'bg-danger-subtle' : 'bg-light'"
            >
              <span class="text-muted small text-uppercase fw-semibold d-block">
                {{ simpanan.status === 'DIBATALKAN' ? 'Nominal Dibatalkan' : 'Nominal Setoran' }}
              </span>
              <h1
                class="display-6 fw-bold mb-0"
                :class="
                  simpanan.status === 'DIBATALKAN'
                    ? 'text-danger text-decoration-line-through'
                    : 'text-success'
                "
              >
                {{ formatRupiah(simpanan.nominal) }}
              </h1>
            </div>

            <!-- Cancellation Audit Info (PBI-FE-KD1-14) -->
            <div
              v-if="simpanan.status === 'DIBATALKAN'"
              class="alert alert-danger border-0 border-start border-danger border-4 mb-4"
            >
              <h6 class="fw-bold mb-2">Informasi Pembatalan Transaksi</h6>
              <div class="small">
                <div class="mb-1">
                  <strong>Alasan Pembatalan:</strong>
                  <span> {{ simpanan.alasanPembatalan || simpanan.keterangan || '-' }}</span>
                </div>
                <div class="mb-1">
                  <strong>Dibatalkan Oleh:</strong>
                  <span> {{ simpanan.dibatalkanOleh || 'Pengurus' }}</span>
                </div>
                <div v-if="simpanan.dibatalkanPada">
                  <strong>Waktu Pembatalan:</strong>
                  <span> {{ formatDateTime(simpanan.dibatalkanPada) }}</span>
                </div>
              </div>
            </div>

            <!-- Details List -->
            <div class="row g-3">
              <div class="col-sm-6">
                <span class="text-muted small d-block">Nomor Anggota</span>
                <RouterLink
                  :to="`/anggota/${simpanan.anggotaId}`"
                  class="fw-bold font-monospace fs-5 text-primary text-decoration-none"
                >
                  {{ simpanan.nomorAnggota || simpanan.anggotaId }}
                </RouterLink>
              </div>

              <div class="col-sm-6">
                <span class="text-muted small d-block">Nama Lengkap Anggota</span>
                <span class="fw-bold fs-5 text-dark">{{ simpanan.namaAnggota || '-' }}</span>
              </div>

              <div class="col-sm-6">
                <span class="text-muted small d-block">Jenis Simpanan</span>
                <span class="badge" :class="getJenisSimpananBadge(simpanan.jenisSimpanan).bgClass">
                  {{ getJenisSimpananBadge(simpanan.jenisSimpanan).label }}
                </span>
              </div>

              <div class="col-sm-6" v-if="simpanan.jenisSimpanan === 'WAJIB'">
                <span class="text-muted small d-block">Periode Simpanan Wajib</span>
                <span class="fw-bold font-monospace text-primary fs-6">{{ simpanan.periode }}</span>
              </div>

              <div class="col-sm-6">
                <span class="text-muted small d-block">Tanggal Setor</span>
                <span class="fw-semibold">{{ formatDate(simpanan.tanggalSetor) }}</span>
              </div>

              <div class="col-sm-6">
                <span class="text-muted small d-block">Waktu Pencatatan Sistem</span>
                <span class="text-muted small">{{ formatDateTime(simpanan.createdAt) }}</span>
              </div>

              <div class="col-12" v-if="simpanan.keterangan">
                <span class="text-muted small d-block">Catatan / Keterangan</span>
                <span class="small text-secondary">{{ simpanan.keterangan }}</span>
              </div>
            </div>

            <hr class="my-4" />

            <!-- Info Note -->
            <div
              v-if="isFromSHU"
              class="alert alert-info small mb-0 d-flex align-items-center gap-2"
            >
              <div>
                <strong>Simpanan Hasil Alokasi SHU:</strong> Simpanan sukarela ini dibuat otomatis
                melalui proses pembagian Sisa Hasil Usaha tahunan koperasi sehingga tidak dapat
                diubah atau dibatalkan langsung.
              </div>
            </div>

            <div
              v-else-if="simpanan.jenisSimpanan === 'POKOK'"
              class="alert alert-secondary small mb-0 d-flex align-items-center gap-2"
            >
              <div>
                <strong>Simpanan Pokok Bersifat Final:</strong> Simpanan pokok mengaktivasi
                keanggotaan sah dan tidak dapat diubah atau dibatalkan.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Konfirmasi Pembatalan Simpanan (PBI-FE-KD1-14) -->
    <div
      v-if="showBatalModal"
      class="modal fade show d-block"
      tabindex="-1"
      style="background-color: rgba(0, 0, 0, 0.5)"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow">
          <div class="modal-header">
            <h5 class="modal-title fw-bold text-danger">Batalkan Transaksi Simpanan</h5>
            <button type="button" class="btn-close" @click="showBatalModal = false"></button>
          </div>
          <div class="modal-body">
            <!-- Modal Error alert -->
            <div
              v-if="batalError"
              class="alert alert-danger border-0 border-start border-danger border-4 small"
              role="alert"
            >
              {{ batalError }}
            </div>

            <p class="small text-muted mb-3">
              Pembatalan transaksi simpanan <strong>{{ simpanan?.id }}</strong> sebesar
              <strong class="text-dark">{{ formatRupiah(simpanan?.nominal || 0) }}</strong> akan
              membalikkan saldo buku kas koperasi. Alasan pembatalan wajib diisi sebagai rekam jejak
              audit.
            </p>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-dark">
                Alasan Pembatalan <span class="text-danger">*</span>
              </label>
              <textarea
                class="form-control"
                rows="3"
                placeholder="Contoh: Kesalahan nominal setor, transaksi ganda..."
                v-model="batalAlasan"
                :disabled="actionLoading"
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-secondary"
              @click="showBatalModal = false"
              :disabled="actionLoading"
            >
              Batal
            </button>
            <button
              type="button"
              class="btn btn-danger fw-semibold"
              @click="handleBatalSubmit"
              :disabled="actionLoading"
            >
              <span v-if="actionLoading" class="spinner-border spinner-border-sm me-1"></span>
              Konfirmasi Batalkan
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
