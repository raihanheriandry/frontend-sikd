import type { MenuGroup } from '../menu'

/** Menu Simpan Pinjam (KD2). Nama rute dari src/router/routes/kd2.ts. */
const menu: MenuGroup = {
  module: 'kd2',
  label: 'Simpan Pinjam',
  icon3d: 'kd2',
  items: [
    { key: 'beranda', label: 'Beranda Simpan Pinjam', to: 'kd2.beranda.home', icon: 'house', access: { ADMIN: 'K', PENGURUS: 'K' } },
    { key: 'anggota', label: 'Anggota & Plafon', to: 'kd2.anggota.list', icon: 'users-three', access: { ADMIN: 'L', PENGURUS: 'L' } },
    { key: 'anggota-saya', match: 'anggota', label: 'Ringkasan Pinjaman Saya', to: 'kd2.anggota.detail', icon: 'users-three', access: { ANGGOTA: 'M' }, param: 'anggotaId' },
    { key: 'plafon', label: 'Plafon Pinjaman', to: 'kd2.plafon.list', icon: 'wallet', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
    { key: 'pengajuan', label: 'Pengajuan', to: 'kd2.pengajuan.list', icon: 'file-text', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
    { key: 'pinjaman', label: 'Pinjaman', to: 'kd2.pinjaman.list', icon: 'hand-coins', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
    { key: 'jatuh-tempo', label: 'Angsuran Jatuh Tempo', to: 'kd2.jatuh-tempo.list', icon: 'clock', access: { ADMIN: 'K', PENGURUS: 'K' } },
    { key: 'pembayaran', label: 'Pembayaran', to: 'kd2.pembayaran.list', icon: 'money', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
    { key: 'statistik', label: 'Statistik', to: 'kd2.statistik.index', icon: 'chart-bar', access: { ADMIN: 'L', PENGURUS: 'L' } },
    { key: 'skema-jasa', label: 'Skema Jasa', to: 'kd2.skema-jasa.list', icon: 'gear', access: { ADMIN: 'K', PENGURUS: 'K' } },
    { key: 'denda', label: 'Denda Angsuran', to: 'kd2.denda.list', icon: 'warning', access: { ADMIN: 'K', PENGURUS: 'K', ANGGOTA: 'M' } },
  ],
}

export default menu
