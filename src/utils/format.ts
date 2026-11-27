/* =====================================================================
   SIKopDes Merah Biru — Format angka & tanggal (Tahap 5)
   File: src/utils/format.ts
   SATU-SATUNYA tempat memformat Rupiah dan tanggal. Jangan memakai
   toLocaleString / Intl langsung di komponen.
   ===================================================================== */

const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

/** 1250000 -> "Rp1.250.000" ; -38500 -> "-Rp38.500" ; null -> "-" */
export function rupiah(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || Number.isNaN(nilai)) return '-'
  const bulat = Math.round(nilai)
  return (bulat < 0 ? '-' : '') + 'Rp' + angka.format(Math.abs(bulat))
}

/** Versi ringkas untuk kartu statistik: 1284500000 -> "Rp1,28 M", 38600000 -> "Rp38,6 jt" */
export function rupiahRingkas(nilai: number): string {
  const abs = Math.abs(nilai)
  const tanda = nilai < 0 ? '-' : ''
  const satu = (v: number, d: number) => v.toFixed(d).replace(/\.?0+$/, '').replace('.', ',')
  if (abs >= 1e12) return `${tanda}Rp${satu(abs / 1e12, 2)} T`
  if (abs >= 1e9) return `${tanda}Rp${satu(abs / 1e9, 2)} M`
  if (abs >= 1e6) return `${tanda}Rp${satu(abs / 1e6, 1)} jt`
  return rupiah(nilai)
}

/** Angka biasa dengan pemisah ribuan titik: 1240 -> "1.240" */
export function angkaId(nilai: number): string {
  return angka.format(nilai)
}

/** Persen dengan koma desimal: 0.4512 -> "45,1%" */
export function persen(rasio: number, desimal = 1): string {
  return (rasio * 100).toFixed(desimal).replace('.', ',') + '%'
}

/** "Rp1.250.000" / "1.250.000" / "1250000" -> 1250000. Untuk input MoneyInput. */
export function parseRupiah(teks: string): number {
  const digit = teks.replace(/[^\d-]/g, '')
  return digit ? parseInt(digit, 10) : 0
}

function keDate(v: string | Date): Date {
  return v instanceof Date ? v : new Date(v)
}

/** "2026-11-26" -> "26 November 2026" (dokumen, detail) */
export function tanggal(v: string | Date | null | undefined): string {
  if (!v) return '-'
  const d = keDate(v)
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`
}

/** "2026-11-26" -> "26 Nov 2026" (tabel, kartu) */
export function tanggalPendek(v: string | Date | null | undefined): string {
  if (!v) return '-'
  const d = keDate(v)
  return `${d.getDate()} ${BULAN_PENDEK[d.getMonth()]} ${d.getFullYear()}`
}

/** "2026-11-26T09:12:00+07:00" -> "26 Nov 2026, 09.12 WIB" */
export function tanggalWaktu(v: string | Date | null | undefined): string {
  if (!v) return '-'
  const d = keDate(v)
  const jj = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${tanggalPendek(d)}, ${jj}.${mm} WIB`
}

/** "2026-11" atau Date -> "November 2026" (periode simpanan, tagihan) */
export function periode(v: string | Date): string {
  const d = typeof v === 'string' && /^\d{4}-\d{2}$/.test(v) ? new Date(`${v}-01`) : keDate(v)
  return `${BULAN[d.getMonth()]} ${d.getFullYear()}`
}
