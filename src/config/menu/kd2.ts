import type { MenuGroup } from '../menu'

/** Menu Simpan Pinjam (KD2). Nama rute dari src/router/routes/kd2.ts. */
const menu: MenuGroup = {
  module: 'kd2',
  label: 'Simpan Pinjam',
  icon3d: 'kd2',
  items: [
    { key: 'beranda', label: 'Beranda Simpan Pinjam', to: 'kd2.beranda.home', icon: 'house', access: { ADMIN: 'K', PENGURUS: 'K' } },
  ],
}

export default menu
