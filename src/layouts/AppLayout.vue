<!-- =====================================================================
     SIKopDes Merah Biru — Layout aplikasi (sidebar + topbar)
     File: src/layouts/AppLayout.vue
     Satu layout untuk semua modul. Menu dibaca dari src/config/menu.ts
     sesuai role; menu yang tidak boleh diakses tidak dirender.
     Pop-up error global dan region toast dipasang di sini (sekali saja).
     Halaman lama KD1 (meta.legacy) dibungkus .legacy-bs supaya gaya Bootstrap
     lamanya tetap berlaku sampai halaman itu dipindah ke kelas ds-*.
     ===================================================================== -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { menuForRole, menuLink, type MenuItem, type Role } from '@/config/menu'
import { useAuthStore } from '@/stores/auth'
import { dismissToast, toasts } from '@/composables/useToast'
import AppIcon from '@/components/ds/AppIcon.vue'
import ErrorDialog from '@/components/ds/ErrorDialog.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

// Sesi untuk menu: role + lingkup data dari akun yang login (store KD1)
const session = computed(() => ({
  role: auth.role,
  anggotaId: auth.user?.anggotaId,
  geraiId: auth.user?.geraiId,
  gudangId: auth.user?.gudangId,
}))
const menu = computed(() => menuForRole(session.value))
const activeKey = computed(() => route.meta.menuKey ?? '')
const isFlat = (m: string) => m === 'umum'
const isActive = (mod: string, i: MenuItem) => activeKey.value === `${mod}.${i.match ?? i.key}`
const linkOf = (i: MenuItem) => menuLink(i, session.value)

const openGroups = ref<Record<string, boolean>>({})
watch(activeKey, (k) => { const mod = k.split('.')[0]; if (mod) openGroups.value[mod] = true }, { immediate: true })
const toggleGroup = (m: string) => { openGroups.value[m] = !openGroups.value[m] }

const drawer = ref(false)
watch(() => route.fullPath, () => { drawer.value = false })

const ROLE_LABEL: Record<Role, string> = { ADMIN: 'Admin', PENGURUS: 'Pengurus', KASIR: 'Kasir', PETUGAS_GUDANG: 'Petugas Gudang', ANGGOTA: 'Anggota' }
const roleLine = computed(() => {
  const s = session.value
  const scope = s.anggotaId ? ` · ${s.anggotaId}` : s.geraiId ? ` · Gerai ${s.geraiId}` : s.gudangId ? ` · Gudang ${s.gudangId}` : ''
  return (auth.role ? ROLE_LABEL[auth.role] : '') + scope
})

function logout() {
  auth.logout()
  // replace: setelah logout tombol back tidak membuka halaman sebelumnya (PBI-FE-KD1-03)
  router.replace('/login')
}
</script>

<template>
  <div class="ds-shell">
    <aside id="sidebar" class="ds-sidebar" :class="{ 'is-open': drawer }" aria-label="Menu utama">
      <div class="ds-sidebar__brand">
        <svg class="ds-logo" role="img" aria-label="Logo Koperasi Merah Biru"><use href="#logo" /></svg>
        <div style="font-family: var(--mb-font-display); font-weight: 800; line-height: 1.05">
          SIKopDes<br /><span class="ds-overline ds-text-muted">Merah Biru</span>
        </div>
      </div>

      <nav>
        <template v-for="g in menu" :key="g.module">
          <!-- Grup datar: Umum & Milik Saya -->
          <template v-if="isFlat(g.module)">
            <RouterLink
              v-for="i in g.items" :key="i.key" class="ds-nav-item" :to="linkOf(i)"
              :aria-current="isActive(g.module, i) ? 'page' : undefined"
            >
              <AppIcon :name="i.icon" :weight="isActive(g.module, i) ? 'fill' : 'regular'" />{{ i.label }}
            </RouterLink>
          </template>

          <!-- Grup modul -->
          <template v-else>
            <button
              class="ds-nav-item ds-mod" :class="`ds-mod--${g.module}`" type="button"
              :aria-expanded="!!openGroups[g.module]" :aria-controls="`sub-${g.module}`" @click="toggleGroup(g.module)"
            >
              <svg class="ds-icon3d" viewBox="0 0 64 64" aria-hidden="true"><use :href="`#x3d-${g.icon3d}`" /></svg>
              {{ g.label }}
              <AppIcon name="caret-down" class="ds-nav-item__chev" :size="16" />
            </button>
            <div v-show="openGroups[g.module]" :id="`sub-${g.module}`" class="ds-nav-sub">
              <RouterLink
                v-for="i in g.items" :key="i.key" class="ds-nav-item" :to="linkOf(i)"
                :aria-current="isActive(g.module, i) ? 'page' : undefined"
              >{{ i.label }}</RouterLink>
            </div>
          </template>
        </template>
      </nav>

      <div class="ds-sidebar__foot">
        <RouterLink class="ds-nav-item" :to="{ name: 'profil' }"><AppIcon name="user-circle" />Profil Saya</RouterLink>
        <button class="ds-nav-item" type="button" @click="logout"><AppIcon name="sign-out" />Keluar</button>
      </div>
    </aside>
    <div v-if="drawer" class="ds-overlay" style="z-index: calc(var(--mb-z-sidebar) - 1)" @click="drawer = false" />

    <div style="min-width: 0">
      <header class="ds-topbar">
        <button class="ds-icon-btn ds-menu-toggle" type="button" aria-label="Buka menu" aria-controls="sidebar" :aria-expanded="drawer" @click="drawer = !drawer">
          <AppIcon name="list" />
        </button>
        <div class="ds-topbar__spacer" />
        <div class="ds-user">
          <span class="ds-avatar ds-avatar--icon" aria-hidden="true"><AppIcon name="user" weight="fill" /></span>
          <span class="ds-user__meta"><span class="ds-label">{{ auth.nama }}</span><span class="ds-caption">{{ roleLine }}</span></span>
        </div>
      </header>

      <main class="ds-content" :class="{ 'legacy-bs': route.meta.legacy }">
        <RouterView />
      </main>
    </div>
  </div>

  <ErrorDialog />

  <div class="ds-toast-region" aria-live="polite">
    <div v-for="t in toasts" :key="t.id" class="ds-toast" role="status">
      <svg class="ds-status-icon" :class="`ds-status-icon--${t.tone}`" aria-hidden="true"><use :href="`#s-${t.tone}`" /></svg>
      <div class="ds-toast__body">
        <div class="ds-toast__title">{{ t.title }}</div>
        <div v-if="t.text" class="ds-toast__text">{{ t.text }}</div>
      </div>
      <button class="ds-icon-btn ds-icon-btn--plain" type="button" aria-label="Tutup notifikasi" @click="dismissToast(t.id)"><AppIcon name="x" :size="14" /></button>
    </div>
  </div>
</template>
