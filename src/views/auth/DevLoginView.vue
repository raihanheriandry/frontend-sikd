<!-- =====================================================================
     KHUSUS DEVELOPMENT: masuk sebagai role tertentu tanpa backend KD1.
     File: src/views/auth/DevLoginView.vue
     Rute /dev-login hanya didaftarkan saat `npm run dev` (lihat router/index.ts),
     jadi halaman ini tidak ada di build produksi.
     ===================================================================== -->
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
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

// Token palsu: cukup untuk melihat menu dan tampilan, API tetap menolak.
function masuk() {
  const now = new Date().toISOString()
  const r = role.value
  auth.updateUserProfile({
    id: 'DEV',
    username: `dev-${r.toLowerCase()}`,
    nama: `Dev ${ROLES.find((x) => x.value === r)?.label ?? r}`,
    role: r,
    anggotaId: r === 'ANGGOTA' ? 'ANG0001' : null,
    geraiId: r === 'KASIR' ? 'GRI0001' : null,
    gudangId: r === 'PETUGAS_GUDANG' ? 'GDG0001' : null,
    isAktif: true,
    createdAt: now,
    updatedAt: now,
  })
  auth.token = 'dev-token'
  localStorage.setItem('sikopdes_token', 'dev-token')
  router.replace(auth.getDefaultRoute())
}
</script>

<template>
  <div style="min-height: 100vh; display: grid; place-items: center; padding: 24px; background: var(--mb-bg-canvas)">
    <div class="ds-card" style="max-width: 420px; width: 100%">
      <h1 class="ds-h2">Masuk development</h1>
      <p class="ds-body ds-text-muted" style="margin: 8px 0 20px">
        Untuk melihat menu dan halaman tanpa backend. Token palsu, jadi data dari API tidak akan tampil.
        Untuk login asli, buka <RouterLink to="/login">halaman login</RouterLink>.
      </p>
      <div class="ds-field">
        <label class="ds-label" for="dev-role">Role</label>
        <select id="dev-role" v-model="role" class="ds-select">
          <option v-for="r in ROLES" :key="r.value" :value="r.value">{{ r.label }}</option>
        </select>
      </div>
      <button class="ds-btn ds-btn--primary" type="button" style="width: 100%; margin-top: 16px" @click="masuk">
        Masuk sebagai role
      </button>
    </div>
  </div>
</template>
