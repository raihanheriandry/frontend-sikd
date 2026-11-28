/* =====================================================================
   SIKopDes Merah Biru — Pemetaan status lintas modul
   File: src/design-system/status.ts
   Aturan: status dengan MAKNA sama = tone sama, di modul mana pun.
   Kalau backend menambah kode baru, daftarkan di sini (satu PR, satu file),
   jangan menentukan warna badge di dalam halaman.
   ===================================================================== */

export type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'frozen' | 'neutral'

export interface StatusMeta {
  /** Label manusiawi (Title Case). Badge menampilkannya UPPERCASE lewat CSS. */
  label: string
  tone: StatusTone
}

/**
 * Makna tiap tone:
 * - success : selesai/sah/berjalan normal       (hijau)
 * - info    : sedang diproses, belum final       (biru)
 * - warning : butuh perhatian/tindakan segera    (kuning)
 * - danger  : gagal, ditolak, terlambat, berisiko (merah)
 * - frozen  : dibekukan/ditangguhkan sementara   (ungu)
 * - neutral : tidak aktif, dibatalkan, draf, arsip (abu)
 */
export const STATUS_MAP: Record<string, StatusMeta> = {
  // success
  AKTIF: { label: 'Aktif', tone: 'success' },
  TERVERIFIKASI: { label: 'Terverifikasi', tone: 'success' },
  DISETUJUI: { label: 'Disetujui', tone: 'success' },
  LUNAS: { label: 'Lunas', tone: 'success' },
  DIBAYAR: { label: 'Dibayar', tone: 'success' },
  SELESAI: { label: 'Selesai', tone: 'success' },
  DITERIMA: { label: 'Diterima', tone: 'success' },
  TERKIRIM: { label: 'Terkirim', tone: 'success' },
  TERSEDIA: { label: 'Tersedia', tone: 'success' },
  FINAL: { label: 'Final', tone: 'success' },
  PATUH: { label: 'Patuh', tone: 'success' },
  DIBAGIKAN: { label: 'Dibagikan', tone: 'success' },
  BERHASIL: { label: 'Berhasil', tone: 'success' },

  // info
  DIPROSES: { label: 'Diproses', tone: 'info' },
  DITERBITKAN: { label: 'Diterbitkan', tone: 'info' },
  BERJALAN: { label: 'Berjalan', tone: 'info' },
  DIKEMAS: { label: 'Dikemas', tone: 'info' },
  DIKIRIM: { label: 'Dikirim', tone: 'info' },
  DALAM_PERJALANAN: { label: 'Dalam Perjalanan', tone: 'info' },
  DIJADWALKAN: { label: 'Dijadwalkan', tone: 'info' },
  DIBUKA: { label: 'Dibuka', tone: 'info' },
  DIHITUNG: { label: 'Dihitung', tone: 'info' },
  DITETAPKAN: { label: 'Ditetapkan', tone: 'info' },

  // warning
  MENUNGGU_VERIFIKASI: { label: 'Menunggu Verifikasi', tone: 'warning' },
  MENUNGGU_SETORAN_POKOK: { label: 'Menunggu Setoran Pokok', tone: 'warning' },
  MENUNGGU_PERSETUJUAN: { label: 'Menunggu Persetujuan', tone: 'warning' },
  MENUNGGU_PEMBAYARAN: { label: 'Menunggu Pembayaran', tone: 'warning' },
  DIAJUKAN: { label: 'Diajukan', tone: 'warning' }, // kuning supaya beda dari Berjalan (biru)
  DIBAYAR_SEBAGIAN: { label: 'Dibayar Sebagian', tone: 'warning' },
  STOK_MENIPIS: { label: 'Stok Menipis', tone: 'warning' },
  TERTUNDA: { label: 'Tertunda', tone: 'warning' },

  // danger
  DITOLAK: { label: 'Ditolak', tone: 'danger' },
  TERLAMBAT: { label: 'Terlambat', tone: 'danger' },
  JATUH_TEMPO: { label: 'Jatuh Tempo', tone: 'danger' },
  MENUNGGAK: { label: 'Menunggak', tone: 'danger' },
  GAGAL: { label: 'Gagal', tone: 'danger' },
  DIKELUARKAN: { label: 'Dikeluarkan', tone: 'danger' },
  STOK_HABIS: { label: 'Stok Habis', tone: 'danger' },

  // frozen
  DIBEKUKAN: { label: 'Dibekukan', tone: 'frozen' },
  DITANGGUHKAN: { label: 'Ditangguhkan', tone: 'frozen' },

  // neutral
  DRAF: { label: 'Draf', tone: 'neutral' },
  DIBATALKAN: { label: 'Dibatalkan', tone: 'neutral' },
  BATAL: { label: 'Dibatalkan', tone: 'neutral' },
  DITUTUP: { label: 'Ditutup', tone: 'neutral' },
  NONAKTIF: { label: 'Nonaktif', tone: 'neutral' },
  KELUAR: { label: 'Keluar', tone: 'neutral' },
  KEDALUWARSA: { label: 'Kedaluwarsa', tone: 'neutral' },
  BELUM_DIEVALUASI: { label: 'Belum Dievaluasi', tone: 'neutral' },
  BELUM_DIBAYAR: { label: 'Belum Dibayar', tone: 'neutral' },
  DIHAPUS: { label: 'Dihapus', tone: 'neutral' },
}

/** Ubah KODE_STATUS menjadi "Kode Status" untuk kode yang belum terdaftar. */
function humanize(code: string): string {
  return code
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

/** Ambil label + tone untuk kode status dari API. Tidak pernah melempar error. */
export function getStatusMeta(code: string | null | undefined): StatusMeta {
  if (!code) return { label: '-', tone: 'neutral' }
  const key = code.trim().toUpperCase()
  const hit = STATUS_MAP[key]
  if (hit) return hit
  if (import.meta.env.DEV) {
    console.warn(`[status] Kode "${key}" belum terdaftar di STATUS_MAP, ditampilkan sebagai netral.`)
  }
  return { label: humanize(key), tone: 'neutral' }
}
