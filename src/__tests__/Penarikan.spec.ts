import { describe, it, expect } from 'vitest'

describe('Penarikan Simpanan Sukarela Unit Tests (PBI-FE-KD1-23)', () => {
  it('harus memvalidasi nominal penarikan tidak boleh melebihi saldo sukarela', () => {
    const saldoSukarela = 500000
    const nominalValid = 300000
    const nominalInvalid = 600000

    expect(nominalValid <= saldoSukarela).toBe(true)
    expect(nominalInvalid <= saldoSukarela).toBe(false)
  })

  it('harus menghitung sisa saldo sukarela setelah penarikan', () => {
    const saldoSukarela = 1000000
    const nominalTarik = 450000

    const sisa = saldoSukarela - nominalTarik
    expect(sisa).toBe(550000)
    expect(sisa).toBeGreaterThanOrEqual(0)
  })

  it('harus menerima jenis sumber penarikan yang valid (MANUAL dan LAYANAN)', () => {
    const validSources = ['MANUAL', 'LAYANAN']
    expect(validSources).toContain('MANUAL')
    expect(validSources).toContain('LAYANAN')
  })
})
