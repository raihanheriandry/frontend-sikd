import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { apiService, type AkunResponse, type Role } from '@/services/api'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('sikopdes_token'))
  const user = ref<AkunResponse | null>(JSON.parse(localStorage.getItem('sikopdes_user') || 'null'))

  const isAuthenticated = computed(() => !!token.value)
  const role = computed<Role | null>(() => user.value?.role || null)
  const username = computed(() => user.value?.username || '')
  const nama = computed(() => user.value?.nama || '')

  const isAdmin = computed(() => user.value?.role === 'ADMIN')
  const isPengurus = computed(() => user.value?.role === 'PENGURUS')
  const isAnggota = computed(() => user.value?.role === 'ANGGOTA')
  const isKasir = computed(() => user.value?.role === 'KASIR')
  const isPetugasGudang = computed(() => user.value?.role === 'PETUGAS_GUDANG')

  const canManageAnggota = computed(() =>
    user.value ? ['ADMIN', 'PENGURUS'].includes(user.value.role) : false,
  )
  const canManageSimpanan = computed(() =>
    user.value ? ['ADMIN', 'PENGURUS'].includes(user.value.role) : false,
  )
  const canManageAkun = computed(() => user.value?.role === 'ADMIN')

  const hasRole = (roles: string | string[]): boolean => {
    if (!user.value) return false
    if (typeof roles === 'string') {
      return user.value.role === roles
    }
    return roles.includes(user.value.role)
  }

  const getDefaultRoute = (): string => {
    if (!user.value) return '/login'
    switch (user.value.role) {
      case 'ADMIN':
        return '/akun'
      case 'PENGURUS':
        return '/'
      case 'ANGGOTA':
        return user.value.anggotaId ? `/anggota/${user.value.anggotaId}` : '/'
      case 'KASIR':
      case 'PETUGAS_GUDANG':
        return '/profil'
      default:
        return '/'
    }
  }

  const login = async (usernameInput: string, passwordInput: string) => {
    const res = await apiService.login({
      username: usernameInput,
      password: passwordInput,
    })
    const loginData = res.data.data
    token.value = loginData.token
    user.value = loginData.user

    localStorage.setItem('sikopdes_token', loginData.token)
    localStorage.setItem('sikopdes_user', JSON.stringify(loginData.user))

    return loginData.user
  }

  const logout = () => {
    token.value = null
    user.value = null
    localStorage.removeItem('sikopdes_token')
    localStorage.removeItem('sikopdes_user')
  }

  const fetchProfile = async () => {
    if (!token.value) return null
    try {
      const res = await apiService.getMe()
      user.value = res.data.data
      localStorage.setItem('sikopdes_user', JSON.stringify(res.data.data))
      return res.data.data
    } catch {
      logout()
      return null
    }
  }

  const updateUserProfile = (updatedUser: AkunResponse) => {
    user.value = updatedUser
    localStorage.setItem('sikopdes_user', JSON.stringify(updatedUser))
  }

  return {
    token,
    user,
    isAuthenticated,
    role,
    username,
    nama,
    isAdmin,
    isPengurus,
    isAnggota,
    isKasir,
    isPetugasGudang,
    canManageAnggota,
    canManageSimpanan,
    canManageAkun,
    hasRole,
    getDefaultRoute,
    login,
    logout,
    fetchProfile,
    updateUserProfile,
  }
})
