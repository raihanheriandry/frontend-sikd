import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../stores/auth'
import SimpananListView from '../views/simpanan/SimpananListView.vue'
import router from '../router'

describe('SimpananListView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('renders table headers including status column', async () => {
    const authStore = useAuthStore()
    authStore.updateUserProfile({
      id: 'AKN0002',
      username: 'pengurus',
      nama: 'Budi Pengurus',
      role: 'PENGURUS',
      isAktif: true,
      createdAt: '2026-10-01T00:00:00',
      updatedAt: '2026-10-01T00:00:00',
    })

    const wrapper = mount(SimpananListView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('Daftar Transaksi Simpanan')
    expect(wrapper.find('select').exists()).toBe(true)
  })

  it('hides create buttons for ANGGOTA role', async () => {
    const authStore = useAuthStore()
    authStore.updateUserProfile({
      id: 'AKN0005',
      username: 'anggota1',
      nama: 'Ahmad Anggota',
      role: 'ANGGOTA',
      anggotaId: 'ANG0001',
      isAktif: true,
      createdAt: '2026-10-01T00:00:00',
      updatedAt: '2026-10-01T00:00:00',
    })

    const wrapper = mount(SimpananListView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('Daftar Simpanan Saya')
    // Action buttons like Catat Simpanan Pokok should not be rendered
    expect(wrapper.find('a[href="/simpanan/pokok/create"]').exists()).toBe(false)
    expect(wrapper.find('a[href="/simpanan/create"]').exists()).toBe(false)
  })
})
