<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const handleGoHome = () => {
  router.push(authStore.getDefaultRoute())
}
</script>

<template>
  <div class="forbidden-view text-center py-5">
    <div class="row justify-content-center">
      <div class="col-12 col-md-6 col-lg-5">
        <div class="card border-0 shadow-sm p-4">
          <div class="card-body">
            <div class="display-1 text-danger fw-bold mb-2">403</div>
            <h4 class="fw-bold text-dark mb-2">Akses Ditolak (Forbidden)</h4>
            <p class="text-muted small mb-4">
              Akun Anda dengan role <strong>{{ authStore.role || 'GUEST' }}</strong> tidak memiliki
              izin untuk mengakses halaman atau fitur yang Anda tuju.
            </p>

            <div class="d-flex justify-content-center gap-2">
              <button class="btn btn-primary fw-semibold" @click="handleGoHome">
                <i class="bi bi-house-door me-1"></i> Kembali ke Beranda Sesuai Role
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
