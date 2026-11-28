import { jsPDF } from 'jspdf'
import { rupiah, tanggalWaktu } from '@/utils/format'
import { labelKode, labelMetode } from './composables'
import type { PembayaranDetail } from './types'

/**
 * PBI-FE-KD2-12 Bukti pembayaran dibuat di browser dengan jsPDF (tanpa endpoint tambahan).
 * Nama berkas: Bukti-{id}.pdf
 */
export function unduhBuktiPembayaran(d: PembayaranDetail): void {
  const b = d.pembayaran
  const doc = new jsPDF({ unit: 'mm', format: 'a5' })
  const kiri = 14
  let y = 18

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('Bukti Pembayaran Pinjaman', kiri, y)
  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text('SIKopDes - Simpan Pinjam', kiri, y)
  y += 4
  doc.line(kiri, y, 134, y)
  y += 8

  const baris: [string, string][] = [
    ['ID Pembayaran', b.id],
    ['Nama Anggota', d.pinjaman.anggota.nama ?? d.pinjaman.anggota.id],
    ['ID Pinjaman', b.pinjamanId],
    ['Jenis', labelKode(b.jenis)],
    ['Angsuran Ke', b.nomorAngsuran == null ? '-' : String(b.nomorAngsuran)],
    ['Nominal', rupiah(b.nominal)],
    ['  Porsi Denda', rupiah(b.porsiDenda)],
    ['  Porsi Jasa', rupiah(b.porsiJasa)],
    ['  Porsi Pokok', rupiah(b.porsiPokok)],
    ['Metode', labelMetode(b.metode)],
    ['Referensi', b.referensi ?? '-'],
    ['Tanggal', tanggalWaktu(b.tanggalPembayaran)],
    ['Sisa Pokok Setelah Pembayaran', rupiah(d.sisaPokokSetelahPembayaran)],
  ]
  doc.setFontSize(10)
  for (const [label, nilai] of baris) {
    doc.text(label, kiri, y)
    doc.text(nilai, 134, y, { align: 'right' })
    y += 7
  }
  y += 4
  doc.line(kiri, y, 134, y)
  y += 6
  doc.setFontSize(8)
  doc.text(`Dicatat oleh: ${b.dicatatOleh ?? '-'}`, kiri, y)
  doc.save(`Bukti-${b.id}.pdf`)
}
