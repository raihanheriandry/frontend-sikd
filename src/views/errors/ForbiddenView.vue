<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppIcon from '@/components/ds/AppIcon.vue'

const router = useRouter()
const authStore = useAuthStore()

const handleGoHome = () => {
  router.push(authStore.getDefaultRoute())
}
</script>

<template>
  <div class="error-page">
    <section class="ds-card error-card">
      <div class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="warning" weight="fill" :size="34" />
        </div>
        <span class="ds-overline ds-text-accent">403 · Akses Ditolak</span>
        <h1 class="ds-h2">Kamu tidak punya akses ke halaman ini</h1>
        <p class="ds-body">
          Akun kamu dengan role <strong>{{ authStore.role || 'Tamu' }}</strong> tidak memiliki izin
          untuk membuka halaman atau fitur yang dituju.
        </p>
        <button type="button" class="ds-btn ds-btn--primary" @click="handleGoHome">
          <AppIcon name="house" :size="16" />
          <span>Kembali ke Beranda</span>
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
