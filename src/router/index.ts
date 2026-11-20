import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// Views
import HomeView from '@/views/HomeView.vue'
import LoginView from '@/views/auth/LoginView.vue'
import ProfilView from '@/views/auth/ProfilView.vue'
import ForbiddenView from '@/views/errors/ForbiddenView.vue'
import NotFoundView from '@/views/errors/NotFoundView.vue'

// Akun Views (Admin)
import AkunListView from '@/views/akun/AkunListView.vue'
import AkunDetailView from '@/views/akun/AkunDetailView.vue'
import AkunFormView from '@/views/akun/AkunFormView.vue'

// Anggota Views
import AnggotaListView from '@/views/anggota/AnggotaListView.vue'
import AnggotaCreateView from '@/views/anggota/AnggotaCreateView.vue'
import AnggotaDetailView from '@/views/anggota/AnggotaDetailView.vue'
import AnggotaUpdateView from '@/views/anggota/AnggotaUpdateView.vue'

// Simpanan Views
import SimpananListView from '@/views/simpanan/SimpananListView.vue'
import SimpananDetailView from '@/views/simpanan/SimpananDetailView.vue'
import SimpananUpdateView from '@/views/simpanan/SimpananUpdateView.vue'
import SimpananPokokCreateView from '@/views/simpanan/SimpananPokokCreateView.vue'
import SimpananCreateView from '@/views/simpanan/SimpananCreateView.vue'
import KepatuhanView from '@/views/simpanan/KepatuhanView.vue'

// Riwayat Status & Statistik Views
import RiwayatStatusListView from '@/views/riwayat/RiwayatStatusListView.vue'
import RiwayatStatusDetailView from '@/views/riwayat/RiwayatStatusDetailView.vue'
import StatistikView from '@/views/statistik/StatistikView.vue'

// Tutup Buku & SHU Views
import TutupBukuListView from '@/views/tutup-buku/TutupBukuListView.vue'
import TutupBukuCreateView from '@/views/tutup-buku/TutupBukuCreateView.vue'
import TutupBukuDetailView from '@/views/tutup-buku/TutupBukuDetailView.vue'
import SHUSayaView from '@/views/tutup-buku/SHUSayaView.vue'

// Penarikan Views
import PenarikanListView from '@/views/penarikan/PenarikanListView.vue'
import PenarikanCreateView from '@/views/penarikan/PenarikanCreateView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Auth
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guestOnly: true },
    },
    {
      path: '/profil',
      name: 'profil',
      component: ProfilView,
      meta: { requiresAuth: true },
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: ForbiddenView,
    },

    // Beranda / Keanggotaan
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/keanggotaan',
      name: 'keanggotaan',
      component: HomeView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },

    // Manajemen Akun (Admin Only)
    {
      path: '/akun',
      name: 'akun-list',
      component: AkunListView,
      meta: { requiresAuth: true, roles: ['ADMIN'] },
    },
    {
      path: '/akun/create',
      name: 'akun-create',
      component: AkunFormView,
      meta: { requiresAuth: true, roles: ['ADMIN'] },
    },
    {
      path: '/akun/:id',
      name: 'akun-detail',
      component: AkunDetailView,
      meta: { requiresAuth: true, roles: ['ADMIN'] },
    },
    {
      path: '/akun/:id/update',
      name: 'akun-update',
      component: AkunFormView,
      meta: { requiresAuth: true, roles: ['ADMIN'] },
    },

    // Anggota
    {
      path: '/anggota',
      name: 'anggota-list',
      component: AnggotaListView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/anggota/create',
      name: 'anggota-create',
      component: AnggotaCreateView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/anggota/:id',
      name: 'anggota-detail',
      component: AnggotaDetailView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'] },
    },
    {
      path: '/anggota/:id/update',
      name: 'anggota-update',
      component: AnggotaUpdateView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },

    // Simpanan
    {
      path: '/simpanan',
      name: 'simpanan-list',
      component: SimpananListView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'] },
    },
    {
      path: '/simpanan/pokok/create',
      name: 'simpanan-pokok-create',
      component: SimpananPokokCreateView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/simpanan/create',
      name: 'simpanan-create',
      component: SimpananCreateView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/simpanan/kepatuhan',
      name: 'simpanan-kepatuhan',
      component: KepatuhanView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/simpanan/:id',
      name: 'simpanan-detail',
      component: SimpananDetailView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'] },
    },
    {
      path: '/simpanan/:id/update',
      name: 'simpanan-update',
      component: SimpananUpdateView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },

    // Riwayat Status
    {
      path: '/riwayat-status',
      name: 'riwayat-status-list',
      component: RiwayatStatusListView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'] },
    },
    {
      path: '/riwayat-status/:id',
      name: 'riwayat-status-detail',
      component: RiwayatStatusDetailView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'] },
    },

    // Statistik
    {
      path: '/statistik',
      name: 'statistik',
      component: StatistikView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/keanggotaan/statistik',
      name: 'keanggotaan-statistik',
      component: StatistikView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },

    // Tutup Buku & SHU (PBI-FE-KD1-20, 21, 22)
    {
      path: '/tutup-buku',
      name: 'tutup-buku-list',
      component: TutupBukuListView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/tutup-buku/create',
      name: 'tutup-buku-create',
      component: TutupBukuCreateView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/tutup-buku/:id',
      name: 'tutup-buku-detail',
      component: TutupBukuDetailView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },
    {
      path: '/shu-saya',
      name: 'shu-saya',
      component: SHUSayaView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'] },
    },
    {
      path: '/tutup-buku/anggota/:anggotaId',
      name: 'shu-anggota-detail',
      component: SHUSayaView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'] },
    },

    // Penarikan Simpanan Sukarela (PBI-FE-KD1-23)
    {
      path: '/penarikan',
      name: 'penarikan-list',
      component: PenarikanListView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'] },
    },
    {
      path: '/penarikan/create',
      name: 'penarikan-create',
      component: PenarikanCreateView,
      meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'] },
    },

    // 404 Catch-All
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
    },
  ],
})

// Navigation Guard (PBI-FE-KD1-02)
router.beforeEach((to) => {
  const authStore = useAuthStore()

  // 1. Guest-only routes (e.g. /login) -> if already logged in, redirect to home/dashboard
  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return authStore.getDefaultRoute()
  }

  // 2. Requires Auth routes -> if not logged in, redirect to /login
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return {
      path: '/login',
      query: { redirect: to.fullPath },
    }
  }

  // 3. Role-based Access Check
  if (to.meta.roles && Array.isArray(to.meta.roles)) {
    if (!authStore.user || !to.meta.roles.includes(authStore.user.role)) {
      return { name: 'forbidden' }
    }

    // Role ANGGOTA security: when accessing /anggota/:id or /tutup-buku/anggota/:anggotaId, ensure they only access their own record
    if (authStore.user.role === 'ANGGOTA') {
      if (to.name === 'anggota-detail') {
        const targetId = to.params.id as string
        if (authStore.user.anggotaId && targetId !== authStore.user.anggotaId) {
          return { name: 'forbidden' }
        }
      }
      if (to.name === 'shu-anggota-detail') {
        const targetId = to.params.anggotaId as string
        if (authStore.user.anggotaId && targetId !== authStore.user.anggotaId) {
          return { name: 'forbidden' }
        }
      }
    }
  }

  return true
})

export default router
