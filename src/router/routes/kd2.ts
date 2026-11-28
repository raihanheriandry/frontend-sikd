import type { RouteRecordRaw } from 'vue-router'
import '@/modules/kd2/kd2.css'

const routes: RouteRecordRaw[] = [
  {
    path: '/simpan-pinjam',
    name: 'kd2.beranda.home',
    component: () => import('@/modules/kd2/pages/BerandaSimpanPinjamPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Beranda Simpan Pinjam', module: 'kd2', menuKey: 'kd2.beranda', kind: 'home', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
  {
    path: '/simpan-pinjam/anggota',
    name: 'kd2.anggota.list',
    component: () => import('@/modules/kd2/pages/AnggotaListPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Daftar Anggota', module: 'kd2', menuKey: 'kd2.anggota', kind: 'list', access: { ADMIN: 'L', PENGURUS: 'L' } },
  },
  {
    path: '/simpan-pinjam/anggota/:id',
    name: 'kd2.anggota.detail',
    component: () => import('@/modules/kd2/pages/AnggotaDetailPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Detail Anggota', module: 'kd2', menuKey: 'kd2.anggota', kind: 'detail', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/plafon-pinjaman',
    name: 'kd2.plafon.list',
    component: () => import('@/modules/kd2/pages/PlafonListPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Daftar Plafon Pinjaman', module: 'kd2', menuKey: 'kd2.plafon', kind: 'list', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/plafon-pinjaman/create',
    name: 'kd2.plafon.create',
    component: () => import('@/modules/kd2/pages/PlafonFormPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Berikan Plafon', module: 'kd2', menuKey: 'kd2.plafon', kind: 'form', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
  {
    path: '/plafon-pinjaman/:id',
    name: 'kd2.plafon.detail',
    component: () => import('@/modules/kd2/pages/PlafonDetailPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Detail Plafon Pinjaman', module: 'kd2', menuKey: 'kd2.plafon', kind: 'detail', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/plafon-pinjaman/:id/update',
    name: 'kd2.plafon.edit',
    component: () => import('@/modules/kd2/pages/PlafonFormPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Ubah Plafon', module: 'kd2', menuKey: 'kd2.plafon', kind: 'form', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
  {
    path: '/pengajuan',
    name: 'kd2.pengajuan.list',
    component: () => import('@/modules/kd2/pages/PengajuanListPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Daftar Pengajuan', module: 'kd2', menuKey: 'kd2.pengajuan', kind: 'list', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/pengajuan/create',
    name: 'kd2.pengajuan.create',
    component: () => import('@/modules/kd2/pages/PengajuanCreatePage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Ajukan Pinjaman', module: 'kd2', menuKey: 'kd2.pengajuan', kind: 'form', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/pengajuan/:id',
    name: 'kd2.pengajuan.detail',
    component: () => import('@/modules/kd2/pages/PengajuanDetailPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Detail Pengajuan', module: 'kd2', menuKey: 'kd2.pengajuan', kind: 'detail', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/pinjaman',
    name: 'kd2.pinjaman.list',
    component: () => import('@/modules/kd2/pages/PinjamanListPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Daftar Pinjaman', module: 'kd2', menuKey: 'kd2.pinjaman', kind: 'list', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/pinjaman/:id',
    name: 'kd2.pinjaman.detail',
    component: () => import('@/modules/kd2/pages/PinjamanDetailPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Detail Pinjaman', module: 'kd2', menuKey: 'kd2.pinjaman', kind: 'detail', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/jadwal/:id',
    name: 'kd2.pinjaman.jadwal',
    component: () => import('@/modules/kd2/pages/JadwalDetailPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Detail Jadwal Angsuran', module: 'kd2', menuKey: 'kd2.pinjaman', kind: 'detail', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/jadwal/jatuh-tempo',
    name: 'kd2.jatuh-tempo.list',
    component: () => import('@/modules/kd2/pages/JatuhTempoPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Angsuran Jatuh Tempo', module: 'kd2', menuKey: 'kd2.jatuh-tempo', kind: 'list', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
  {
    path: '/pembayaran',
    name: 'kd2.pembayaran.list',
    component: () => import('@/modules/kd2/pages/PembayaranListPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Riwayat Pembayaran', module: 'kd2', menuKey: 'kd2.pembayaran', kind: 'list', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/pembayaran/angsuran/create',
    name: 'kd2.pembayaran.create-angsuran',
    component: () => import('@/modules/kd2/pages/BayarAngsuranPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Bayar Angsuran', module: 'kd2', menuKey: 'kd2.pembayaran', kind: 'form', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
  {
    path: '/pembayaran/pelunasan/create',
    name: 'kd2.pembayaran.create-pelunasan',
    component: () => import('@/modules/kd2/pages/PelunasanPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Pelunasan Pinjaman', module: 'kd2', menuKey: 'kd2.pembayaran', kind: 'form', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
  {
    path: '/pembayaran/:id',
    name: 'kd2.pembayaran.detail',
    component: () => import('@/modules/kd2/pages/PembayaranDetailPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Detail Pembayaran', module: 'kd2', menuKey: 'kd2.pembayaran', kind: 'doc', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/denda',
    name: 'kd2.denda.list',
    component: () => import('@/modules/kd2/pages/DendaListPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS', 'ANGGOTA'], title: 'Denda Angsuran', module: 'kd2', menuKey: 'kd2.denda', kind: 'list', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  },
  {
    path: '/skema-jasa',
    name: 'kd2.skema-jasa.list',
    component: () => import('@/modules/kd2/pages/SkemaJasaListPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Skema Jasa', module: 'kd2', menuKey: 'kd2.skema-jasa', kind: 'list', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
  {
    path: '/skema-jasa/create',
    name: 'kd2.skema-jasa.create',
    component: () => import('@/modules/kd2/pages/SkemaJasaFormPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Tambah Skema Jasa', module: 'kd2', menuKey: 'kd2.skema-jasa', kind: 'form', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
  {
    path: '/skema-jasa/:id/update',
    name: 'kd2.skema-jasa.edit',
    component: () => import('@/modules/kd2/pages/SkemaJasaFormPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Ubah Skema Jasa', module: 'kd2', menuKey: 'kd2.skema-jasa', kind: 'form', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
  {
    path: '/simpan-pinjam/statistik',
    name: 'kd2.statistik.index',
    component: () => import('@/modules/kd2/pages/StatistikPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Statistik Simpan Pinjam', module: 'kd2', menuKey: 'kd2.statistik', kind: 'stats', access: { ADMIN: 'L', PENGURUS: 'L' } },
  },
]

export default routes
