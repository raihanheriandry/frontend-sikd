import { describe, it, expect } from 'vitest'
import { getStatusMeta, STATUS_MAP } from '../design-system/status'
import router from '../router'

describe('KD1 Design System Foundation (Step 1 & Step 2)', () => {
  it('memetakan seluruh kode status KD1 ke label dan tone yang sesuai', () => {
    const expected: Record<string, string> = {
      MENUNGGU_VERIFIKASI: 'warning',
      MENUNGGU_SETORAN_POKOK: 'warning',
      AKTIF: 'success',
      DIBEKUKAN: 'frozen',
      NONAKTIF: 'neutral',
      DITOLAK: 'danger',
      KELUAR: 'neutral',
      DIBATALKAN: 'neutral',
      BATAL: 'neutral',
      PATUH: 'success',
      MENUNGGAK: 'danger',
      BELUM_DIEVALUASI: 'neutral',
      DRAF: 'neutral',
      DIHITUNG: 'info',
      DITETAPKAN: 'info',
      DIBAGIKAN: 'success',
      BERHASIL: 'success',
    }

    for (const [code, tone] of Object.entries(expected)) {
      expect(STATUS_MAP[code]).toBeDefined()
      expect(getStatusMeta(code).tone).toBe(tone)
    }
  })

  it('melengkapi meta.access dan meta.kind pada seluruh rute terautentikasi KD1', () => {
    const authRoutes = router.getRoutes().filter((r) => r.meta.requiresAuth)
    expect(authRoutes.length).toBeGreaterThanOrEqual(25)

    for (const route of authRoutes) {
      expect(route.meta.access, `rute ${String(route.name)} wajib punya meta.access`).toBeDefined()
      expect(route.meta.kind, `rute ${String(route.name)} wajib punya meta.kind`).toBeDefined()
    }
  })
})
