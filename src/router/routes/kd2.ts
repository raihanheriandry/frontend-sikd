import type { RouteRecordRaw } from 'vue-router'
import '@/modules/kd2/kd2.css'

const routes: RouteRecordRaw[] = [
  {
    path: '/simpan-pinjam',
    name: 'kd2.beranda.home',
    component: () => import('@/modules/kd2/pages/BerandaSimpanPinjamPage.vue'),
    meta: { requiresAuth: true, roles: ['ADMIN', 'PENGURUS'], title: 'Beranda Simpan Pinjam', module: 'kd2', menuKey: 'kd2.beranda', kind: 'home', access: { ADMIN: 'K', PENGURUS: 'K' } },
  },
]

export default routes
