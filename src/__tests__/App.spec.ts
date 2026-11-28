import { describe, it, expect, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from '../App.vue'
import router from '../router'
import { useAuthStore } from '../stores/auth'
import { closeLogoutConfirm } from '../composables/useLogoutConfirm'

async function mountAuthenticatedApp(path = '/anggota') {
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
  localStorage.setItem('sikopdes_token', 'token')

  await router.push(path)
  await router.isReady()

  const wrapper = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { wrapper, auth }
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    closeLogoutConfirm()
  })

  it('menampilkan layout sidebar Merah Biru dengan menu sesuai role', async () => {
    const { wrapper } = await mountAuthenticatedApp('/anggota')

    expect(wrapper.text()).toContain('SIKopDes')
    expect(wrapper.text()).toContain('Keanggotaan & Simpanan')
    // Menu khusus Admin tidak tampil untuk Pengurus
    expect(wrapper.text()).not.toContain('Akun Pengguna')
    wrapper.unmount()
  })

  it('menampilkan dropdown profil dengan aksi Profil Saya dan Keluar saat profil pojok kanan atas diklik', async () => {
    const { wrapper } = await mountAuthenticatedApp('/anggota')

    expect(wrapper.find('#topbar-user-menu').exists()).toBe(false)

    await wrapper.find('button.ds-user').trigger('click')
    const menu = wrapper.find('#topbar-user-menu')
    expect(menu.exists()).toBe(true)
    expect(menu.text()).toContain('Profil Saya')
    expect(menu.text()).toContain('Keluar')

    wrapper.unmount()
  })

  it('meminta konfirmasi sebelum logout dan hanya keluar setelah dikonfirmasi', async () => {
    const { wrapper, auth } = await mountAuthenticatedApp('/anggota')

    // Buka dropdown profil lalu klik Keluar
    await wrapper.find('button.ds-user').trigger('click')
    await wrapper.find('#topbar-user-menu button').trigger('click')

    // Dialog konfirmasi tampil dan sesi masih aktif
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Keluar dari SIKopDes?')
    expect(auth.isAuthenticated).toBe(true)

    // Klik Batal: dialog tertutup dan tetap login
    const cancelBtn = wrapper
      .findAll('[role="alertdialog"] button')
      .find((b) => b.text().includes('Batal'))
    expect(cancelBtn).toBeDefined()
    await cancelBtn!.trigger('click')
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)
    expect(auth.isAuthenticated).toBe(true)

    // Buka lagi dari tombol Keluar di sidebar lalu konfirmasi
    const sidebarLogoutBtn = wrapper
      .findAll('.ds-sidebar__foot button')
      .find((b) => b.text().includes('Keluar'))
    expect(sidebarLogoutBtn).toBeDefined()
    await sidebarLogoutBtn!.trigger('click')
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(true)

    const confirmBtn = wrapper
      .findAll('[role="alertdialog"] button')
      .find((b) => b.text().includes('Ya, Keluar'))
    expect(confirmBtn).toBeDefined()
    await confirmBtn!.trigger('click')
    await flushPromises()

    expect(auth.isAuthenticated).toBe(false)
    expect(router.currentRoute.value.path).toBe('/login')
    wrapper.unmount()
  })
})
