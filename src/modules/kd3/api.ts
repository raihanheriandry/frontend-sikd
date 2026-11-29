import { api } from '@/services/http'

export interface StokTerendah {
  geraiId: string
  namaGerai: string
  produkId: string
  namaProduk: string
  jumlah: number | null
}

export interface GeraiDashboard {
  bulan: string
  geraiId: string | null
  jumlahGeraiAktif: number
  jumlahProdukAktif: number
  jumlahTransaksiSelesai: number
  totalOmzetSelesai: number
  omzetTunai: number
  omzetTempo: number
  omzetBelumDiketahui: number
  stokTerendah: StokTerendah[]
  jumlahReturSelesai: number
  totalNilaiReturSelesai: number
  jumlahReturMenungguPersetujuan: number
}

/** Mengambil ringkasan dashboard dari backend KD3. */
export async function getGeraiDashboard(): Promise<GeraiDashboard> {
  const response = await api.kd3.get<{ data: GeraiDashboard }>('/api/dashboard')
  return response.data.data
}
// PBI-FE-KD3-02: daftar anggota yang dibaca dari KD1 melalui backend KD3.
export interface AnggotaKD3 {
  nomorAnggota: string | null
  nama: string | null
  email: string | null
  telepon: string | null
  statusKeanggotaan: string | null
  aktif: boolean
}

export async function getDaftarAnggotaKD3(params?: {
  search?: string
  aktif?: boolean
}): Promise<AnggotaKD3[]> {
  const response = await api.kd3.get<{ data: AnggotaKD3[] }>('/api/anggota', {
    params,
  })
  return response.data.data ?? []
}
// PBI-FE-KD3-03: daftar, detail, ubah, dan nonaktifkan gerai.
export interface GeraiItem {
  id: string
  kodeGerai: string
  nama: string
  alamat: string | null
  latitude: number | null
  longitude: number | null
  statusAktif: boolean
}

export interface TransaksiGerai {
  id: string
  anggotaId: string | null
  tanggalTransaksi: string | null
  status: string | null
  total: number | null
  metodePembayaran: string | null
}

export interface GeraiDetail {
  gerai: GeraiItem
  jumlahStokGerai: number
  jumlahProdukDenganStok: number
  transaksiTerbaru: TransaksiGerai[]
}

export async function getDaftarGerai(params?: {
  search?: string
  status?: boolean
}): Promise<GeraiItem[]> {
  const response = await api.kd3.get<{ data: GeraiItem[] }>('/api/gerai', { params })
  return response.data.data ?? []
}

export async function getDetailGerai(id: string): Promise<GeraiDetail> {
  const response = await api.kd3.get<{ data: GeraiDetail }>(`/api/gerai/${id}`)
  return response.data.data
}

export async function nonaktifkanGerai(id: string): Promise<void> {
  await api.kd3.delete(`/api/gerai/${id}`)
}
// PBI-FE-KD3-04: tambah dan ubah gerai.
export interface GeraiPayload {
  kodeGerai?: string
  nama: string
  alamat: string
  latitude: number | null
  longitude: number | null
}

export async function createGerai(payload: GeraiPayload): Promise<GeraiItem> {
  const response = await api.kd3.post<{ data: GeraiItem }>('/api/gerai', payload)
  return response.data.data
}

export async function updateGerai(id: string, payload: GeraiPayload): Promise<GeraiItem> {
  const response = await api.kd3.put<{ data: GeraiItem }>(`/api/gerai/${id}`, payload)
  return response.data.data
}
// PBI-FE-KD3-05: daftar, detail, dan form produk.
export interface ProdukItem {
  id: string
  kodeProduk: string
  nama: string
  hargaNormal: number
  hargaAnggota: number
  statusAktif: boolean
}

export interface StokProdukGerai {
  id: number
  gerai: {
    id: string
    kodeGerai: string
    nama: string
  }
  jumlah: number
}

export interface ProdukDetail {
  produk: ProdukItem
  stokGerai: StokProdukGerai[]
}

export interface ProdukPayload {
  kodeProduk?: string
  nama: string
  hargaNormal: number
  hargaAnggota: number
}

export async function getDaftarProduk(params?: {
  search?: string
  status?: boolean
}): Promise<ProdukItem[]> {
  const response = await api.kd3.get<{ data: ProdukItem[] }>('/api/produk', { params })
  return response.data.data ?? []
}

export async function getDetailProduk(id: string): Promise<ProdukDetail> {
  const response = await api.kd3.get<{ data: ProdukDetail }>(`/api/produk/${id}`)
  return response.data.data
}

export async function createProduk(payload: ProdukPayload): Promise<ProdukItem> {
  const response = await api.kd3.post<{ data: ProdukItem }>('/api/produk', payload)
  return response.data.data
}

export async function updateProduk(id: string, payload: ProdukPayload): Promise<ProdukItem> {
  const response = await api.kd3.put<{ data: ProdukItem }>(`/api/produk/${id}`, payload)
  return response.data.data
}
// PBI-FE-KD3-06: persediaan dan riwayat mutasi stok.
export interface PersediaanItem {
  id: number
  gerai: { id: string; kodeGerai: string; nama: string }
  produk: { id: string; kodeProduk: string; nama: string }
  jumlah: number
  updatedAt?: string | null
}

export interface MutasiStokItem {
  id: string
  gerai: { id: string; kodeGerai: string; nama: string }
  produk: { id: string; kodeProduk: string; nama: string }
  jenis: string
  jumlah: number
  stokSebelum: number
  stokSesudah: number
  sumber: string | null
  referensiId: string | null
  keterangan: string | null
  dicatatOleh: string | null
  tanggalMutasi: string
}

export async function getPersediaanGerai(params?: {
  geraiId?: string
  produkId?: string
  sort?: string
}): Promise<PersediaanItem[]> {
  const response = await api.kd3.get<{ data: PersediaanItem[] }>('/api/stok-gerai', { params })
  return response.data.data ?? []
}

export async function getRiwayatMutasi(params?: {
  geraiId?: string
  produkId?: string
  jenis?: string
  sumber?: string
  startDate?: string
  endDate?: string
}): Promise<MutasiStokItem[]> {
  const response = await api.kd3.get<{ data: MutasiStokItem[] }>('/api/mutasi-stok', { params })
  return response.data.data ?? []
}
// PBI-FE-KD3-07: pencatatan mutasi stok manual.
export interface CreateMutasiPayload {
  jenis: 'MASUK' | 'KELUAR' | 'PENYESUAIAN'
  geraiId: string
  produkId: string
  jumlah?: number
  stokFisikAktual?: number
  keterangan?: string
}

export async function createMutasiStok(payload: CreateMutasiPayload): Promise<void> {
  await api.kd3.post('/api/mutasi-stok', payload)
}

// PBI-FE-KD3-08: daftar dan detail transaksi penjualan.
export interface PenjualanItem {
  id: string
  gerai?: { id: string; kodeGerai?: string; nama?: string } | null
  anggotaId?: string | null
  namaAnggota?: string | null
  nomorAnggota?: string | null
  tanggalTransaksi?: string | null
  status?: string | null
  total?: number | null
  metodePembayaran?: string | null
  klaimId?: string | null
  alasanPembatalan?: string | null
  tanggalPembatalan?: string | null
}

export interface DetailItemPenjualan {
  id?: number | string
  produk?: { id?: string; nama?: string } | null
  namaProduk?: string | null
  jumlah?: number | null
  jenisHarga?: string | null
  hargaSatuan?: number | null
  subtotal?: number | null
}

export interface DetailPenjualan {
  transaksi: PenjualanItem
  items: DetailItemPenjualan[]
  retur?: Array<Record<string, unknown>>
}

export interface FilterPenjualan {
  geraiId?: string
  status?: string
  metodePembayaran?: string
  startDate?: string
  endDate?: string
  minTotal?: number
  maxTotal?: number
  search?: string
}

export async function getDaftarPenjualan(params?: FilterPenjualan): Promise<PenjualanItem[]> {
  const response = await api.kd3.get<{ data: PenjualanItem[] }>('/api/penjualan', { params })
  return response.data.data ?? []
}

export async function getDetailPenjualan(id: string): Promise<DetailPenjualan> {
  const response = await api.kd3.get<{ data: DetailPenjualan }>(`/api/penjualan/${id}`)
  return response.data.data
}

export async function batalkanPenjualan(id: string, alasanPembatalan: string): Promise<void> {
  await api.kd3.put(`/api/penjualan/${id}/batal`, { alasanPembatalan })
}
// PBI-FE-KD3-09: checkout.
export interface CheckoutPenjualanPayload {
  geraiId: string
  metodePembayaran: 'TUNAI' | 'TEMPO'
  anggotaId?: string
  items: Array<{
    produkId: string
    jumlah: number
  }>
}

export async function checkoutPenjualan(
  payload: CheckoutPenjualanPayload,
): Promise<unknown> {
  const response = await api.kd3.post('/api/penjualan', payload)
  return response.data?.data ?? response.data
}
// PBI-FE-KD3-10: permintaan gudang.
export interface PermintaanGudangPayload {
  geraiId: string
  gudangId: string
  produkId: string
  jumlah: number
  catatan?: string
}

export async function getDaftarPermintaanGudang(params: {
  geraiId: string
  status?: string
}): Promise<unknown[]> {
  const response = await api.kd3.get<{ data: unknown[] }>(
    '/api/permintaan-gudang',
    { params },
  )
  return response.data.data ?? []
}

export async function ajukanPermintaanGudang(
  payload: PermintaanGudangPayload,
): Promise<unknown> {
  const response = await api.kd3.post(
    '/api/permintaan-gudang',
    payload,
  )
  return response.data?.data ?? response.data
}