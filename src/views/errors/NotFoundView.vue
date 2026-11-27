<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppIcon from '@/components/ds/AppIcon.vue'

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
  <div class="error-page">
    <section class="ds-card error-card">
      <div class="ds-empty">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="magnifying-glass" :size="34" />
        </div>
        <span class="ds-overline ds-text-secondary">404 · Tidak Ditemukan</span>
        <h1 class="ds-h2">Halaman tidak ditemukan</h1>
        <p class="ds-body">
          Tautan yang kamu buka tidak tersedia atau sudah dipindahkan. Kembali ke halaman utama
          untuk melanjutkan.
        </p>
        <button type="button" class="ds-btn ds-btn--primary" @click="handleGoHome">
          <AppIcon name="house" :size="16" />
          <span>Kembali ke Halaman Utama</span>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.error-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: var(--mb-space-6) var(--mb-space-4);
  background: var(--mb-bg-canvas);
}

.error-card {
  width: min(460px, 100%);
}
</style>
