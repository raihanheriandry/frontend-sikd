import axios, { type AxiosError } from 'axios'
import { showError, toAppError, TOKEN_KEY, type AppError } from './http'

const USER_KEY = 'sikopdes_user'

/** Normalkan VITE_KD1_URL / VITE_API_BASE_URL agar selalu berakhiran /api (baik ditulis dengan maupun tanpa /api). */
function normalizeKd1ApiBase(url: string | undefined): string {
  const raw = (url || 'http://localhost:8081').replace(/\/+$/, '')
  return raw.endsWith('/api') ? raw : `${raw}/api`
}

// Create Axios client with base URL pointing to backend KD1 (Port 8081)
const api = axios.create({
  baseURL: normalizeKd1ApiBase(import.meta.env.VITE_KD1_URL || import.meta.env.VITE_API_BASE_URL),
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request Interceptor: Otomatis menyematkan token JWT jika tersedia di localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// Response Interceptor: Menangani sesi kedaluwarsa (401) & pop-up error global (ErrorDialog)
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const appError = toAppError(error, 'Keanggotaan & Simpanan')
    ;(error as AxiosError & { appError?: AppError }).appError = appError

    const isLogin = String(error.config?.url ?? '').includes('/auth/login')
    if (appError.status === 401 && !isLogin && localStorage.getItem(TOKEN_KEY) !== 'dev-token') {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      if (window.location.pathname !== '/login') {
        const back = encodeURIComponent(window.location.pathname + window.location.search)
        window.location.replace(`/login?sessionExpired=true&redirect=${back}`)
      }
      return Promise.reject(error)
    }

    // Pemanggil boleh mematikan pop-up otomatis dengan header { 'x-silent-error': '1' }
    if (!error.config?.headers?.['x-silent-error']) {
      showError(appError)
    }

    return Promise.reject(error)
  },
)

export type Role = 'ADMIN' | 'PENGURUS' | 'KASIR' | 'PETUGAS_GUDANG' | 'ANGGOTA'

export interface BaseResponse<T> {
  status: number
  message: string
  timestamp: string
  data: T
}

export interface AkunResponse {
  id: string
  username: string
  nama: string
  role: Role
  anggotaId?: string | null
  geraiId?: string | null
  gudangId?: string | null
  isAktif: boolean
  createdAt: string
  updatedAt: string
}

export interface LoginResponse {
  token: string
  tokenType: string
  expiresIn: number
  user: AkunResponse
}

export interface CreateAkunRequest {
  username: string
  password: string
  nama: string
  role: Role
  anggotaId?: string
  geraiId?: string
  gudangId?: string
}

export interface UpdateAkunRequest {
  nama?: string
  password?: string
  isAktif?: boolean
  geraiId?: string
  gudangId?: string
}

export interface UpdatePasswordRequest {
  passwordLama: string
  passwordBaru: string
}

export interface SaldoSukarelaResponse {
  anggotaId: string
  totalSukarela: number
  totalPenarikan: number
  saldo: number
}

export interface UpdateSimpananRequest {
  nominal?: number
  tanggalSetor?: string
  periode?: string | null
  keterangan?: string | null
}

export interface Anggota {
  id: string
  nomorAnggota: string
  nama: string
  nik: string
  email: string
  telepon: string
  alamat: string
  tanggalDaftar: string
  tanggalAktivasi?: string | null
  statusKeanggotaan: string
  createdAt: string
  updatedAt: string
}

export interface Simpanan {
  id: string
  anggotaId: string
  nomorAnggota?: string
  namaAnggota?: string
  jenisSimpanan: 'POKOK' | 'WAJIB' | 'SUKARELA'
  nominal: number
  tanggalSetor: string
  periode?: string | null
  status?: string // 'AKTIF' | 'DIBATALKAN'
  keterangan?: string | null
  alasanPembatalan?: string | null
  dibatalkanPada?: string | null
  dibatalkanOleh?: string | null
  createdAt: string
  updatedAt: string
}

export interface RiwayatStatusAnggota {
  id: string
  anggotaId: string
  nomorAnggota?: string
  namaAnggota?: string
  pemeriksaanId?: string | null
  statusSebelumnya?: string | null
  statusBaru: string
  tanggalPerubahan: string
  alasan?: string | null
  diubahOleh: 'PENGURUS' | 'SISTEM'
  createdAt: string
  updatedAt: string
  pemeriksaan?: PemeriksaanKepatuhan | null
}

export interface PemeriksaanKepatuhan {
  id: string
  waktuEksekusi: string
  periodeAwal: string
  periodeAkhir: string
  jumlahDiperiksa?: number
  jumlahDinonaktifkan?: number
  createdAt?: string
  updatedAt?: string
  keterangan?: string
}

// Tutup Buku & SHU
export interface PeriodeTutupBuku {
  id: string
  tahun: number
  totalSHU: number
  persenJasaModal: number
  persenJasaUsaha: number
  status: 'DRAF' | 'DIHITUNG' | 'DITETAPKAN' | 'DIBAGIKAN'
  tanggalDitetapkan?: string | null
  sisaPembulatan?: number | null
  jumlahAnggotaPenerima?: number | null
  createdAt?: string
}

export interface AlokasiSHU {
  id: string
  anggotaId: string
  nomorAnggota: string
  namaAnggota: string
  statusAnggota: string
  totalSimpanan: number
  totalTransaksi: number
  shuJasaModal: number
  shuJasaUsaha: number
  totalSHU: number
  simpananId?: string | null
}

export interface DetailPeriodeResponse {
  id: string
  tahun: number
  totalSHU: number
  persenJasaModal: number
  persenJasaUsaha: number
  status: 'DRAF' | 'DIHITUNG' | 'DITETAPKAN' | 'DIBAGIKAN'
  tanggalDitetapkan?: string | null
  sisaPembulatan?: number | null
  totalJasaModalDibagikan?: number | null
  totalJasaUsahaDibagikan?: number | null
  totalSHUDibagikan?: number | null
  jumlahPenerima?: number | null
  alokasi: AlokasiSHU[]
}

export interface CreatePeriodeTutupBukuRequest {
  tahun: number
  totalSHU: number
  persenJasaModal: number
  persenJasaUsaha: number
}

export interface RiwayatSHUAnggota {
  id: string
  periodeId: string
  tahun: number
  totalSimpanan: number
  totalTransaksi: number
  shuJasaModal: number
  shuJasaUsaha: number
  totalSHU: number
  statusPeriode: string
  simpananId?: string | null
}

// Penarikan Simpanan
export interface Penarikan {
  id: string
  anggotaId: string
  nomorAnggota?: string
  namaAnggota?: string
  nominal: number
  tanggal: string
  sumber: 'MANUAL' | 'LAYANAN'
  referensiId?: string | null
  keterangan?: string | null
  status: 'BERHASIL' | 'DIBATALKAN'
  alasanBatal?: string | null
  createdAt?: string
}

export interface CreatePenarikanRequest {
  anggotaId: string
  nominal: number
  tanggal?: string
  keterangan?: string
}

export interface DetailAnggotaResponse extends Anggota {
  totalSimpananPokok: number
  totalSimpananWajib: number
  totalSimpananSukarela: number
  totalSimpanan: number
  listSimpanan: Simpanan[]
  listRiwayatStatus: RiwayatStatusAnggota[]
}

export interface DashboardStats {
  waitingVerificationCount: number
  waitingPokokCount: number
  activeCount: number
  frozenCount: number
  inactiveCount: number
  totalCurrentMonthSimpanan: number
}

export interface AnggotaKepatuhan {
  id: string
  nomorAnggota: string
  nama: string
  statusKeanggotaan: string
  tanggalAktivasi: string | null
  statusBayarPerPeriode: Record<string, boolean>
  hasilKepatuhan: 'PATUH' | 'MENUNGGAK' | 'BELUM_DIEVALUASI'
}

export interface KepatuhanData {
  bulanAcuan: string
  periodeEvaluasi: string[]
  ringkasanEksekusi: PemeriksaanKepatuhan[]
  daftarAnggota: AnggotaKepatuhan[]
}

export interface TrenSimpanan {
  label: string
  totalPokok: number
  totalWajib: number
  totalSukarela: number
  total: number
}

export interface StatistikData {
  tahun: number
  periodeType: string
  filterValue: string
  anggotaBaruCount: number
  anggotaByStatus: Record<string, number>
  totalSimpananByJenis: Record<string, number>
  trenSimpanan: TrenSimpanan[]
}

// API Service Methods
export const apiService = {
  // Autentikasi & Profil (PBI-FE-KD1-01 s.d. 04)
  login(payload: { username: string; password: string }) {
    return api.post<BaseResponse<LoginResponse>>('/auth/login', payload)
  },

  getMe() {
    return api.get<BaseResponse<AkunResponse>>('/auth/me')
  },

  updatePassword(payload: UpdatePasswordRequest) {
    return api.put<BaseResponse<null>>('/akun/me/password', payload)
  },

  // Manajemen Akun (PBI-FE-KD1-05 s.d. 07)
  getAllAkun(role?: string, isAktif?: boolean) {
    const params: Record<string, any> = {}
    if (role && role !== 'ALL') params.role = role
    if (isAktif !== undefined && isAktif !== null) params.isAktif = isAktif
    return api.get<BaseResponse<AkunResponse[]>>('/akun', { params })
  },

  getAkunById(id: string) {
    return api.get<BaseResponse<AkunResponse>>(`/akun/${id}`)
  },

  createAkun(payload: CreateAkunRequest) {
    return api.post<BaseResponse<AkunResponse>>('/akun', payload)
  },

  updateAkun(id: string, payload: UpdateAkunRequest) {
    return api.put<BaseResponse<AkunResponse>>(`/akun/${id}`, payload)
  },

  deleteAkun(id: string) {
    return api.delete<BaseResponse<null>>(`/akun/${id}`)
  },

  // Dashboard
  getDashboard() {
    return api.get<BaseResponse<DashboardStats>>('/dashboard')
  },

  // Anggota
  getAllAnggota(search?: string, status?: string) {
    const params: Record<string, string> = {}
    if (search) params.search = search
    if (status && status !== 'ALL') params.status = status
    return api.get<BaseResponse<Anggota[]>>('/anggota', { params })
  },

  getAnggotaById(id: string) {
    return api.get<BaseResponse<DetailAnggotaResponse>>(`/anggota/${id}`)
  },

  createAnggota(payload: {
    nama: string
    nik: string
    email: string
    telepon: string
    alamat: string
  }) {
    return api.post<BaseResponse<Anggota>>('/anggota', payload)
  },

  updateAnggota(
    id: string,
    payload: { nama: string; email: string; telepon: string; alamat: string },
  ) {
    return api.put<BaseResponse<Anggota>>(`/anggota/${id}`, payload)
  },

  verifikasiAnggota(id: string, action: 'VERIFIKASI' | 'TOLAK', alasan?: string) {
    if (action === 'TOLAK') {
      return api.post<BaseResponse<Anggota>>(`/anggota/${id}/tolak`, { alasan: alasan || '' })
    }
    return api.post<BaseResponse<Anggota>>(`/anggota/${id}/verifikasi`, { action, alasan })
  },

  tolakAnggota(id: string, alasan: string) {
    return api.post<BaseResponse<Anggota>>(`/anggota/${id}/tolak`, { alasan })
  },

  keluarAnggota(id: string, alasan: string) {
    return api.delete<BaseResponse<Anggota>>(`/anggota/${id}/keluar`, { data: { alasan } })
  },

  updateStatusAnggota(id: string, status: 'DIBEKUKAN' | 'AKTIF', alasan?: string) {
    return api.put<BaseResponse<Anggota>>(`/anggota/${id}/status`, { status, alasan })
  },

  getSaldoSukarela(id: string) {
    return api.get<BaseResponse<SaldoSukarelaResponse>>(`/anggota/${id}/saldo-sukarela`)
  },

  // Simpanan
  getAllSimpanan(
    search?: string,
    jenis?: string,
    periode?: string,
    nominalMin?: number,
    nominalMax?: number,
    status?: string,
  ) {
    const params: Record<string, any> = {}
    if (search) params.search = search
    if (jenis && jenis !== 'ALL') params.jenis = jenis
    if (periode) params.periode = periode
    if (status && status !== 'ALL') params.status = status
    if (nominalMin !== undefined && nominalMin !== null && nominalMin !== 0)
      params.nominalMin = nominalMin
    if (nominalMax !== undefined && nominalMax !== null && nominalMax !== 0)
      params.nominalMax = nominalMax
    return api.get<BaseResponse<Simpanan[]>>('/simpanan', { params })
  },

  getSimpananById(id: string) {
    return api.get<BaseResponse<Simpanan>>(`/simpanan/${id}`)
  },

  createSimpananPokok(payload: { anggotaId: string; nominal: number; tanggalSetor: string }) {
    return api.post<BaseResponse<Simpanan>>('/simpanan/pokok', payload)
  },

  createSimpanan(payload: {
    anggotaId: string
    jenisSimpanan: 'WAJIB' | 'SUKARELA'
    nominal: number
    tanggalSetor: string
    periode?: string | null
  }) {
    return api.post<BaseResponse<Simpanan>>('/simpanan', payload)
  },

  updateSimpanan(id: string, payload: UpdateSimpananRequest) {
    return api.put<BaseResponse<Simpanan>>(`/simpanan/${id}`, payload)
  },

  batalSimpanan(id: string, alasan: string) {
    return api.delete<BaseResponse<Simpanan>>(`/simpanan/${id}`, {
      data: { alasan, alasanPembatalan: alasan },
    })
  },

  // Riwayat Status
  getAllRiwayat(search?: string, statusBaru?: string, startDate?: string, endDate?: string) {
    const params: Record<string, string> = {}
    if (search) params.search = search
    if (statusBaru && statusBaru !== 'ALL') params.statusBaru = statusBaru
    if (startDate) params.startDate = startDate
    if (endDate) params.endDate = endDate
    return api.get<BaseResponse<RiwayatStatusAnggota[]>>('/riwayat-status', { params })
  },

  getRiwayatById(id: string) {
    return api.get<BaseResponse<RiwayatStatusAnggota>>(`/riwayat-status/${id}`)
  },

  // Kepatuhan
  getKepatuhan(bulanAcuan?: string) {
    const params: Record<string, string> = {}
    if (bulanAcuan) params.bulanAcuan = bulanAcuan
    return api.get<BaseResponse<KepatuhanData>>('/simpanan/kepatuhan', { params })
  },

  triggerKepatuhanJob() {
    return api.post<BaseResponse<PemeriksaanKepatuhan>>('/simpanan/kepatuhan/trigger')
  },

  // Statistik
  getStatistik(tahun?: number, periodeType?: string, filterValue?: string) {
    const params: Record<string, any> = {}
    if (tahun) params.tahun = tahun
    if (periodeType) params.periodeType = periodeType
    if (filterValue) params.filterValue = filterValue
    return api.get<BaseResponse<StatistikData>>('/statistik', { params })
  },
  // Tutup Buku & SHU
  getAllPeriodeTutupBuku() {
    return api.get<BaseResponse<PeriodeTutupBuku[]>>('/tutup-buku')
  },

  getPeriodeTutupBukuById(
    id: string,
    params?: { search?: string; sortBy?: string; sortDir?: string },
  ) {
    return api.get<BaseResponse<DetailPeriodeResponse>>(`/tutup-buku/${id}`, { params })
  },

  createPeriodeTutupBuku(payload: CreatePeriodeTutupBukuRequest) {
    return api.post<BaseResponse<PeriodeTutupBuku>>('/tutup-buku', payload)
  },

  deletePeriodeTutupBuku(id: string) {
    return api.delete<BaseResponse<void>>(`/tutup-buku/${id}`)
  },

  hitungSHU(id: string) {
    return api.post<BaseResponse<DetailPeriodeResponse>>(`/tutup-buku/${id}/hitung`)
  },

  tetapkanSHU(id: string) {
    return api.put<BaseResponse<PeriodeTutupBuku>>(`/tutup-buku/${id}/tetapkan`)
  },

  bagikanSHU(id: string) {
    return api.post<BaseResponse<PeriodeTutupBuku>>(`/tutup-buku/${id}/bagikan`)
  },

  getRiwayatSHUAnggota(anggotaId: string) {
    return api.get<BaseResponse<RiwayatSHUAnggota[]>>(`/tutup-buku/anggota/${anggotaId}`)
  },

  // Penarikan Simpanan
  getAllPenarikan(params?: {
    sumber?: string
    status?: string
    tanggalMulai?: string
    tanggalSelesai?: string
    search?: string
    anggotaId?: string
  }) {
    const query: Record<string, string> = {}
    if (params?.sumber && params.sumber !== 'ALL') query.sumber = params.sumber
    if (params?.status && params.status !== 'ALL') query.status = params.status
    if (params?.tanggalMulai) query.tanggalMulai = params.tanggalMulai
    if (params?.tanggalSelesai) query.tanggalSelesai = params.tanggalSelesai
    if (params?.search) query.search = params.search
    if (params?.anggotaId) query.anggotaId = params.anggotaId
    return api.get<BaseResponse<Penarikan[]>>('/penarikan', { params: query })
  },

  createPenarikan(payload: CreatePenarikanRequest) {
    return api.post<BaseResponse<Penarikan>>('/penarikan', payload)
  },
}

export default api

