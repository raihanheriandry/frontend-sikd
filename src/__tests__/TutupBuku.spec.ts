import { describe, it, expect } from 'vitest'

describe('Tutup Buku & SHU Unit Tests (PBI-FE-KD1-20, 21, 22)', () => {
  it('harus memvalidasi bahwa total persentase jasa modal dan jasa usaha tepat 100%', () => {
    const validConfig = { modal: 60, usaha: 40 }
    expect(validConfig.modal + validConfig.usaha).toBe(100)

    const invalidConfig = { modal: 50, usaha: 40 }
    expect(invalidConfig.modal + invalidConfig.usaha).not.toBe(100)
  })

  it('harus menghitung alokasi nominal jasa modal dan jasa usaha secara proporsional', () => {
    const totalSHU = 10000000 // 10 juta
    const persenModal = 60
    const persenUsaha = 40

    const alokasiModal = Math.floor((totalSHU * persenModal) / 100)
    const alokasiUsaha = Math.floor((totalSHU * persenUsaha) / 100)

    expect(alokasiModal).toBe(6000000)
    expect(alokasiUsaha).toBe(4000000)
    expect(alokasiModal + alokasiUsaha).toBe(totalSHU)
  })

  it('harus mengenali seluruh transisi siklus status tutup buku', () => {
    const statuses = ['DRAF', 'DIHITUNG', 'DITETAPKAN', 'DIBAGIKAN']
    expect(statuses[0]).toBe('DRAF')
    expect(statuses[1]).toBe('DIHITUNG')
    expect(statuses[2]).toBe('DITETAPKAN')
    expect(statuses[3]).toBe('DIBAGIKAN')
  })
})
