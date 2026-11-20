import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '../stores/auth'

describe('Auth Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('initializes with unauthenticated state', () => {
    const authStore = useAuthStore()
    expect(authStore.isAuthenticated).toBe(false)
    expect(authStore.user).toBeNull()
    expect(authStore.role).toBeNull()
    expect(authStore.isAdmin).toBe(false)
    expect(authStore.getDefaultRoute()).toBe('/login')
  })

  it('updates role and permissions correctly when user is set', () => {
    const authStore = useAuthStore()
    const mockUser = {
      id: 'AKN0001',
      username: 'admin',
      nama: 'Administrator',
      role: 'ADMIN' as const,
      isAktif: true,
      createdAt: '2026-10-01T00:00:00',
      updatedAt: '2026-10-01T00:00:00',
    }

    authStore.updateUserProfile(mockUser)
    expect(authStore.role).toBe('ADMIN')
    expect(authStore.isAdmin).toBe(true)
    expect(authStore.isPengurus).toBe(false)
    expect(authStore.canManageAkun).toBe(true)
    expect(authStore.canManageAnggota).toBe(true)
    expect(authStore.getDefaultRoute()).toBe('/akun')
  })

  it('correctly handles member role default route', () => {
    const authStore = useAuthStore()
    const mockMemberUser = {
      id: 'AKN0005',
      username: 'anggota1',
      nama: 'Ahmad Anggota',
      role: 'ANGGOTA' as const,
      anggotaId: 'ANG0001',
      isAktif: true,
      createdAt: '2026-10-01T00:00:00',
      updatedAt: '2026-10-01T00:00:00',
    }

    authStore.updateUserProfile(mockMemberUser)
    expect(authStore.isAnggota).toBe(true)
    expect(authStore.canManageAkun).toBe(false)
    expect(authStore.canManageAnggota).toBe(false)
    expect(authStore.getDefaultRoute()).toBe('/anggota/ANG0001')
  })

  it('clears state on logout', () => {
    const authStore = useAuthStore()
    authStore.token = 'mock_jwt_token'
    authStore.user = {
      id: 'AKN0001',
      username: 'admin',
      nama: 'Admin',
      role: 'ADMIN',
      isAktif: true,
      createdAt: '2026-10-01T00:00:00',
      updatedAt: '2026-10-01T00:00:00',
    }

    authStore.logout()
    expect(authStore.token).toBeNull()
    expect(authStore.user).toBeNull()
    expect(authStore.isAuthenticated).toBe(false)
    expect(localStorage.getItem('sikopdes_token')).toBeNull()
  })
})
