export type AnggotaSummary = {
  id: string
  nomorAnggota: string | null
  nama: string | null
  email: string | null
  telepon: string | null
  statusKeanggotaan: string | null
}

export type PlafonSummary = {
  id: string
  limitPlafon: number
  plafonTerpakai: number
  sisaPlafon: number
  status: string
}

export type Anggota = AnggotaSummary & { plafon: PlafonSummary | null }

export type Plafon = {
  id: string
  anggota: AnggotaSummary
  limitPlafon: number
  plafonTerpakai: number
  sisaPlafon: number
  status: string
  alasanPembekuan: string | null
  createdAt: string
  updatedAt: string
}

export type PlafonAksi = {
  ubah: boolean
  alasanTidakDapatDiubah: string | null
  tutup: boolean
  alasanTidakDapatDitutup: string | null
  bekukan: boolean
  aktifkan: boolean
}

export type Pengajuan = {
  id: string
  anggota: AnggotaSummary
  plafon: PlafonSummary
  tanggalPengajuan: string
  nominalDiajukan: number
  nominalDisetujui: number | null
  tenorBulan: number
  tujuan: string
  status: string
  tanggalPersetujuan: string | null
  alasanPenolakan: string | null
  alasanPembatalan: string | null
  diputuskanOleh: string | null
  createdAt: string
  updatedAt: string
}

export type Pinjaman = {
  id: string
  anggota: AnggotaSummary
  plafon: PlafonSummary
  nominalDiajukan: number
  nominalDisetujui: number
  tenorBulan: number
  tujuan: string
  tanggalPengajuan: string
  tanggalPersetujuan: string
  totalPokokTerbayar: number
  sisaPokok: number
  status: string
}

export type DendaJadwal = {
  id: string
  hariTerlambat: number
  nominal: number
  terbayar: number
  sisa: number
  status: string
  alasanPenghapusan: string | null
}

export type Jadwal = {
  id: string
  pinjamanId: string
  nomorAngsuran: number
  tanggalJatuhTempo: string
  pokokTerjadwal: number
  pokokTerbayar: number
  sisaPokokJadwal: number
  jasaTerjadwal: number
  jasaTerbayar: number
  sisaJasa: number
  totalTagihan: number
  status: string
  denda: DendaJadwal | null
}

export type Pembayaran = {
  id: string
  tanggalPembayaran: string
  pinjamanId: string
  anggota: AnggotaSummary | null
  jenis: string
  jadwalAngsuranId: string | null
  nomorAngsuran: number | null
  nominal: number
  porsiDenda: number
  porsiJasa: number
  porsiPokok: number
  metode: string
  referensi: string | null
  dicatatOleh: string | null
  createdAt: string
}

export type AngsuranJatuhTempo = {
  jadwalId: string
  pinjamanId: string
  namaAnggota: string | null
  nomorAnggota: string | null
  nomorAngsuran: number
  tanggalJatuhTempo: string
  hariKeterlambatan: number
  pokokTerjadwal: number
  pokokTerbayar: number
  sisaPokok: number
  status: string
}

export type Dashboard = {
  jumlahPlafonAktif: number
  totalLimitPlafonAktif: number
  totalPlafonTerpakai: number
  jumlahPengajuanDiajukan: number
  jumlahPinjamanBerjalan: number
  jumlahAngsuranJatuhTempo: number
  angsuranJatuhTempoTeratas: AngsuranJatuhTempo[]
}

export type AnggotaDetail = {
  anggota: Anggota
  riwayatPlafon: PlafonSummary[]
  pengajuan: Pengajuan[]
  pinjaman: Pinjaman[]
}

export type PlafonDetail = {
  plafon: Plafon
  pengajuanDiajukan: Pengajuan[]
  pinjamanBerjalan: Pinjaman[]
  aksiTersedia: PlafonAksi
}

export type PengajuanDetail = {
  pengajuan: Pengajuan
  aksiTersedia: { setujui: boolean; tolak: boolean; batalkan: boolean; lihatPinjaman: boolean }
}

/** Hasil POST /api/pengajuan/{id}/approve (PersetujuanResponse). */
export type Persetujuan = {
  pengajuan: Pengajuan
  plafon: PlafonSummary
  jadwalAngsuran: Jadwal[]
}

export type PinjamanDetail = {
  pinjaman: Pinjaman
  skemaJasa: { id: string; nama: string | null; jasaBasisPoin: number; dendaPerHari: number | null } | null
  ringkasan: {
    nominalDisetujui: number
    totalPokokTerbayar: number
    sisaPokok: number
    totalJasa: number
    totalJasaTerbayar: number
    sisaJasa: number
    totalDendaBerjalan: number
    jumlahAngsuran: number
    jumlahAngsuranLunas: number
    jumlahAngsuranJatuhTempo: number
  }
  jadwalAngsuran: Jadwal[]
  riwayatPembayaran: Pembayaran[]
  aksiTersedia: { bayarAngsuran: boolean; lunasi: boolean }
}

export type JadwalDetail = {
  jadwal: Jadwal
  anggota: AnggotaSummary | null
  pembayaran: Pembayaran[]
}

export type PembayaranDetail = {
  pembayaran: Pembayaran
  pinjaman: Pinjaman
  jadwal: Jadwal | null
  sisaPokokSetelahPembayaran: number
}

export type PembayaranResult = {
  pembayaran: Pembayaran
  jadwal: Jadwal | null
  statusPinjaman: string
  sisaPokokPinjaman: number
  plafon: PlafonSummary
}

export type RincianPelunasan = {
  pinjamanId: string
  jadwalBerjalanId: string | null
  nomorJadwalBerjalan: number | null
  sisaPokok: number
  sisaJasaJatuhTempo: number
  jasaJadwalBerjalan: number
  dendaBerjalan: number
  total: number
}

export type SkemaJasa = {
  id: string
  nama: string
  tenorMin: number
  tenorMax: number
  rentangTenor: string
  jasaBasisPoin: number
  jasaPersen: string
  dendaPerHari: number
  aktif: boolean
  createdAt: string
  updatedAt: string
}

export type Simulasi = {
  nominal: number
  tenorBulan: number
  skemaJasa: SkemaJasa
  totalPokok: number
  totalJasa: number
  totalBayar: number
  jadwal: { nomorAngsuran: number; tanggalPerkiraan: string; pokok: number; jasa: number; total: number }[]
}

export type Denda = {
  id: string
  jadwalAngsuranId: string
  nomorAngsuran: number
  tanggalJatuhTempo: string
  pinjamanId: string
  anggota: AnggotaSummary
  hariTerlambat: number
  nominal: number
  terbayar: number
  sisa: number
  status: string
  alasanPenghapusan: string | null
  updatedAt: string
}

export type Statistik = {
  period: string
  year: number
  items: { label: string; jumlahPinjaman: number; totalNominalDisetujui: number; totalPembayaran: number }[]
  totalPinjaman: number
  totalNominalDisetujui: number
  totalPembayaran: number
  komposisiStatus: { status: string; jumlah: number }[]
}
