/* =====================================================================
   SIKopDes Merah Biru â€” Klien HTTP bersama (Tahap 5)
   File: src/services/http.ts
   - Menempelkan JWT ke setiap request.
   - Mengubah SEMUA error menjadi pesan yang dimengerti pengguna lalu
     menampilkannya sebagai pop-up (ErrorDialog). Halaman tidak perlu
     menampilkan error sendiri dan TIDAK BOLEH mengosongkan form.
   - 401: logout dan arahkan ke login dengan pesan "Sesi berakhir, silakan login kembali"
     (PBI-FE-KD1-02). Kecuali request login itu sendiri: pesan dari API ditampilkan.
   - 503: judul berisi nama layanan, isi memakai pesan dari API bila ada.
   - Spesifikasi: FE memanggil KELIMA service LANGSUNG (tanpa gateway). Karena itu
     ada satu klien per service: api.kd1 ... api.kd5, base URL dari .env
     (VITE_KD1_URL ... VITE_KD5_URL).
   ===================================================================== */
import axios, { AxiosError, type AxiosInstance } from 'axios'
import { reactive } from 'vue'

/** Nama layanan per klien, untuk judul pesan 503 yang jelas. */
export type ServiceKey = 'kd1' | 'kd2' | 'kd3' | 'kd4' | 'kd5'
const LAYANAN: Record<ServiceKey, string> = {
  kd1: 'Keanggotaan & Simpanan',
  kd2: 'Simpan Pinjam',
  kd3: 'Gerai & Persediaan',
  kd4: 'Gudang & Logistik',
  kd5: 'Tagihan & Piutang',
}

export interface AppError {
  status: number
  judul: string
  pesan: string
  /** untuk log developer saja; tidak ditampilkan ke pengguna */
  kode?: string
  traceId?: string
  layanan?: string
  /** field -> pesan, untuk ditandai merah di form */
  fieldErrors?: Record<string, string>
}

/* ---------- State pop-up error global (dipakai komponen ErrorDialog) ---------- */
export const errorDialog = reactive<{ open: boolean; error: AppError | null; retry: (() => void) | null }>({
  open: false,
  error: null,
  retry: null,
})

export function showError(error: AppError, retry?: () => void): void {
  errorDialog.error = error
  errorDialog.retry = retry ?? null
  errorDialog.open = true
}

/** Ubah error Axios menjadi AppError berbahasa Indonesia */
export function toAppError(err: unknown, layanan = 'yang dibutuhkan'): AppError {
  if (!axios.isAxiosError(err)) {
    return { status: 0, judul: 'Terjadi kesalahan', pesan: 'Terjadi kesalahan tak terduga. Coba lagi beberapa saat lagi.' }
  }
  const e = err as AxiosError<{ message?: string; code?: string; traceId?: string; errors?: Record<string, string> }>
  const status = e.response?.status ?? 0
  const data = e.response?.data
  const apiMsg = data?.message
  const base = { status, kode: data?.code, traceId: data?.traceId ?? e.response?.headers?.['x-trace-id'], layanan }

  if (status === 0) return { ...base, judul: 'Tidak ada koneksi', pesan: 'Periksa koneksi internet kamu, lalu coba lagi. Data yang sudah diisi tidak hilang.' }
  if (status === 503 || status === 502 || status === 504)
    return { ...base, judul: `Layanan ${layanan} sedang tidak tersedia`, pesan: (apiMsg ? apiMsg + ' ' : '') + 'Bagian lain aplikasi tetap bisa dipakai dan data yang kamu isi tidak hilang. Coba lagi beberapa menit lagi.' }
  if (status === 401) return { ...base, judul: 'Gagal masuk', pesan: apiMsg ?? 'Username atau password salah.' }
  if (status === 403) return { ...base, judul: 'Tidak diizinkan', pesan: apiMsg ?? 'Akun kamu tidak punya akses untuk tindakan ini.' }
  if (status === 404) return { ...base, judul: 'Data tidak ditemukan', pesan: apiMsg ?? 'Data mungkin sudah dihapus atau dipindahkan.' }
  if (status === 400 || status === 409 || status === 422)
    return { ...base, judul: 'Data belum bisa disimpan', pesan: (apiMsg ?? 'Periksa kembali isian kamu.') + ' Isian kamu masih tersimpan.', fieldErrors: data?.errors }
  return { ...base, judul: 'Terjadi kesalahan di server', pesan: 'Coba lagi beberapa saat lagi. Jika masih gagal, hubungi admin koperasi.' }
}

/* ---------- Klien Axios per service ---------- */
/** Sama dengan kunci yang dipakai src/stores/auth.ts dan src/services/api.ts (KD1) */
export const TOKEN_KEY = 'sikopdes_token'
const USER_KEY = 'sikopdes_user'

/** .env boleh ditulis dengan atau tanpa akhiran /api (http://localhost:8082 atau http://localhost:8082/api).
 *  Base URL selalu dinormalkan TANPA /api, jadi pemanggilan selalu ditulis lengkap: api.kd2.get('/api/pinjaman'). */
function baseOf(url: string | undefined, fallback: string): string {
  return (url || fallback).replace(/\/+$/, '').replace(/\/api$/, '')
}

function createClient(key: ServiceKey, baseURL: string): AxiosInstance {
  const client = axios.create({ baseURL, timeout: 20000 })

  client.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })

  client.interceptors.response.use(
    (res) => res,
    (err) => {
      const appError = toAppError(err, LAYANAN[key])
      if (import.meta.env.DEV) console.error('[http]', key, appError.status, appError.kode, appError.traceId, err)

      const isLogin = String(err.config?.url ?? '').includes('/api/auth/login')
      if (appError.status === 401 && !isLogin && localStorage.getItem(TOKEN_KEY) !== 'dev-token') {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(USER_KEY)
        // Sama dengan perilaku src/services/api.ts (KD1): LoginView menampilkan pesan sesi berakhir
        const back = encodeURIComponent(window.location.pathname + window.location.search)
        window.location.replace(`/login?sessionExpired=true&redirect=${back}`)
        return Promise.reject(appError)
      }
      // Request boleh mematikan pop-up otomatis: api.kd2.get(url, { headers: { 'x-silent-error': '1' } })
      if (!err.config?.headers?.['x-silent-error']) showError(appError)
      return Promise.reject(appError)
    },
  )
  return client
}

const env = import.meta.env
/** Pakai: api.kd2.get('/api/pinjaman'). Satu klien per service (port 8081-8085 saat lokal).
 *  KD1 tetap boleh memakai apiService di src/services/api.ts yang sudah ada. */
export const api: Record<ServiceKey, AxiosInstance> = {
  kd1: createClient('kd1', baseOf(env.VITE_KD1_URL, 'http://localhost:8081')),
  kd2: createClient('kd2', baseOf(env.VITE_KD2_URL, 'http://localhost:8082')),
  kd3: createClient('kd3', baseOf(env.VITE_KD3_URL, 'http://localhost:8083')),
  kd4: createClient('kd4', baseOf(env.VITE_KD4_URL, 'http://localhost:8084')),
  kd5: createClient('kd5', baseOf(env.VITE_KD5_URL, 'http://localhost:8085')),
}

