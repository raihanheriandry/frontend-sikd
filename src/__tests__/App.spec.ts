import { describe, it, expect, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from '../App.vue'
import router from '../router'
import { useAuthStore } from '../stores/auth'

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('menampilkan layout sidebar Merah Biru dengan menu sesuai role', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.updateUserProfile({
      id: 'AKN0002',
      username: 'pengurus',
      nama: 'Pengurus Koperasi',
      role: 'PENGURUS',
      isAktif: true,
      createdAt: '2026-10-01T00:00:00',
      updatedAt: '2026-10-01T00:00:00',
    })
    auth.token = 'token'

    router.push('/anggota')
    await router.isReady()

    const wrapper = mount(App, { global: { plugins: [pinia, router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('SIKopDes')
    expect(wrapper.text()).toContain('Keanggotaan & Simpanan')
    // Menu khusus Admin tidak tampil untuk Pengurus
    expect(wrapper.text()).not.toContain('Akun Pengguna')
  })
})
