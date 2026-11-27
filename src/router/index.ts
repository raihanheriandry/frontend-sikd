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

// Rute modul lain dimuat otomatis dari src/router/routes/kdX.ts
import { modulRoutes } from './modules'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Auth
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guestOnly: true, title: 'Masuk', bare: true, legacy: true },
    },
    {
      path: '/profil',
      name: 'profil',
      component: ProfilView,
      meta: {
        requiresAuth: true,
        title: 'Profil Saya',
        module: 'umum',
        menuKey: 'umum.profil',
        kind: 'detail',
        access: { ADMIN: 'M', PENGURUS: 'M', KASIR: 'M', PETUGAS_GUDANG: 'M', ANGGOTA: 'M' },
        legacy: true,
      },
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: ForbiddenView,
      meta: { title: 'Tidak Diizinkan', bare: true, legacy: true },
    },

    // Beranda / Keanggotaan
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Beranda Keanggotaan',
        module: 'kd1',
        menuKey: 'kd1.beranda',
        kind: 'home',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },
    {
      path: '/keanggotaan',
      name: 'keanggotaan',
      component: HomeView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Beranda Keanggotaan',
        module: 'kd1',
        menuKey: 'kd1.beranda',
        kind: 'home',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },

    // Manajemen Akun (Admin Only)
    {
      path: '/akun',
      name: 'akun-list',
      component: AkunListView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN'],
        title: 'Daftar Akun',
        module: 'umum',
        menuKey: 'umum.akun',
        kind: 'list',
        access: { ADMIN: 'K' },
        legacy: true,
      },
    },
    {
      path: '/akun/create',
      name: 'akun-create',
      component: AkunFormView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN'],
        title: 'Tambah Akun',
        module: 'umum',
        menuKey: 'umum.akun',
        kind: 'form',
        access: { ADMIN: 'K' },
        legacy: true,
      },
    },
    {
      path: '/akun/:id',
      name: 'akun-detail',
      component: AkunDetailView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN'],
        title: 'Detail Akun',
        module: 'umum',
        menuKey: 'umum.akun',
        kind: 'detail',
        access: { ADMIN: 'K' },
        legacy: true,
      },
    },
    {
      path: '/akun/:id/update',
      name: 'akun-update',
      component: AkunFormView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN'],
        title: 'Ubah Akun',
        module: 'umum',
        menuKey: 'umum.akun',
        kind: 'form',
        access: { ADMIN: 'K' },
        legacy: true,
      },
    },

    // Anggota
    {
      path: '/anggota',
      name: 'anggota-list',
      component: AnggotaListView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Daftar Anggota',
        module: 'kd1',
        menuKey: 'kd1.anggota',
        kind: 'list',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },
    {
      path: '/anggota/create',
      name: 'anggota-create',
      component: AnggotaCreateView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Tambah Anggota',
        module: 'kd1',
        menuKey: 'kd1.anggota',
        kind: 'form',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },
    {
      path: '/anggota/:id',
      name: 'anggota-detail',
      component: AnggotaDetailView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'],
        title: 'Detail Anggota',
        module: 'kd1',
        menuKey: 'kd1.anggota',
        kind: 'detail',
        access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' },
        legacy: true,
      },
    },
    {
      path: '/anggota/:id/update',
      name: 'anggota-update',
      component: AnggotaUpdateView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Ubah Anggota',
        module: 'kd1',
        menuKey: 'kd1.anggota',
        kind: 'form',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },

    // Simpanan
    {
      path: '/simpanan',
      name: 'simpanan-list',
      component: SimpananListView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'],
        title: 'Daftar Simpanan',
        module: 'kd1',
        menuKey: 'kd1.simpanan',
        kind: 'list',
        access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' },
        legacy: true,
      },
    },
    {
      path: '/simpanan/pokok/create',
      name: 'simpanan-pokok-create',
      component: SimpananPokokCreateView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Catat Simpanan Pokok',
        module: 'kd1',
        menuKey: 'kd1.simpanan',
        kind: 'form',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },
    {
      path: '/simpanan/create',
      name: 'simpanan-create',
      component: SimpananCreateView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Catat Simpanan',
        module: 'kd1',
        menuKey: 'kd1.simpanan',
        kind: 'form',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },
    {
      path: '/simpanan/kepatuhan',
      name: 'simpanan-kepatuhan',
      component: KepatuhanView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Kepatuhan Simpanan Wajib',
        module: 'kd1',
        menuKey: 'kd1.kepatuhan',
        kind: 'list',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },
    {
      path: '/simpanan/:id',
      name: 'simpanan-detail',
      component: SimpananDetailView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'],
        title: 'Detail Simpanan',
        module: 'kd1',
        menuKey: 'kd1.simpanan',
        kind: 'detail',
        access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' },
        legacy: true,
      },
    },
    {
      path: '/simpanan/:id/update',
      name: 'simpanan-update',
      component: SimpananUpdateView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Ubah Simpanan',
        module: 'kd1',
        menuKey: 'kd1.simpanan',
        kind: 'form',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },

    // Riwayat Status
    {
      path: '/riwayat-status',
      name: 'riwayat-status-list',
      component: RiwayatStatusListView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'],
        title: 'Riwayat Status Keanggotaan',
        module: 'kd1',
        menuKey: 'kd1.riwayat-status',
        kind: 'list',
        access: { ADMIN: 'L', PENGURUS: 'L', ANGGOTA: 'M' },
        legacy: true,
      },
    },
    {
      path: '/riwayat-status/:id',
      name: 'riwayat-status-detail',
      component: RiwayatStatusDetailView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'],
        title: 'Detail Riwayat Status',
        module: 'kd1',
        menuKey: 'kd1.riwayat-status',
        kind: 'detail',
        access: { ADMIN: 'L', PENGURUS: 'L', ANGGOTA: 'M' },
        legacy: true,
      },
    },

    // Statistik
    {
      path: '/statistik',
      name: 'statistik',
      component: StatistikView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Statistik Keanggotaan',
        module: 'kd1',
        menuKey: 'kd1.statistik',
        kind: 'stats',
        access: { ADMIN: 'L', PENGURUS: 'L' },
        legacy: true,
      },
    },
    {
      path: '/keanggotaan/statistik',
      name: 'keanggotaan-statistik',
      component: StatistikView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Statistik Keanggotaan',
        module: 'kd1',
        menuKey: 'kd1.statistik',
        kind: 'stats',
        access: { ADMIN: 'L', PENGURUS: 'L' },
        legacy: true,
      },
    },

    // Tutup Buku & SHU (PBI-FE-KD1-20, 21, 22)
    {
      path: '/tutup-buku',
      name: 'tutup-buku-list',
      component: TutupBukuListView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Periode Tutup Buku',
        module: 'kd1',
        menuKey: 'kd1.tutup-buku',
        kind: 'list',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },
    {
      path: '/tutup-buku/create',
      name: 'tutup-buku-create',
      component: TutupBukuCreateView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Buka Periode',
        module: 'kd1',
        menuKey: 'kd1.tutup-buku',
        kind: 'form',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },
    {
      path: '/tutup-buku/:id',
      name: 'tutup-buku-detail',
      component: TutupBukuDetailView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Detail Periode Tutup Buku',
        module: 'kd1',
        menuKey: 'kd1.tutup-buku',
        kind: 'detail',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },
    {
      path: '/shu-saya',
      name: 'shu-saya',
      component: SHUSayaView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'],
        title: 'SHU Saya',
        module: 'kd1',
        menuKey: 'kd1.shu-saya',
        kind: 'list',
        access: { ADMIN: 'L', PENGURUS: 'L', ANGGOTA: 'M' },
        legacy: true,
      },
    },
    {
      path: '/tutup-buku/anggota/:anggotaId',
      name: 'shu-anggota-detail',
      component: SHUSayaView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'],
        title: 'SHU Anggota',
        module: 'kd1',
        menuKey: 'kd1.shu-saya',
        kind: 'list',
        access: { ADMIN: 'L', PENGURUS: 'L', ANGGOTA: 'M' },
        legacy: true,
      },
    },

    // Penarikan Simpanan Sukarela (PBI-FE-KD1-23)
    {
      path: '/penarikan',
      name: 'penarikan-list',
      component: PenarikanListView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'],
        title: 'Penarikan Simpanan',
        module: 'kd1',
        menuKey: 'kd1.penarikan',
        kind: 'list',
        access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' },
        legacy: true,
      },
    },
    {
      path: '/penarikan/create',
      name: 'penarikan-create',
      component: PenarikanCreateView,
      meta: {
        requiresAuth: true,
        roles: ['ADMIN', 'PENGURUS'],
        title: 'Catat Penarikan',
        module: 'kd1',
        menuKey: 'kd1.penarikan',
        kind: 'form',
        access: { ADMIN: 'K', PENGURUS: 'K' },
        legacy: true,
      },
    },

    // Modul lain: satu file per modul di src/router/routes/ (lihat router/modules.ts)
    ...modulRoutes,

    // Khusus development: masuk sebagai role tertentu tanpa backend KD1 (tidak ada di build produksi)
    ...(import.meta.env.DEV
      ? [
          {
            path: '/dev-login',
            name: 'dev-login',
            component: () => import('@/views/auth/DevLoginView.vue'),
            meta: { title: 'Masuk Development', bare: true },
          },
        ]
      : []),

    // 404 Catch-All
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
      meta: { title: 'Halaman Tidak Ditemukan', bare: true, legacy: true },
    },
  ],
})

// Navigation Guard (PBI-FE-KD1-02)
// Judul tab browser mengikuti meta.title
router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | SIKopDes` : 'SIKopDes'
})

router.beforeEach((to) => {
  const authStore = useAuthStore()

  // 1. Guest-only routes (e.g. /login) -> if already logged in, redirect to home/dashboard
  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return authStore.getDefaultRoute()
  }

  // 2a. /forbidden hanya bermakna untuk user yang login. Tanpa ini, tombol back
  //     setelah logout bisa membuka kembali /forbidden yang tersisa di history.
  if (to.name === 'forbidden' && !authStore.isAuthenticated) {
    return { path: '/login' }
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
