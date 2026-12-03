
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/services/http'
import type { Role } from '@/services/api'

const auth = useAuthStore()
const router = useRouter()

const ROLES: { value: Role; label: string }[] = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'PENGURUS', label: 'Pengurus' },
  { value: 'KASIR', label: 'Kasir' },
  { value: 'PETUGAS_GUDANG', label: 'Petugas Gudang' },
  { value: 'ANGGOTA', label: 'Anggota' },
]

type LoginMode = 'mock' | 'backend'

const role = ref<Role>('PENGURUS')
const mode = ref<LoginMode>('mock')
const loading = ref(false)
const errorMessage = ref('')

function getProfileData(result: any, selectedRole: Role) {
  const now = new Date().toISOString()

  return {
    id: result?.id ?? 'DEV',
    username: result?.username ?? `dev-${selectedRole.toLowerCase()}`,
    nama:
      result?.nama ??
      `Dev ${ROLES.find((item) => item.value === selectedRole)?.label ?? selectedRole}`,
    role: result?.role ?? selectedRole,
    anggotaId:
      result?.anggotaId ??
      (selectedRole === 'ANGGOTA' ? 'ANG0001' : null),
    geraiId:
      result?.geraiId ??
      (selectedRole === 'KASIR' ? 'GRI0001' : null),
    gudangId:
      result?.gudangId ??
      (selectedRole === 'PETUGAS_GUDANG' ? 'GDG0001' : null),
    isAktif: result?.isAktif ?? true,
    createdAt: result?.createdAt ?? now,
    updatedAt: result?.updatedAt ?? now,
  }
}

// Login tanpa backend: menggunakan token palsu untuk melihat UI.
function masukTanpaBackend() {
  const profile = getProfileData(null, role.value)

  auth.updateUserProfile(profile)
  auth.token = 'dev-token'
  localStorage.setItem('sikopdes_token', 'dev-token')

  router.replace(auth.getDefaultRoute())
}

// Login dengan backend KD3: meminta JWT asli.
async function masukDenganBackend() {
  const response = await api.kd3.post('/api/dev/auth/token', {
    role: role.value,
  })

  const result = response.data.data

  if (!result?.token || result.token.split('.').length !== 3) {
    throw new Error('Backend tidak mengembalikan JWT yang valid.')
  }

  const profile = getProfileData(result, role.value)

  auth.token = result.token
  localStorage.setItem('sikopdes_token', result.token)
  auth.updateUserProfile(profile)

  router.replace(auth.getDefaultRoute())
}

async function masuk() {
  if (loading.value) return

  loading.value = true
  errorMessage.value = ''

  try {
    if (mode.value === 'mock') {
      masukTanpaBackend()
    } else {
      await masukDenganBackend()
    }
  } catch (error) {
    console.error('Developer login gagal:', error)

    errorMessage.value =
      error instanceof Error
        ? error.message
        : 'Login development gagal. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div
    style="
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: var(--mb-bg-canvas);
    "
  >
    <div class="ds-card" style="max-width: 420px; width: 100%">
      <h1 class="ds-h2">Masuk development</h1>

      <p class="ds-body ds-text-muted" style="margin: 8px 0 20px">
        Pilih metode login untuk pengujian frontend.
        Untuk login asli, buka
        <RouterLink to="/login">halaman login</RouterLink>.
      </p>

      <div class="ds-field">
        <label class="ds-label" for="dev-mode">
          Mode Login
        </label>

        <select
          id="dev-mode"
          v-model="mode"
          class="ds-select"
          :disabled="loading"
        >
          <option value="mock">Tanpa Backend (Token Palsu)</option>
          <option value="backend">Dengan Backend KD3 (JWT Asli)</option>
        </select>

        <p class="ds-body ds-text-muted" style="margin-top: 6px">
          {{
            mode === 'mock'
              ? 'Untuk melihat menu dan tampilan tanpa backend. API tidak dapat digunakan dengan token ini.'
              : 'Mengambil JWT asli dari backend KD3 untuk pengujian fitur dan API.'
          }}
        </p>
      </div>

      <div class="ds-field" style="margin-top: 16px">
        <label class="ds-label" for="dev-role">Role</label>

        <select
          id="dev-role"
          v-model="role"
          class="ds-select"
          :disabled="loading"
        >
          <option
            v-for="r in ROLES"
            :key="r.value"
            :value="r.value"
          >
            {{ r.label }}
          </option>
        </select>
      </div>

      <p
        v-if="errorMessage"
        class="ds-body"
        role="alert"
        style="margin-top: 12px; color: var(--mb-color-danger, #dc2626)"
      >
        {{ errorMessage }}
      </p>

      <button
        class="ds-btn ds-btn--primary"
        type="button"
        style="width: 100%; margin-top: 16px"
        :disabled="loading"
        @click="masuk"
      >
        {{
          loading
            ? 'Sedang masuk...'
            : mode === 'mock'
              ? 'Masuk tanpa backend'
              : 'Masuk dengan JWT KD3'
        }}
      </button>
    </div>
  </div>
</template>
