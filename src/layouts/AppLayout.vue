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
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { menuForRole, menuLink, type MenuItem, type Role } from '@/config/menu'
import { useAuthStore } from '@/stores/auth'
import { dismissToast, toasts } from '@/composables/useToast'
import { requestLogout } from '@/composables/useLogoutConfirm'
import AppIcon from '@/components/ds/AppIcon.vue'
import ErrorDialog from '@/components/ds/ErrorDialog.vue'
import LogoutConfirmDialog from '@/components/ds/LogoutConfirmDialog.vue'

const auth = useAuthStore()
const route = useRoute()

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
const userMenuOpen = ref(false)
const userMenuRef = ref<HTMLElement | null>(null)

watch(() => route.fullPath, () => {
  drawer.value = false
  userMenuOpen.value = false
})

const ROLE_LABEL: Record<Role, string> = { ADMIN: 'Admin', PENGURUS: 'Pengurus', KASIR: 'Kasir', PETUGAS_GUDANG: 'Petugas Gudang', ANGGOTA: 'Anggota' }
const roleLine = computed(() => {
  const s = session.value
  const scope = s.anggotaId ? ` · ${s.anggotaId}` : s.geraiId ? ` · Gerai ${s.geraiId}` : s.gudangId ? ` · Gudang ${s.gudangId}` : ''
  return (auth.role ? ROLE_LABEL[auth.role] : '') + scope
})

function toggleUserMenu() {
  userMenuOpen.value = !userMenuOpen.value
}

function handleLogoutClick() {
  userMenuOpen.value = false
  drawer.value = false
  requestLogout()
}

function handleDocumentClick(e: MouseEvent) {
  if (!userMenuOpen.value) return
  const target = e.target as Node | null
  if (userMenuRef.value && target && !userMenuRef.value.contains(target)) {
    userMenuOpen.value = false
  }
}

function handleDocumentKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && userMenuOpen.value) {
    userMenuOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
  document.addEventListener('keydown', handleDocumentKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
  document.removeEventListener('keydown', handleDocumentKeydown)
})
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
        <button class="ds-nav-item" type="button" @click="handleLogoutClick"><AppIcon name="sign-out" />Keluar</button>
      </div>
    </aside>
    <div v-if="drawer" class="ds-overlay" style="z-index: calc(var(--mb-z-sidebar) - 1)" @click="drawer = false" />

    <div style="min-width: 0">
      <header class="ds-topbar">
        <button class="ds-icon-btn ds-menu-toggle" type="button" aria-label="Buka menu" aria-controls="sidebar" :aria-expanded="drawer" @click="drawer = !drawer">
          <AppIcon name="list" />
        </button>
        <div class="ds-topbar__spacer" />
        <div ref="userMenuRef" class="ds-user-menu">
          <button
            class="ds-user"
            type="button"
            aria-haspopup="menu"
            aria-controls="topbar-user-menu"
            :aria-expanded="userMenuOpen"
            @click="toggleUserMenu"
          >
            <span class="ds-avatar ds-avatar--icon" aria-hidden="true"><AppIcon name="user" weight="fill" /></span>
            <span class="ds-user__meta"><span class="ds-label">{{ auth.nama }}</span><span class="ds-caption">{{ roleLine }}</span></span>
            <AppIcon name="caret-down" class="ds-user__chev" :size="14" />
          </button>

          <div v-if="userMenuOpen" id="topbar-user-menu" class="ds-user-dropdown" role="menu">
            <div class="ds-user-dropdown__head">
              <span class="ds-label">{{ auth.nama }}</span>
              <span class="ds-caption">@{{ auth.username }} · {{ roleLine }}</span>
            </div>
            <RouterLink
              class="ds-user-dropdown__item"
              role="menuitem"
              :to="{ name: 'profil' }"
              @click="userMenuOpen = false"
            >
              <AppIcon name="user-circle" :size="18" />
              <span>Profil Saya</span>
            </RouterLink>
            <div class="ds-user-dropdown__divider" role="separator" />
            <button
              class="ds-user-dropdown__item ds-user-dropdown__item--danger"
              role="menuitem"
              type="button"
              @click="handleLogoutClick"
            >
              <AppIcon name="sign-out" :size="18" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main class="ds-content" :class="{ 'legacy-bs': route.meta.legacy }">
        <RouterView />
      </main>
    </div>
  </div>

  <ErrorDialog />
  <LogoutConfirmDialog />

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
