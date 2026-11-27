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
]

export default routes
