<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { apiService, type AkunResponse } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime } from '@/utils/formatters'

const route = useRoute()
const authStore = useAuthStore()

const akunId = route.params.id as string

const akun = ref<AkunResponse | null>(null)
const loading = ref(true)
const actionLoading = ref(false)
const error = ref<string | null>(null)
const successMsg = ref<string | null>(null)

// Modal State
const showDeactivateModal = ref(false)

const isSelfAccount = computed(() => {
  if (!akun.value || !authStore.user) return false
  return akun.value.id === authStore.user.id || akun.value.username === authStore.user.username
})

const fetchAkunDetail = async () => {
  loading.value = true
  error.value = null
  try {
    const res = await apiService.getAkunById(akunId)
    akun.value = res.data.data
  } catch (err: any) {
    error.value = err.response?.data?.message || err.message || 'Gagal memuat detail akun'
  } finally {
    loading.value = false
  }
}

const handleDeactivate = async () => {
  actionLoading.value = true
  error.value = null
  successMsg.value = null

  try {
    await apiService.deleteAkun(akunId)
    successMsg.value = `Akun ${akun.value?.username} berhasil dinonaktifkan.`
    showDeactivateModal.value = false
    await fetchAkunDetail()
  } catch (err: any) {
    error.value = err.response?.data?.message || err.message || 'Gagal menonaktifkan akun'
  } finally {
    actionLoading.value = false
  }
}

const getRoleBadgeClass = (role: string) => {
  switch (role) {
    case 'ADMIN':
      return 'bg-dark text-white'
    case 'PENGURUS':
      return 'bg-danger text-white'
    case 'KASIR':
      return 'bg-warning text-dark'
    case 'PETUGAS_GUDANG':
      return 'bg-info text-dark'
    case 'ANGGOTA':
      return 'bg-success text-white'
    default:
      return 'bg-secondary text-white'
  }
}

onMounted(() => {
  fetchAkunDetail()
})
</script>

<template>
  <div class="akun-detail-view">
    <!-- Back Button -->
    <div class="d-flex align-items-center gap-2 mb-3">
      <RouterLink to="/akun" class="btn btn-sm btn-outline-secondary">
        &larr; Kembali ke Daftar Akun
      </RouterLink>
    </div>

    <!-- Alert Messages -->
    <div v-if="successMsg" class="alert alert-success alert-dismissible fade show" role="alert">
      {{ successMsg }}
      <button type="button" class="btn-close" @click="successMsg = null"></button>
    </div>

    <div v-if="error" class="alert alert-danger alert-dismissible fade show" role="alert">
      {{ error }}
      <button type="button" class="btn-close" @click="error = null"></button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-danger" role="status">
        <span class="visually-hidden">Memuat data...</span>
      </div>
      <p class="mt-2 text-muted small">Memuat data akun...</p>
    </div>

    <!-- Content -->
    <div v-else-if="akun" class="row justify-content-center">
      <div class="col-12 col-md-9 col-lg-8">
        <div class="card border-0 shadow-sm">
          <!-- Card Header -->
          <div
            class="card-header bg-white py-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2"
          >
            <div>
              <div class="d-flex align-items-center gap-2">
                <h4 class="fw-bold mb-0 text-dark">{{ akun.nama }}</h4>
                <span class="badge" :class="getRoleBadgeClass(akun.role)">{{ akun.role }}</span>
                <span
                  class="badge"
                  :class="akun.isAktif ? 'bg-success text-white' : 'bg-danger text-white'"
                >
                  {{ akun.isAktif ? 'Aktif' : 'Nonaktif' }}
                </span>
              </div>
              <p class="text-muted small font-monospace mb-0 mt-1">
                ID Akun: <strong>{{ akun.id }}</strong> | Username:
                <strong>{{ akun.username }}</strong>
              </p>
            </div>

            <!-- Action Buttons -->
            <div class="d-flex flex-wrap gap-2">
              <RouterLink :to="`/akun/${akun.id}/update`" class="btn btn-outline-primary">
                Ubah Akun
              </RouterLink>

              <!-- Tombol Nonaktifkan: Sesuai kriteria PBI-FE-KD1-06, tidak tampil untuk akun sendiri -->
              <button
                v-if="!isSelfAccount && akun.isAktif"
                class="btn btn-danger"
                @click="showDeactivateModal = true"
              >
                Nonaktifkan
              </button>

              <span
                v-else-if="isSelfAccount"
                class="badge bg-light text-muted border p-2 align-self-center"
              >
                Akun Anda Sendiri
              </span>
            </div>
          </div>

          <!-- Card Body -->
          <div class="card-body p-4">
            <h6 class="fw-bold text-dark text-uppercase section-title mb-3">
              Informasi Kredensial &amp; Otorisasi
            </h6>

            <div class="row g-3 mb-4">
              <div class="col-sm-6">
                <span class="text-muted small d-block">ID Akun</span>
                <strong class="font-monospace fs-6 text-primary">{{ akun.id }}</strong>
              </div>

              <div class="col-sm-6">
                <span class="text-muted small d-block">Username</span>
                <span class="fw-bold font-monospace fs-6">{{ akun.username }}</span>
              </div>

              <div class="col-sm-6">
                <span class="text-muted small d-block">Nama Lengkap</span>
                <span class="fs-6">{{ akun.nama }}</span>
              </div>

              <div class="col-sm-6">
                <span class="text-muted small d-block">Peran (Role)</span>
                <span class="badge" :class="getRoleBadgeClass(akun.role)">{{ akun.role }}</span>
              </div>

              <div class="col-sm-6">
                <span class="text-muted small d-block">Status Akses</span>
                <span class="fw-semibold" :class="akun.isAktif ? 'text-success' : 'text-danger'">
                  <i
                    class="bi"
                    :class="
                      akun.isAktif
                        ? 'bi-check-circle-fill text-success'
                        : 'bi-x-circle-fill text-danger'
                    "
                  ></i>
                  {{ akun.isAktif ? 'Akun Aktif (Dapat Login)' : 'Nonaktif (Diblokir)' }}
                </span>
              </div>
            </div>

            <hr class="my-3" />

            <h6 class="fw-bold text-dark text-uppercase section-title mb-3">
              Entitas Penugasan Terkait
            </h6>

            <div class="row g-3 mb-4">
              <div class="col-12" v-if="akun.role === 'ANGGOTA'">
                <span class="text-muted small d-block">Anggota Koperasi Terkait</span>
                <div class="d-flex align-items-center gap-2 mt-1">
                  <span class="fw-bold font-monospace fs-6 text-primary">{{
                    akun.anggotaId || '-'
                  }}</span>
                  <RouterLink
                    v-if="akun.anggotaId"
                    :to="`/anggota/${akun.anggotaId}`"
                    class="btn btn-sm btn-outline-primary"
                  >
                    Lihat Data Anggota
                  </RouterLink>
                </div>
              </div>

              <div class="col-12" v-else-if="akun.role === 'KASIR'">
                <span class="text-muted small d-block">Penugasan Gerai Penjualan (KD3)</span>
                <span class="fw-bold font-monospace fs-6 text-warning">{{
                  akun.geraiId || '-'
                }}</span>
              </div>

              <div class="col-12" v-else-if="akun.role === 'PETUGAS_GUDANG'">
                <span class="text-muted small d-block">Penugasan Gudang Logistik (KD4)</span>
                <span class="fw-bold font-monospace fs-6 text-info">{{
                  akun.gudangId || '-'
                }}</span>
              </div>

              <div class="col-12" v-else>
                <div class="alert alert-secondary py-2 small mb-0">
                  Role <strong>{{ akun.role }}</strong> tidak terikat secara kaku pada entitas fisik
                  gerai/gudang/anggota tertentu.
                </div>
              </div>
            </div>

            <hr class="my-3" />

            <div class="row g-3 small text-muted">
              <div class="col-sm-6">
                <span class="d-block text-muted extra-small">Waktu Pembuatan Akun:</span>
                <span>{{ formatDateTime(akun.createdAt) }}</span>
              </div>
              <div class="col-sm-6">
                <span class="d-block text-muted extra-small">Terakhir Diperbarui:</span>
                <span>{{ formatDateTime(akun.updatedAt) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Konfirmasi Nonaktifkan Akun -->
    <div
      v-if="showDeactivateModal"
      class="modal fade show d-block"
      tabindex="-1"
      style="background-color: rgba(0, 0, 0, 0.5)"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow">
          <div class="modal-header">
            <h5 class="modal-title fw-bold text-danger">Konfirmasi Nonaktifkan Akun</h5>
            <button type="button" class="btn-close" @click="showDeactivateModal = false"></button>
          </div>
          <div class="modal-body">
            <p class="mb-2">
              Apakah Anda yakin ingin menonaktifkan akun <strong>{{ akun?.username }}</strong> ({{
                akun?.nama
              }})?
            </p>
            <div class="alert alert-warning small mb-0">
              Setelah dinonaktifkan, pengguna tidak dapat lagi melakukan login ke seluruh layanan
              SIKopDes.
            </div>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-secondary"
              @click="showDeactivateModal = false"
              :disabled="actionLoading"
            >
              Batal
            </button>
            <button
              type="button"
              class="btn btn-danger"
              @click="handleDeactivate"
              :disabled="actionLoading"
            >
              <span v-if="actionLoading" class="spinner-border spinner-border-sm me-1"></span>
              Ya, Nonaktifkan Akun
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.section-title {
  font-size: 0.85rem;
  letter-spacing: 0.5px;
  color: #4b5563;
}
.extra-small {
  font-size: 0.75rem;
}
</style>
