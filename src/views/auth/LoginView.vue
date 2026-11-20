<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref<string | null>(null)
const sessionExpiredMsg = ref(false)

onMounted(() => {
  // Check if session expired query param is present
  if (route.query.sessionExpired === 'true') {
    sessionExpiredMsg.value = true
  }

  // If already logged in, redirect to default route
  if (authStore.isAuthenticated) {
    const redirectPath = (route.query.redirect as string) || authStore.getDefaultRoute()
    router.replace(redirectPath)
  }
})

const handleLogin = async () => {
  if (!username.value.trim() || !password.value) {
    error.value = 'Silakan masukkan username dan password Anda'
    return
  }

  loading.value = true
  error.value = null
  sessionExpiredMsg.value = false

  try {
    await authStore.login(username.value.trim(), password.value)

    // Determine destination route
    const redirectParam = route.query.redirect as string
    if (redirectParam && redirectParam !== '/login') {
      router.push(redirectParam)
    } else {
      router.push(authStore.getDefaultRoute())
    }
  } catch (err: any) {
    error.value =
      err.response?.data?.message ||
      err.message ||
      'Username atau password salah, atau akun Anda belum aktif'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-view-wrapper py-5">
    <div class="row justify-content-center">
      <div class="col-12 col-sm-10 col-md-8 col-lg-5 col-xl-4">
        <!-- Brand Header Banner -->
        <div class="text-center mb-4">
          <div class="d-inline-flex align-items-center gap-2 mb-2">
            <span class="brand-badge fs-5">SIKopDes</span>
            <span class="fs-5 fw-bold text-dark">Desa Merah Biru</span>
          </div>
          <p class="text-muted small mb-0">Sistem Informasi Pengelolaan Koperasi Desa Terpadu</p>
        </div>

        <!-- Session Expired Warning Alert -->
        <div
          v-if="sessionExpiredMsg"
          class="alert alert-warning border-0 border-start border-warning border-4 shadow-sm mb-3 py-2 px-3 small"
          role="alert"
        >
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-exclamation-triangle-fill fs-5 text-warning"></i>
            <div>
              <strong>Sesi Telah Berakhir:</strong> Silakan login kembali untuk melanjutkan
              aktivitas Anda.
            </div>
          </div>
        </div>

        <!-- Login Error Alert -->
        <div
          v-if="error"
          class="alert alert-danger border-0 border-start border-danger border-4 shadow-sm mb-3 py-2 px-3 small"
          role="alert"
        >
          <div class="d-flex align-items-center justify-content-between">
            <div class="d-flex align-items-center gap-2">
              <i class="bi bi-x-circle-fill fs-5 text-danger"></i>
              <div>{{ error }}</div>
            </div>
            <button type="button" class="btn-close btn-close-sm" @click="error = null"></button>
          </div>
        </div>

        <!-- Login Card -->
        <div class="card border-0 shadow-sm">
          <div class="card-header bg-white py-3 border-bottom text-center">
            <h5 class="fw-bold mb-0 text-dark">
              <i class="bi bi-shield-lock text-danger me-2"></i>Masuk ke Akun
            </h5>
            <small class="text-muted">Gunakan kredensial akun SIKopDes Anda</small>
          </div>

          <div class="card-body p-4">
            <form @submit.prevent="handleLogin">
              <!-- Username -->
              <div class="mb-3">
                <label for="username" class="form-label small fw-semibold text-dark">
                  Username <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <span class="input-group-text bg-white border-end-0 text-muted">
                    <i class="bi bi-person"></i>
                  </span>
                  <input
                    id="username"
                    type="text"
                    class="form-control border-start-0"
                    placeholder="Masukkan username"
                    v-model="username"
                    :disabled="loading"
                    autocomplete="username"
                    required
                  />
                </div>
              </div>

              <!-- Password -->
              <div class="mb-4">
                <label for="password" class="form-label small fw-semibold text-dark">
                  Password <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <span class="input-group-text bg-white border-end-0 text-muted">
                    <i class="bi bi-key"></i>
                  </span>
                  <input
                    id="password"
                    type="password"
                    class="form-control border-start-0"
                    placeholder="Masukkan password"
                    v-model="password"
                    :disabled="loading"
                    autocomplete="current-password"
                    required
                  />
                </div>
              </div>

              <!-- Submit Button -->
              <button
                type="submit"
                class="btn btn-danger w-100 py-2 fw-semibold d-flex justify-content-center align-items-center gap-2"
                :disabled="loading"
              >
                <span v-if="loading" class="spinner-border spinner-border-sm" role="status"></span>
                <i v-else class="bi bi-box-arrow-in-right"></i>
                <span>{{ loading ? 'Memverifikasi...' : 'Masuk Sekarang' }}</span>
              </button>
            </form>
          </div>

          <!-- Quick Test Credentials Hint -->
          <div class="card-footer bg-light border-top p-3 small text-muted">
            <div class="fw-semibold text-dark mb-1">
              <i class="bi bi-info-circle text-primary me-1"></i>Akun Bawaan Sistem (Seeder):
            </div>
            <div class="d-flex flex-wrap gap-2 extra-small mt-1">
              <span class="badge bg-secondary">admin / admin123</span>
              <span class="badge bg-secondary">pengurus / pengurus123</span>
              <span class="badge bg-secondary">anggota1 / anggota123</span>
              <span class="badge bg-secondary">kasir1 / kasir123</span>
              <span class="badge bg-secondary">gudang1 / gudang123</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.brand-badge {
  background-color: #b91c1c;
  color: #ffffff;
  padding: 0.25rem 0.65rem;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.extra-small {
  font-size: 0.75rem;
}
</style>
