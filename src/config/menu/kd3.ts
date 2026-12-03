import type { MenuGroup } from '../menu'

const menu: MenuGroup = {
  module: 'kd3',
  label: 'Gerai & Persediaan',
  icon3d: 'kd3',
  items: [
    {
      key: 'retur-approval',
      label: 'Persetujuan Retur',
      to: 'kd3.retur.approval',
      icon: 'clipboard-check',
      access: { ADMIN: 'K', PENGURUS: 'K', KASIR: 'SL', ANGGOTA: 'M' },
    },
    {
      key: 'penjualan-statistik',
      label: 'Statistik Penjualan',
      to: 'kd3.penjualan.statistik',
      icon: 'chart-column',
      access: { ADMIN: 'K', PENGURUS: 'K' },
    },
    {
      key: 'permintaan-gudang',
      label: 'Permintaan ke Gudang',
      to: 'kd3.permintaan-gudang.list',
      icon: 'truck',
      access: { ADMIN: 'K', PENGURUS: 'K', KASIR: 'SL' },
    },
    {
      key: 'penjualan',
      label: 'Penjualan',
      to: 'kd3.penjualan.list',
      icon: 'shopping-cart',
      access: { ADMIN: 'K', PENGURUS: 'K', KASIR: 'SL', ANGGOTA: 'M' },
    },
    {
      key: 'persediaan',
      label: 'Persediaan',
      to: 'kd3.persediaan.list',
      icon: 'package',
      access: { ADMIN: 'L', PENGURUS: 'L', KASIR: 'SL' },
    },
    {
      key: 'mutasi',
      label: 'Riwayat Mutasi',
      to: 'kd3.mutasi.list',
      icon: 'arrows-left-right',
      access: { ADMIN: 'L', PENGURUS: 'L', KASIR: 'SL' },
    },
    {
      key: 'produk',
      label: 'Produk',
      to: 'kd3.produk.list',
      icon: 'package',
      access: { ADMIN: 'K', PENGURUS: 'K', KASIR: 'L' },
    },
    {
      key: 'gerai',
      label: 'Daftar Gerai',
      to: 'kd3.gerai.list',
      icon: 'storefront',
      access: { ADMIN: 'K', PENGURUS: 'K', KASIR: 'L' },
    },
    {
      key: 'anggota',
      label: 'Daftar Anggota',
      to: 'kd3.anggota.list',
      icon: 'users',
      access: {
        ADMIN: 'L',
        PENGURUS: 'L',
        KASIR: 'L',
      },
    },
    {
      key: 'dashboard',
      label: 'Beranda Gerai',
      to: 'kd3.dashboard.home',
      icon: 'house',
      access: {
        ADMIN: 'K',
        PENGURUS: 'K',
        KASIR: 'L',
      },
    },
    {
      key: 'pengaturan-retur',
      label: 'Pengaturan Retur',
      to: 'kd3.pengaturan-retur',
      icon: 'sliders-horizontal',
      access: { ADMIN: 'K', PENGURUS: 'K', KASIR: 'L' },
    },
  ],
}

export default menu