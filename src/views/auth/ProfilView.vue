<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { apiService } from '@/services/api'
import { formatDateTime } from '@/utils/formatters'

const authStore = useAuthStore()

// State for Change Password Form
const formPassword = ref({
  passwordLama: '',
  passwordBaru: '',
  konfirmasiPasswordBaru: '',
})

const passwordLoading = ref(false)
const passwordError = ref<string | null>(null)
const passwordSuccess = ref<string | null>(null)
const validationErrors = ref<Record<string, string>>({})

const validatePasswordForm = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!formPassword.value.passwordLama) {
    validationErrors.value.passwordLama = 'Password lama wajib diisi'
    valid = false
  }

  if (!formPassword.value.passwordBaru) {
    validationErrors.value.passwordBaru = 'Password baru wajib diisi'
    valid = false
  } else if (formPassword.value.passwordBaru.length < 8) {
    validationErrors.value.passwordBaru = 'Password baru minimal 8 karakter'
    valid = false
  }

  if (!formPassword.value.konfirmasiPasswordBaru) {
    validationErrors.value.konfirmasiPasswordBaru = 'Konfirmasi password baru wajib diisi'
    valid = false
  } else if (formPassword.value.passwordBaru !== formPassword.value.konfirmasiPasswordBaru) {
    validationErrors.value.konfirmasiPasswordBaru =
      'Konfirmasi password baru tidak cocok dengan password baru'
    valid = false
  }

  return valid
}

const handleUpdatePassword = async () => {
  if (!validatePasswordForm()) return

  passwordLoading.value = true
  passwordError.value = null
  passwordSuccess.value = null

  try {
    await apiService.updatePassword({
      passwordLama: formPassword.value.passwordLama,
      passwordBaru: formPassword.value.passwordBaru,
    })
    passwordSuccess.value =
      'Password berhasil diperbarui! Silakan gunakan password baru ini pada login berikutnya.'
    formPassword.value = {
      passwordLama: '',
      passwordBaru: '',
      konfirmasiPasswordBaru: '',
    }
  } catch (err: any) {
    passwordError.value =
      err.response?.data?.message ||
      err.message ||
      'Gagal memperbarui password. Pastikan password lama benar.'
  } finally {
    passwordLoading.value = false
  }
}

onMounted(() => {
  authStore.fetchProfile()
})
</script>

<template>
  <div class="profil-view">
    <!-- Header -->
    <div class="mb-4">
      <h3 class="fw-bold mb-1">
        <i class="bi bi-person-circle text-primary me-2"></i>Profil Pengguna
      </h3>
      <p class="text-muted mb-0">
        Informasi identitas akun dan pengaturan keamanan kata sandi Anda
      </p>
    </div>

    <div class="row g-4">
      <!-- Profile Information Card -->
      <div class="col-12 col-lg-5">
        <div class="card border-0 shadow-sm h-100">
          <div
            class="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center"
          >
            <h5 class="fw-bold mb-0 text-dark">
              <i class="bi bi-card-text text-primary me-2"></i>Informasi Akun
            </h5>
            <span
              class="badge"
              :class="authStore.user?.isAktif ? 'bg-success text-white' : 'bg-danger text-white'"
            >
              {{ authStore.user?.isAktif ? 'Akun Aktif' : 'Nonaktif' }}
            </span>
          </div>

          <div class="card-body p-4">
            <div class="text-center py-3 border-bottom mb-4">
              <div
                class="avatar-box d-inline-flex align-items-center justify-content-center bg-light text-primary border mb-2"
              >
                <i class="bi bi-person-fill fs-1"></i>
              </div>
              <h4 class="fw-bold text-dark mb-0">{{ authStore.nama || '-' }}</h4>
              <p class="text-muted small font-monospace mb-2">@{{ authStore.username }}</p>
              <span class="badge bg-primary px-3 py-2 fw-semibold fs-6">
                {{ authStore.role }}
              </span>
            </div>

            <!-- Profile Details List -->
            <div class="d-flex flex-column gap-3">
              <div>
                <span class="text-muted small d-block">ID Akun Sistem</span>
                <span class="fw-bold font-monospace text-primary fs-6">{{
                  authStore.user?.id || '-'
                }}</span>
              </div>

              <!-- Contextual Binding Entity -->
              <div v-if="authStore.role === 'ANGGOTA'">
                <span class="text-muted small d-block">ID Anggota Terikat</span>
                <div class="d-flex align-items-center gap-2 mt-1">
                  <span class="fw-bold font-monospace text-dark fs-6">{{
                    authStore.user?.anggotaId || '-'
                  }}</span>
                  <RouterLink
                    v-if="authStore.user?.anggotaId"
                    :to="`/anggota/${authStore.user.anggotaId}`"
                    class="btn btn-sm btn-outline-primary"
                  >
                    <i class="bi bi-person-vcard text-primary me-1"></i> Keanggotaan Saya
                  </RouterLink>
                </div>
              </div>

              <div v-else-if="authStore.role === 'KASIR'">
                <span class="text-muted small d-block">Penugasan Gerai (KD3)</span>
                <span class="fw-bold font-monospace text-dark fs-6">{{
                  authStore.user?.geraiId || '-'
                }}</span>
              </div>

              <div v-else-if="authStore.role === 'PETUGAS_GUDANG'">
                <span class="text-muted small d-block">Penugasan Gudang (KD4)</span>
                <span class="fw-bold font-monospace text-dark fs-6">{{
                  authStore.user?.gudangId || '-'
                }}</span>
              </div>

              <div v-else>
                <span class="text-muted small d-block">Penugasan Operasional</span>
                <span class="text-secondary small"
                  >Akses administratif penuh modul koperasi desa</span
                >
              </div>

              <div v-if="authStore.user?.createdAt">
                <span class="text-muted small d-block">Terdaftar Pada</span>
                <span class="text-dark small">{{ formatDateTime(authStore.user.createdAt) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Change Password Card -->
      <div class="col-12 col-lg-7">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-header bg-white py-3 border-bottom">
            <h5 class="fw-bold mb-0 text-dark">
              <i class="bi bi-key text-primary me-2"></i>Ganti Kata Sandi
            </h5>
            <small class="text-muted"
              >Perbarui kata sandi akun Anda secara berkala untuk menjaga keamanan</small
            >
          </div>

          <div class="card-body p-4">
            <!-- Success Alert -->
            <div
              v-if="passwordSuccess"
              class="alert alert-success alert-dismissible fade show border-0 border-start border-success border-4"
              role="alert"
            >
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-check-circle-fill text-success fs-5"></i>
                <div>{{ passwordSuccess }}</div>
              </div>
              <button type="button" class="btn-close" @click="passwordSuccess = null"></button>
            </div>

            <!-- Error Alert -->
            <div
              v-if="passwordError"
              class="alert alert-danger alert-dismissible fade show border-0 border-start border-danger border-4"
              role="alert"
            >
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-x-circle-fill text-danger fs-5"></i>
                <div>{{ passwordError }}</div>
              </div>
              <button type="button" class="btn-close" @click="passwordError = null"></button>
            </div>

            <form @submit.prevent="handleUpdatePassword">
              <!-- Password Lama -->
              <div class="mb-3">
                <label for="passwordLama" class="form-label small fw-semibold text-dark">
                  Password Lama <span class="text-danger">*</span>
                </label>
                <input
                  id="passwordLama"
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': validationErrors.passwordLama }"
                  placeholder="Masukkan password saat ini"
                  v-model="formPassword.passwordLama"
                  :disabled="passwordLoading"
                  autocomplete="current-password"
                />
                <div v-if="validationErrors.passwordLama" class="invalid-feedback">
                  {{ validationErrors.passwordLama }}
                </div>
              </div>

              <!-- Password Baru -->
              <div class="mb-3">
                <label for="passwordBaru" class="form-label small fw-semibold text-dark">
                  Password Baru <span class="text-danger">*</span>
                </label>
                <input
                  id="passwordBaru"
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': validationErrors.passwordBaru }"
                  placeholder="Minimal 8 karakter"
                  v-model="formPassword.passwordBaru"
                  :disabled="passwordLoading"
                  autocomplete="new-password"
                />
                <div v-if="validationErrors.passwordBaru" class="invalid-feedback">
                  {{ validationErrors.passwordBaru }}
                </div>
                <small class="text-muted extra-small">
                  Password baru harus terdiri dari minimal 8 karakter.
                </small>
              </div>

              <!-- Konfirmasi Password Baru -->
              <div class="mb-4">
                <label for="konfirmasiPasswordBaru" class="form-label small fw-semibold text-dark">
                  Konfirmasi Password Baru <span class="text-danger">*</span>
                </label>
                <input
                  id="konfirmasiPasswordBaru"
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': validationErrors.konfirmasiPasswordBaru }"
                  placeholder="Ulangi password baru"
                  v-model="formPassword.konfirmasiPasswordBaru"
                  :disabled="passwordLoading"
                  autocomplete="new-password"
                />
                <div v-if="validationErrors.konfirmasiPasswordBaru" class="invalid-feedback">
                  {{ validationErrors.konfirmasiPasswordBaru }}
                </div>
              </div>

              <!-- Submit Button -->
              <div class="d-flex justify-content-end">
                <button
                  type="submit"
                  class="btn btn-primary px-4 fw-semibold d-flex align-items-center gap-2"
                  :disabled="passwordLoading"
                >
                  <span
                    v-if="passwordLoading"
                    class="spinner-border spinner-border-sm"
                    role="status"
                  ></span>
                  <i v-else class="bi bi-check-lg me-1"></i>
                  <span>{{ passwordLoading ? 'Menyimpan...' : 'Perbarui Password' }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.avatar-box {
  width: 72px;
  height: 72px;
  border-radius: 0;
}

.extra-small {
  font-size: 0.75rem;
}
</style>
