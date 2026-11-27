import type { MenuGroup } from '../menu'

/** Menu Keanggotaan & Simpanan (pindahan dari Navbar.vue KD1). Nama rute dari src/router/index.ts. */
const menu: MenuGroup = {
  module: 'kd1',
  label: 'Keanggotaan & Simpanan',
  icon3d: 'kd1',
  items: [
    { key: 'beranda', label: 'Beranda Keanggotaan', to: 'keanggotaan', icon: 'house', access: { ADMIN: 'K', PENGURUS: 'K' } },
    { key: 'anggota', label: 'Anggota', to: 'anggota-list', icon: 'users-three', access: { ADMIN: 'K', PENGURUS: 'K' } },
    { key: 'anggota-saya', match: 'anggota', label: 'Keanggotaan Saya', to: 'anggota-detail', icon: 'users-three', access: { ANGGOTA: 'M' }, param: 'anggotaId' },
    { key: 'simpanan', label: 'Simpanan', to: 'simpanan-list', icon: 'wallet', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
    { key: 'kepatuhan', label: 'Kepatuhan Simpanan Wajib', to: 'simpanan-kepatuhan', icon: 'check', access: { ADMIN: 'K', PENGURUS: 'K' } },
    { key: 'riwayat-status', label: 'Riwayat Status', to: 'riwayat-status-list', icon: 'clock', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
    { key: 'penarikan', label: 'Penarikan Simpanan', to: 'penarikan-list', icon: 'money', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
    { key: 'tutup-buku', label: 'Tutup Buku & SHU', to: 'tutup-buku-list', icon: 'calendar-blank', access: { ADMIN: 'K', PENGURUS: 'K' } },
    { key: 'shu-saya', label: 'SHU Saya', to: 'shu-saya', icon: 'chart-bar', access: { ANGGOTA: 'M' } },
    { key: 'statistik', label: 'Statistik', to: 'keanggotaan-statistik', icon: 'chart-bar', access: { ADMIN: 'L', PENGURUS: 'L' } },
  ],
}

export default menu
