import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { alokasiPembayaran, labelKode, labelMetode, toNumberOrNull } from '../modules/kd2/composables'
import kd2Routes from '../router/routes/kd2'
import kd2Menu from '../config/menu/kd2'
import type { PlafonDetail } from '../modules/kd2/types'

vi.mock('@/modules/kd2/api', () => ({
  getDetailPlafon: vi.fn(),
  bekukanPlafon: vi.fn(),
  aktifkanPlafon: vi.fn(),
  tutupPlafon: vi.fn(),
}))
const api = await import('@/modules/kd2/api')
const PlafonDetailPage = (await import('../modules/kd2/pages/PlafonDetailPage.vue')).default

describe('KD2 alokasi pembayaran (denda -> jasa -> pokok)', () => {
  it('membagi angsuran contoh berkas tugas tanpa denda: jasa Rp15.000 lalu pokok Rp348.333', () => {
    expect(alokasiPembayaran(363_333, 0, 15_000, 348_333)).toEqual({ porsiDenda: 0, porsiJasa: 15_000, porsiPokok: 348_333 })
  })

  it('melunasi denda lebih dulu, lalu jasa, sisanya ke pokok', () => {
    const porsi = alokasiPembayaran(100_000, 5_000, 15_000, 348_333)
    expect(porsi).toEqual({ porsiDenda: 5_000, porsiJasa: 15_000, porsiPokok: 80_000 })
    expect(porsi.porsiDenda + porsi.porsiJasa + porsi.porsiPokok).toBe(100_000)
  })

  it('pembayaran kecil hanya menutup sebagian denda', () => {
    expect(alokasiPembayaran(3_000, 5_000, 15_000, 348_333)).toEqual({ porsiDenda: 3_000, porsiJasa: 0, porsiPokok: 0 })
  })

  it('porsi pokok tidak melebihi sisa pokok jadwal', () => {
    expect(alokasiPembayaran(500_000, 0, 15_000, 348_333).porsiPokok).toBe(348_333)
  })
})

describe('KD2 helper tampilan', () => {
  it('labelKode mengubah kode UPPER_SNAKE_CASE menjadi teks', () => {
    expect(labelKode('PELUNASAN')).toBe('Pelunasan')
    expect(labelKode('POTONG_SIMPANAN')).toBe('Potong Simpanan')
    expect(labelKode(null)).toBe('-')
  })

  it('labelMetode memakai ejaan baku untuk metode yang dikenal, termasuk data seed "TUNAI"', () => {
    expect(labelMetode('TUNAI')).toBe('Tunai')
    expect(labelMetode('Tunai')).toBe('Tunai')
    expect(labelMetode('QRIS')).toBe('QRIS')
    expect(labelMetode('TRANSFER_BANK')).toBe('Transfer Bank')
    expect(labelMetode('Potong Simpanan')).toBe('Potong Simpanan')
    expect(labelMetode('GIRO')).toBe('Giro')
    expect(labelMetode(undefined)).toBe('-')
  })

  it('toNumberOrNull mengubah isian kosong atau tidak valid menjadi null', () => {
    expect(toNumberOrNull('')).toBeNull()
    expect(toNumberOrNull(null)).toBeNull()
    expect(toNumberOrNull('abc')).toBeNull()
    expect(toNumberOrNull('1500000')).toBe(1_500_000)
  })
})

describe('KD2 pembatasan role rute dan menu (sama dengan @PreAuthorize KD2-BE)', () => {
  const PENGELOLA = ['ADMIN', 'PENGURUS']
  const SEMUA = ['ADMIN', 'PENGURUS', 'ANGGOTA']
  const harapan: Record<string, string[]> = {
    'kd2.beranda.home': PENGELOLA,
    'kd2.anggota.list': PENGELOLA,
    'kd2.anggota.detail': SEMUA,
    'kd2.plafon.list': SEMUA,
    'kd2.plafon.create': PENGELOLA,
    'kd2.plafon.detail': SEMUA,
    'kd2.plafon.edit': PENGELOLA,
    'kd2.pengajuan.list': SEMUA,
    'kd2.pengajuan.create': SEMUA,
    'kd2.pengajuan.detail': SEMUA,
    'kd2.pinjaman.list': SEMUA,
    'kd2.pinjaman.detail': SEMUA,
    'kd2.pinjaman.jadwal': SEMUA,
    'kd2.jatuh-tempo.list': PENGELOLA,
    'kd2.pembayaran.list': SEMUA,
    'kd2.pembayaran.create-angsuran': PENGELOLA,
    'kd2.pembayaran.create-pelunasan': PENGELOLA,
    'kd2.pembayaran.detail': SEMUA,
    'kd2.denda.list': SEMUA,
    'kd2.skema-jasa.list': PENGELOLA,
    'kd2.skema-jasa.create': PENGELOLA,
    'kd2.skema-jasa.edit': PENGELOLA,
    'kd2.statistik.index': PENGELOLA,
  }

  it('setiap rute KD2 hanya mengizinkan role yang diizinkan back end', () => {
    expect(kd2Routes.map((r) => r.name).sort()).toEqual(Object.keys(harapan).sort())
    for (const r of kd2Routes) {
      expect([...(r.meta?.roles as string[])].sort(), `rute ${String(r.name)}`).toEqual([...harapan[String(r.name)]!].sort())
      expect(Object.keys(r.meta?.access ?? {}).sort(), `meta.access rute ${String(r.name)}`).toEqual([...harapan[String(r.name)]!].sort())
    }
  })

  it('setiap menu KD2 hanya tampil untuk role yang boleh membuka rutenya', () => {
    for (const item of kd2Menu.items) {
      const rute = kd2Routes.find((r) => r.name === item.to)
      expect(rute, `menu ${item.key} menuju rute yang ada`).toBeDefined()
      for (const role of Object.keys(item.access)) {
        expect(rute!.meta?.roles as string[], `menu ${item.key} untuk ${role}`).toContain(role)
      }
    }
  })

  it('menu Ringkasan Pinjaman Saya khusus ANGGOTA dan memakai anggotaId dari akun', () => {
    const item = kd2Menu.items.find((i) => i.key === 'anggota-saya')
    expect(item?.access).toEqual({ ANGGOTA: 'M' })
    expect(item?.param).toBe('anggotaId')
  })
})

describe('KD2 Detail Plafon: tombol sesuai role dan status', () => {
  function detail(status: string): PlafonDetail {
    return {
      plafon: {
        id: 'PLP0001', anggota: { id: 'AGT1', nomorAnggota: 'A-001', nama: 'Siti', email: null, telepon: null, statusKeanggotaan: 'AKTIF' },
        limitPlafon: 5_000_000, plafonTerpakai: 0, sisaPlafon: 5_000_000, status, alasanPembekuan: null,
        createdAt: '2026-11-01T08:00:00', updatedAt: '2026-11-01T08:00:00',
      },
      pengajuanDiajukan: [],
      pinjamanBerjalan: [],
      aksiTersedia: {
        ubah: status !== 'DITUTUP', alasanTidakDapatDiubah: null, tutup: true, alasanTidakDapatDitutup: null,
        bekukan: status === 'AKTIF', aktifkan: status === 'DIBEKUKAN',
      },
    }
  }

  async function render(role: string, status: string) {
    localStorage.setItem('sikopdes_token', 'token')
    localStorage.setItem('sikopdes_user', JSON.stringify({ username: 'u', nama: 'U', role, anggotaId: role === 'ANGGOTA' ? 'AGT1' : null }))
    setActivePinia(createPinia())
    vi.mocked(api.getDetailPlafon).mockResolvedValue(detail(status))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/plafon-pinjaman/:id', component: PlafonDetailPage }, { path: '/:p(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/plafon-pinjaman/PLP0001')
    await router.isReady()
    const wrapper = mount(PlafonDetailPage, { global: { plugins: [router] } })
    await flushPromises()
    return wrapper
  }

  const teksTombol = (w: Awaited<ReturnType<typeof render>>) => w.findAll('.ds-page-header__actions .ds-btn').map((b) => b.text())

  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('Admin melihat Ubah Limit, Bekukan, Tutup, dan Ajukan Pinjaman saat plafon AKTIF', async () => {
    const tombol = teksTombol(await render('ADMIN', 'AKTIF'))
    expect(tombol).toEqual(expect.arrayContaining(['Ubah Limit', 'Bekukan', 'Tutup Plafon', 'Ajukan Pinjaman']))
    expect(tombol).not.toContain('Aktifkan Kembali')
  })

  it('Pengurus melihat Aktifkan Kembali dan Tutup tanpa Ajukan Pinjaman saat DIBEKUKAN', async () => {
    const tombol = teksTombol(await render('PENGURUS', 'DIBEKUKAN'))
    expect(tombol).toEqual(expect.arrayContaining(['Aktifkan Kembali', 'Tutup Plafon']))
    expect(tombol).not.toContain('Bekukan')
    expect(tombol).not.toContain('Ubah Limit')
    expect(tombol).not.toContain('Ajukan Pinjaman')
  })

  it('Anggota hanya melihat Ajukan Pinjaman, tanpa tombol Admin/Pengurus', async () => {
    expect(teksTombol(await render('ANGGOTA', 'AKTIF'))).toEqual(['Ajukan Pinjaman'])
  })
})
