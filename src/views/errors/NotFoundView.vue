<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const handleGoHome = () => {
  if (authStore.isAuthenticated) {
    router.push(authStore.getDefaultRoute())
  } else {
    router.push('/login')
  }
}
</script>

<template>
  <div class="notfound-view text-center py-5">
    <div class="row justify-content-center">
      <div class="col-12 col-md-6 col-lg-5">
        <div class="card border-0 shadow-sm p-4">
          <div class="card-body">
            <div class="display-1 text-secondary fw-bold mb-2">404</div>
            <h4 class="fw-bold text-dark mb-2">Halaman Tidak Ditemukan</h4>
            <p class="text-muted small mb-4">
              Halaman atau tautan yang Anda cari tidak tersedia dalam sistem informasi koperasi
              desa.
            </p>

            <div class="d-flex justify-content-center gap-2">
              <button class="btn btn-primary fw-semibold" @click="handleGoHome">
                <i class="bi bi-house-door me-1"></i> Kembali ke Halaman Utama
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
