import { createApp } from 'vue'
import { createPinia } from 'pinia'

import './styles/main.css'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'

const app = createApp(App)

const pinia = createPinia()
app.use(pinia)
app.use(router)

app.mount('#app')

// Sesi sudah diakhiri di dokumen/tab lain (logout), tapi halaman ini masih memegang
// state login lama di memori: halaman yang dipulihkan browser dari back-forward cache
// (pageshow.persisted) atau tab lain yang masih terbuka (storage event).
// Halaman lama dibuang dan /login dimuat ulang dari nol (bukan router.replace),
// supaya tidak ada state basi yang tersisa dan entri history-nya tertimpa.
function syncLogout() {
  const auth = useAuthStore(pinia)
  if (auth.isAuthenticated && !localStorage.getItem('sikopdes_token')) {
    window.location.replace('/login')
  }
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted) syncLogout()
})
window.addEventListener('storage', (e) => {
  if (e.key === 'sikopdes_token' || e.key === null) syncLogout()
})
