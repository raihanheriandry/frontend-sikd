
<!-- =====================================================================
     KHUSUS DEVELOPMENT: masuk sebagai role tertentu menggunakan JWT KD3.
     File: src/views/auth/DevLoginView.vue

     Rute /dev-login hanya didaftarkan saat `npm run dev`
     (lihat router/index.ts), jadi halaman ini tidak ada di build produksi.

     CATATAN TIM:
     - Token development diperoleh dari backend KD3, bukan token palsu.
     - Membutuhkan backend KD3 berjalan di localhost:8083 dengan profile dev.
     - Endpoint: POST /api/dev/auth/token
     - Token disimpan pada localStorage dengan key sikopdes_token.
     - Token ini khusus untuk pengujian KD3, bukan autentikasi universal
       untuk seluruh backend KD1-KD5.
     ===================================================================== -->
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
const role = ref<Role>('PENGURUS')
const loading = ref(false)

// Meminta JWT asli dari backend KD3 untuk role yang dipilih.
async function masuk() {
  if (loading.value) return

  loading.value = true

  try {
    const response = await api.kd3.post('/api/dev/auth/token', {
      role: role.value,
    })

    const result = response.data.data

    if (!result?.token || result.token.split('.').length !== 3) {
      throw new Error('Backend tidak mengembalikan JWT yang valid.')
    }

    const now = new Date().toISOString()
    const r = role.value

    // Simpan JWT asli, menggantikan penggunaan 'dev-token' sebelumnya.
    auth.token = result.token
    localStorage.setItem('sikopdes_token', result.token)

    // Profil tetap menggunakan struktur yang sebelumnya dipakai frontend.
    auth.updateUserProfile({
      id: 'DEV',
      username: result.username ?? `dev-${r.toLowerCase()}`,
      nama: result.nama ?? `Dev ${ROLES.find((x) => x.value === r)?.label ?? r}`,
      role: result.role ?? r,
      anggotaId: result.anggotaId ?? (r === 'ANGGOTA' ? 'ANG0001' : null),
      geraiId: result.geraiId ?? (r === 'KASIR' ? 'GRI0001' : null),
      gudangId: result.gudangId ?? (r === 'PETUGAS_GUDANG' ? 'GDG0001' : null),
      isAktif: true,
      createdAt: now,
      updatedAt: now,
    })

    router.replace(auth.getDefaultRoute())
  } catch (error) {
    console.error('Developer login gagal:', error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div style="min-height: 100vh; display: grid; place-items: center; padding: 24px; background: var(--mb-bg-canvas)">
    <div class="ds-card" style="max-width: 420px; width: 100%">
      <h1 class="ds-h2">Masuk development</h1>
      <p class="ds-body ds-text-muted" style="margin: 8px 0 20px">
        Untuk melihat menu dan halaman menggunakan JWT development dari backend KD3.
        Untuk login asli, buka <RouterLink to="/login">halaman login</RouterLink>.
      </p>
      <div class="ds-field">
        <label class="ds-label" for="dev-role">Role</label>
        <select id="dev-role" v-model="role" class="ds-select" :disabled="loading">
          <option v-for="r in ROLES" :key="r.value" :value="r.value">{{ r.label }}</option>
        </select>
      </div>
      <button
        class="ds-btn ds-btn--primary"
        type="button"
        style="width: 100%; margin-top: 16px"
        :disabled="loading"
        @click="masuk"
      >
        {{ loading ? 'Sedang masuk...' : 'Masuk sebagai role' }}
      </button>
    </div>
  </div>
</template>
