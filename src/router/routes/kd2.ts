import type { RouteRecordRaw } from 'vue-router'
import '@/modules/kd2/kd2.css'

/**
 * Rute modul Simpan Pinjam (KD2). Path sesuai kolom Rute backlog sheet FE (PBI-FE-KD2-01 sampai 15).
 * Role per rute sama dengan hak akses endpoint back end KD2.
 */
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
]

export default routes
