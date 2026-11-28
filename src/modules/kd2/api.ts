import type { AxiosResponse } from 'axios'
import { api } from '@/services/http'
import type {
  Anggota, AnggotaDetail, AngsuranJatuhTempo, Dashboard, Denda, Jadwal, JadwalDetail, Pembayaran,
  PembayaranDetail, PembayaranResult, Pengajuan, PengajuanDetail, Persetujuan, Pinjaman, PinjamanDetail, Plafon,
  PlafonDetail, RincianPelunasan, Simulasi, SkemaJasa, Statistik,
} from './types'

export * from './types'


const kd2 = api.kd2

type Params = Record<string, string | number | boolean | null | undefined>

function clean(params: Params): Params {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined))
}

/** Mengambil isi "data" dari BaseResponse. */
async function unwrap<T>(request: Promise<AxiosResponse<{ data: T }>>): Promise<T> {
  const res = await request
  return res.data.data
}

// ---------- Beranda, statistik ----------
export const getDashboard = (): Promise<Dashboard> => unwrap(kd2.get('/api/dashboard'))
export const getStatistik = (period: string, year: number): Promise<Statistik> =>
  unwrap(kd2.get('/api/pinjaman/statistik', { params: { period, year } }))

// ---------- Anggota (data dari KD1) ----------
export const getDaftarAnggota = (params: { search?: string; aktif?: boolean | null }): Promise<Anggota[]> =>
  unwrap(kd2.get('/api/anggota', { params: clean(params) }))
export const getDetailAnggota = (id: string): Promise<AnggotaDetail> => unwrap(kd2.get(`/api/anggota/${id}`))

// ---------- Plafon ----------
export const getDaftarPlafon = (params: {
  search?: string; status?: string; limitMin?: number | null; limitMax?: number | null
}): Promise<Plafon[]> => unwrap(kd2.get('/api/plafon', { params: clean(params) }))
export const getDetailPlafon = (id: string): Promise<PlafonDetail> => unwrap(kd2.get(`/api/plafon/${id}`))
export const berikanPlafon = (body: { anggotaId: string; limitPlafon: number }): Promise<Plafon> =>
  unwrap(kd2.post('/api/plafon', body))
export const ubahLimitPlafon = (id: string, limitPlafon: number): Promise<Plafon> =>
  unwrap(kd2.put(`/api/plafon/${id}`, { limitPlafon }))
export const bekukanPlafon = (id: string, alasan: string): Promise<Plafon> =>
  unwrap(kd2.put(`/api/plafon/${id}/bekukan`, { alasan }))
export const aktifkanPlafon = (id: string): Promise<Plafon> => unwrap(kd2.put(`/api/plafon/${id}/aktifkan`))
export const tutupPlafon = (id: string): Promise<Plafon> => unwrap(kd2.delete(`/api/plafon/${id}/close`))

// ---------- Pengajuan ----------
export const getDaftarPengajuan = (params: {
  search?: string; status?: string; minNominal?: number | null; maxNominal?: number | null
}): Promise<Pengajuan[]> => unwrap(kd2.get('/api/pengajuan', { params: clean(params) }))
export const getDetailPengajuan = (id: string): Promise<PengajuanDetail> => unwrap(kd2.get(`/api/pengajuan/${id}`))
export const ajukanPinjaman = (body: {
  plafonId: string; nominalDiajukan: number; tenorBulan: number; tujuan: string
}): Promise<Pengajuan> => unwrap(kd2.post('/api/pengajuan', body))
export const setujuiPengajuan = (id: string, nominalDisetujui: number): Promise<Persetujuan> =>
  unwrap(kd2.post(`/api/pengajuan/${id}/approve`, { nominalDisetujui }))
export const tolakPengajuan = (id: string, alasanPenolakan: string): Promise<Pengajuan> =>
  unwrap(kd2.post(`/api/pengajuan/${id}/reject`, { alasanPenolakan }))
export const batalkanPengajuan = (id: string, alasanPembatalan: string): Promise<Pengajuan> =>
  unwrap(kd2.delete(`/api/pengajuan/${id}/cancel`, { data: { alasanPembatalan } }))
/** Dipanggil sambil pengguna mengetik, jadi error tidak dibuat pop-up; halaman menampilkannya di bawah form. */
export const getSimulasi = (nominal: number, tenor: number): Promise<Simulasi> =>
  unwrap(kd2.get('/api/simulasi-angsuran', { params: { nominal, tenor }, headers: { 'x-silent-error': '1' } }))

// ---------- Pinjaman, jadwal ----------
export const getDaftarPinjaman = (params: { search?: string; status?: string }): Promise<Pinjaman[]> =>
  unwrap(kd2.get('/api/pinjaman', { params: clean(params) }))
export const getDetailPinjaman = (id: string): Promise<PinjamanDetail> => unwrap(kd2.get(`/api/pinjaman/${id}`))
export const getJadwalPinjaman = (id: string): Promise<Jadwal[]> => unwrap(kd2.get(`/api/pinjaman/${id}/jadwal`))
export const getDetailJadwal = (id: string): Promise<JadwalDetail> => unwrap(kd2.get(`/api/jadwal/${id}`))
export const getJatuhTempo = (): Promise<AngsuranJatuhTempo[]> => unwrap(kd2.get('/api/angsuran/jatuh-tempo'))

// ---------- Pembayaran ----------
export const getRincianPelunasan = (pinjamanId: string): Promise<RincianPelunasan> =>
  unwrap(kd2.get(`/api/pinjaman/${pinjamanId}/pelunasan`))
export const bayarAngsuran = (pinjamanId: string, body: {
  jadwalAngsuranId: string; nominal: number; tanggalPembayaran: string; metode: string; referensi?: string
}): Promise<PembayaranResult> => unwrap(kd2.post(`/api/pinjaman/${pinjamanId}/payments/installment`, body))
export const lunasiPinjaman = (pinjamanId: string, body: {
  nominal: number; tanggalPembayaran: string; metode: string; referensi?: string
}): Promise<PembayaranResult> => unwrap(kd2.post(`/api/pinjaman/${pinjamanId}/payoff`, body))
export const getDaftarPembayaran = (params: {
  search?: string; jenis?: string; metode?: string; tanggalDari?: string; tanggalSampai?: string
}): Promise<Pembayaran[]> => unwrap(kd2.get('/api/pembayaran', { params: clean(params) }))
export const getDetailPembayaran = (id: string): Promise<PembayaranDetail> => unwrap(kd2.get(`/api/pembayaran/${id}`))

// ---------- Skema jasa ----------
export const getDaftarSkema = (aktif?: boolean): Promise<SkemaJasa[]> =>
  unwrap(kd2.get('/api/skema-jasa', { params: clean({ aktif }) }))
export const getSkema = (id: string): Promise<SkemaJasa> => unwrap(kd2.get(`/api/skema-jasa/${id}`))
export type SkemaJasaBody = { nama: string; tenorMin: number; tenorMax: number; jasaBasisPoin: number; dendaPerHari: number }
export const tambahSkema = (body: SkemaJasaBody): Promise<SkemaJasa> => unwrap(kd2.post('/api/skema-jasa', body))
export const ubahSkema = (id: string, body: SkemaJasaBody): Promise<SkemaJasa> =>
  unwrap(kd2.put(`/api/skema-jasa/${id}`, body))
export const nonaktifkanSkema = (id: string): Promise<SkemaJasa> => unwrap(kd2.delete(`/api/skema-jasa/${id}`))

// ---------- Denda ----------
export const getDaftarDenda = (params: { search?: string; status?: string }): Promise<Denda[]> =>
  unwrap(kd2.get('/api/denda', { params: clean(params) }))
export const hapusDenda = (id: string, alasanPenghapusan: string): Promise<Denda> =>
  unwrap(kd2.put(`/api/denda/${id}/hapus`, { alasanPenghapusan }))
