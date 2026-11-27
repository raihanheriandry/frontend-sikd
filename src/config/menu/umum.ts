import type { MenuGroup } from '../menu'

/** Menu umum (pindahan dari Navbar.vue KD1). Profil Saya dan Keluar ada di kaki sidebar. */
const menu: MenuGroup = {
  module: 'umum',
  label: 'Umum',
  icon3d: 'umum',
  items: [{ key: 'akun', label: 'Akun Pengguna', to: 'akun-list', icon: 'key', access: { ADMIN: 'K' } }],
}

export default menu
