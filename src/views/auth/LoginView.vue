<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppIcon from '@/components/ds/AppIcon.vue'
import ErrorDialog from '@/components/ds/ErrorDialog.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const isDev = import.meta.env.DEV
const username = ref('')
const password = ref('')
const loading = ref(false)
const formError = ref<string | null>(null)
const fieldErrors = ref<{ username?: string; password?: string }>({})
const sessionExpiredMsg = ref(false)

onMounted(() => {
  if (route.query.sessionExpired === 'true') {
    sessionExpiredMsg.value = true
  }

  if (authStore.isAuthenticated) {
    const redirectPath = (route.query.redirect as string) || authStore.getDefaultRoute()
    router.replace(redirectPath)
  }
})

const handleLogin = async () => {
  fieldErrors.value = {}
  formError.value = null

  if (!username.value.trim() || !password.value) {
    if (!username.value.trim()) fieldErrors.value.username = 'Username wajib diisi'
    if (!password.value) fieldErrors.value.password = 'Password wajib diisi'
    formError.value = 'Silakan masukkan username dan password Anda'
    return
  }

  loading.value = true
  sessionExpiredMsg.value = false

  try {
    await authStore.login(username.value.trim(), password.value)

    const redirectParam = route.query.redirect as string
    if (redirectParam && redirectParam !== '/login') {
      router.push(redirectParam)
    } else {
      router.push(authStore.getDefaultRoute())
    }
  } catch (err: any) {
    // Jangan kosongkan isian form; pop-up ErrorDialog dibuka otomatis oleh interceptor api.ts
    const serverFieldErrors = err?.appError?.fieldErrors
    if (serverFieldErrors) {
      fieldErrors.value = {
        username: serverFieldErrors.username,
        password: serverFieldErrors.password,
      }
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-container">
      <!-- Brand Header -->
      <div class="login-brand">
        <svg class="ds-logo ds-logo--lg" role="img" aria-label="Logo Koperasi Merah Biru">
          <use href="#logo" />
        </svg>
        <div class="login-brand__text">
          <div class="ds-h1">SIKopDes</div>
          <div class="ds-overline ds-text-secondary">Desa Merah Biru</div>
        </div>
      </div>

      <!-- Session Expired Banner -->
      <div v-if="sessionExpiredMsg" class="ds-alert ds-alert--warning" role="alert">
        <AppIcon name="warning" />
        <div>
          <div class="ds-alert__title">Sesi berakhir</div>
          <div class="ds-body">Sesi berakhir, silakan login kembali untuk melanjutkan aktivitas kamu.</div>
        </div>
      </div>

      <!-- Local Form Validation Banner -->
      <div v-if="formError" class="ds-alert ds-alert--danger" role="alert">
        <AppIcon name="warning" />
        <div>{{ formError }}</div>
      </div>

      <!-- Login Card -->
      <section class="ds-card">
        <div class="ds-card__head">
          <div>
            <h1 class="ds-h2">Masuk ke Akun</h1>
            <p class="ds-caption">Gunakan username dan password akun SIKopDes kamu.</p>
          </div>
        </div>

        <div class="ds-card__body">
          <form class="login-form" novalidate @submit.prevent="handleLogin">
            <div class="ds-field" :class="{ 'is-invalid': fieldErrors.username }">
              <label for="username" class="ds-field__label">
                Username <span class="ds-field__req">*</span>
              </label>
              <input
                id="username"
                v-model="username"
                type="text"
                class="ds-input"
                placeholder="Masukkan username"
                :disabled="loading"
                autocomplete="username"
                required
              />
              <div v-if="fieldErrors.username" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ fieldErrors.username }}</span>
              </div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': fieldErrors.password }">
              <label for="password" class="ds-field__label">
                Password <span class="ds-field__req">*</span>
              </label>
              <input
                id="password"
                v-model="password"
                type="password"
                class="ds-input"
                placeholder="Masukkan password"
                :disabled="loading"
                autocomplete="current-password"
                required
              />
              <div v-if="fieldErrors.password" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ fieldErrors.password }}</span>
              </div>
            </div>

            <button
              type="submit"
              class="ds-btn ds-btn--primary ds-btn--block"
              :disabled="loading"
              :aria-busy="loading"
            >
              Masuk
            </button>
          </form>

          <div v-if="isDev" class="login-dev-note">
            <span class="ds-caption">Tanpa backend aktif?</span>
            <RouterLink to="/dev-login" class="ds-caption">Masuk mode development</RouterLink>
          </div>
        </div>
      </section>
    </div>

    <ErrorDialog />
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: var(--mb-space-6) var(--mb-space-4);
  background: var(--mb-bg-canvas);
}

.login-container {
  width: min(420px, 100%);
  display: grid;
  gap: var(--mb-space-4);
}

.login-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--mb-space-3);
  margin-bottom: var(--mb-space-2);
}

.login-brand__text {
  display: grid;
  gap: 2px;
}

.login-form {
  display: grid;
  gap: var(--mb-space-4);
}

.login-dev-note {
  margin-top: var(--mb-space-4);
  padding-top: var(--mb-space-4);
  border-top: 1px solid var(--mb-border);
  display: flex;
  justify-content: center;
  gap: var(--mb-space-2);
  flex-wrap: wrap;
}
</style>
