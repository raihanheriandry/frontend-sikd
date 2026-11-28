import { nextTick, ref, watch, type Ref, type WatchSource } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showError, type AppError } from '@/services/http'
import { useToast } from '@/composables/useToast'

/** Perubahan query yang menunggu ditulis; digabung per tick supaya reset beberapa filter sekaligus tidak saling menimpa. */
let pendingQuery: Record<string, string | undefined> | null = null

/** Nilai filter yang tersimpan di URL query (?status=AKTIF), supaya filter tidak hilang saat kembali/berbagi link. */
export function useQueryRef(key: string, initial = ''): Ref<string> {
  const route = useRoute()
  const router = useRouter()
  const q = route.query[key]
  const value = ref(typeof q === 'string' ? q : initial)
  watch(value, (v) => {
    if (!pendingQuery) {
      pendingQuery = {}
      nextTick(() => {
        const perubahan = pendingQuery ?? {}
        pendingQuery = null
        router.replace({ query: { ...route.query, ...perubahan } })
      })
    }
    pendingQuery[key] = v || undefined
  })
  return value
}

/** Setelah validasi gagal: pindahkan fokus ke field pertama yang salah. */
export function fokusFieldSalah(): void {
  nextTick(() => {
    document.querySelector<HTMLElement>('.ds-field.is-invalid input, .ds-field.is-invalid select, .ds-field.is-invalid textarea')?.focus()
  })
}


export function useAsync<T>(loader: () => Promise<T>, initial: T) {
  const data = ref(initial) as Ref<T>
  const loading = ref(false)
  const error = ref('')

  async function load(): Promise<void> {
    loading.value = true
    error.value = ''
    try {
      data.value = await loader()
    } catch (e) {
      error.value = (e as Partial<AppError>)?.pesan ?? 'Data gagal dimuat.'
    } finally {
      loading.value = false
    }
  }

  return { data, loading, error, load }
}

/** Pesan peringatan dari halaman sendiri (bukan dari API), tampil sebagai pop-up yang sama. */
export function peringatan(pesan: string, judul = 'Tidak dapat dilanjutkan'): void {
  showError({ status: 0, judul, pesan })
}

/** Notifikasi berhasil (toast). */
export function berhasil(judul: string, teks?: string): void {
  useToast().success(judul, teks)
}

/** Menjalankan fn setelah input berhenti berubah selama delay ms (untuk filter pencarian). */
export function useDebouncedWatch(sources: WatchSource[], fn: () => void, delay = 400): void {
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(sources, () => {
    clearTimeout(timer)
    timer = setTimeout(fn, delay)
  })
}

/** Angka dari input number: '' atau NaN menjadi null. */
export function toNumberOrNull(value: number | string | null | undefined): number | null {
  if (value === '' || value === null || value === undefined) return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

/** Tanggal hari ini dalam format YYYY-MM-DD (zona waktu lokal browser). */
export function hariIni(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** "POTONG_SIMPANAN" -> "Potong Simpanan". Untuk kode yang bukan status (jenis, metode, periode). */
export function labelKode(value: string | null | undefined): string {
  if (!value) return '-'
  return value
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

/** Pembagian pembayaran angsuran: denda -> jasa -> pokok (sama dengan aturan back end PBI-BE-KD2-25). */
export function alokasiPembayaran(nominal: number, sisaDenda: number, sisaJasa: number, sisaPokok: number) {
  const porsiDenda = Math.min(nominal, sisaDenda)
  const sisa = nominal - porsiDenda
  const porsiJasa = Math.min(sisa, sisaJasa)
  return { porsiDenda, porsiJasa, porsiPokok: Math.min(sisa - porsiJasa, sisaPokok) }
}

/** Pilihan metode pembayaran. */
export const METODE_PEMBAYARAN = ['Tunai', 'Transfer Bank', 'QRIS', 'Potong Simpanan'] as const

export function labelMetode(value: string | null | undefined): string {
  if (!value) return '-'
  const kunci = value.replace(/_/g, ' ').trim().toLowerCase()
  return METODE_PEMBAYARAN.find((m) => m.toLowerCase() === kunci) ?? labelKode(value)
}

/** Pilihan metode untuk kartu pilihan (ds-choice) di form pembayaran. Ikon dari AppIcon. */
export const METODE_PILIHAN: { value: (typeof METODE_PEMBAYARAN)[number]; icon: string; desc: string }[] = [
  { value: 'Tunai', icon: 'money', desc: 'Dibayar langsung di kantor koperasi' },
  { value: 'Transfer Bank', icon: 'bank', desc: 'Transfer ke rekening koperasi' },
  { value: 'QRIS', icon: 'wallet', desc: 'Pindai kode QR koperasi' },
  { value: 'Potong Simpanan', icon: 'hand-coins', desc: 'Dipotong dari simpanan sukarela' },
]
