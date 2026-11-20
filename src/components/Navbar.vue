<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const isDropdownOpen = ref(false)
const isUserDropdownOpen = ref(false)
const isNavbarOpen = ref(false)
const showLogoutModal = ref(false)

const isActive = (path: string) => {
  if (!route || !route.path) return false
  if (path === '/') return route.path === '/' || route.path === '/keanggotaan'
  return route.path.startsWith(path)
}

const closeAll = () => {
  isDropdownOpen.value = false
  isUserDropdownOpen.value = false
  isNavbarOpen.value = false
}

const handleLogout = () => {
  showLogoutModal.value = false
  closeAll()
  authStore.logout()
  // Replace to login so back button does not reopen previous page
  router.replace('/login')
}

watch(
  () => route.fullPath,
  () => {
    closeAll()
  },
)

const getRoleBadgeClass = (role?: string | null) => {
  switch (role) {
    case 'ADMIN':
      return 'bg-dark text-white'
    case 'PENGURUS':
      return 'bg-danger text-white'
    case 'KASIR':
      return 'bg-warning text-dark'
    case 'PETUGAS_GUDANG':
      return 'bg-info text-dark'
    case 'ANGGOTA':
      return 'bg-success text-white'
    default:
      return 'bg-secondary text-white'
  }
}
</script>

<template>
  <nav class="navbar navbar-expand-lg navbar-dark bg-navbar sticky-top">
    <div class="container">
      <!-- Brand -->
      <RouterLink
        class="navbar-brand fw-bold d-flex align-items-center gap-2"
        :to="authStore.isAuthenticated ? authStore.getDefaultRoute() : '/login'"
        @click="closeAll"
      >
        <span class="brand-badge">SIKopDes</span>
        <span class="brand-subtext text-white-50">Desa Merah Biru</span>
      </RouterLink>

      <!-- Mobile Toggler -->
      <button
        class="navbar-toggler rounded-0 border-secondary"
        type="button"
        @click="isNavbarOpen = !isNavbarOpen"
        aria-controls="navbarMain"
        :aria-expanded="isNavbarOpen"
        aria-label="Toggle navigation"
      >
        <span class="navbar-toggler-icon"></span>
      </button>

      <!-- Navbar Collapsible Menu -->
      <div class="collapse navbar-collapse" :class="{ show: isNavbarOpen }" id="navbarMain">
        <!-- Logged-in Navigation Links -->
        <ul v-if="authStore.isAuthenticated" class="navbar-nav me-auto mb-2 mb-lg-0">
          <!-- 1. Menu Khusus ADMIN: Manajemen Akun -->
          <li v-if="authStore.isAdmin" class="nav-item">
            <RouterLink
              class="nav-link"
              :class="{ active: isActive('/akun') }"
              to="/akun"
              @click="closeAll"
            >
              <i class="bi bi-people-fill me-1 text-danger"></i> Akun
            </RouterLink>
          </li>

          <!-- 2. Menu Beranda Keanggotaan (Admin & Pengurus) -->
          <li v-if="authStore.canManageAnggota" class="nav-item">
            <RouterLink
              class="nav-link"
              :class="{ active: isActive('/') }"
              to="/"
              @click="closeAll"
            >
              Keanggotaan
            </RouterLink>
          </li>

          <!-- 3. Menu Daftar Anggota (Admin & Pengurus) -->
          <li v-if="authStore.canManageAnggota" class="nav-item">
            <RouterLink
              class="nav-link"
              :class="{ active: isActive('/anggota') }"
              to="/anggota"
              @click="closeAll"
            >
              Daftar Anggota
            </RouterLink>
          </li>

          <!-- 4. Menu Simpanan Dropdown (Admin & Pengurus) -->
          <li
            v-if="authStore.canManageSimpanan"
            class="nav-item dropdown dropdown-hover"
            @mouseenter="isDropdownOpen = true"
            @mouseleave="isDropdownOpen = false"
          >
            <RouterLink
              class="nav-link dropdown-toggle"
              :class="{ active: isActive('/simpanan'), show: isDropdownOpen }"
              to="/simpanan"
              role="button"
              :aria-expanded="isDropdownOpen"
              @click="closeAll"
            >
              Simpanan
            </RouterLink>
            <ul
              class="dropdown-menu border-0 shadow"
              :class="{ show: isDropdownOpen }"
              @click="closeAll"
            >
              <li>
                <RouterLink class="dropdown-item" to="/simpanan" @click="closeAll">
                  <i class="bi bi-wallet2 text-success me-2"></i>Daftar Transaksi
                </RouterLink>
              </li>
              <li>
                <RouterLink class="dropdown-item" to="/simpanan/pokok/create" @click="closeAll">
                  <i class="bi bi-cash me-2"></i>Catat Simpanan Pokok
                </RouterLink>
              </li>
              <li>
                <RouterLink class="dropdown-item" to="/simpanan/create" @click="closeAll">
                  <i class="bi bi-plus-circle me-2"></i>Catat Wajib / Sukarela
                </RouterLink>
              </li>
              <li><hr class="dropdown-divider my-1" /></li>
              <li>
                <RouterLink class="dropdown-item" to="/simpanan/kepatuhan" @click="closeAll">
                  <i class="bi bi-shield-check text-warning me-2"></i>Kepatuhan Simpanan
                </RouterLink>
              </li>
              <li><hr class="dropdown-divider my-1" /></li>
              <li>
                <RouterLink class="dropdown-item" to="/penarikan" @click="closeAll">
                  <i class="bi bi-dash-circle text-danger me-2"></i>Daftar Penarikan
                </RouterLink>
              </li>
              <li>
                <RouterLink class="dropdown-item" to="/penarikan/create" @click="closeAll">
                  <i class="bi bi-cash-stack me-2"></i>Catat Penarikan
                </RouterLink>
              </li>
            </ul>
          </li>

          <!-- 5. Menu Tutup Buku & SHU (Admin & Pengurus) -->
          <li v-if="authStore.canManageSimpanan" class="nav-item">
            <RouterLink
              class="nav-link"
              :class="{ active: isActive('/tutup-buku') }"
              to="/tutup-buku"
              @click="closeAll"
            >
              Tutup Buku & SHU
            </RouterLink>
          </li>

          <!-- 6. Menu Riwayat Status (Admin & Pengurus) -->
          <li v-if="authStore.canManageAnggota" class="nav-item">
            <RouterLink
              class="nav-link"
              :class="{ active: isActive('/riwayat-status') }"
              to="/riwayat-status"
              @click="closeAll"
            >
              Riwayat Status
            </RouterLink>
          </li>

          <!-- 7. Menu Statistik (Admin & Pengurus) -->
          <li v-if="authStore.canManageAnggota" class="nav-item">
            <RouterLink
              class="nav-link"
              :class="{ active: isActive('/statistik') }"
              to="/statistik"
              @click="closeAll"
            >
              Statistik
            </RouterLink>
          </li>

          <!-- 8. Menu Khusus ANGGOTA: Keanggotaan, Simpanan, Penarikan, SHU, Riwayat Status -->
          <template v-if="authStore.isAnggota">
            <li class="nav-item" v-if="authStore.user?.anggotaId">
              <RouterLink
                class="nav-link"
                :class="{ active: isActive(`/anggota/${authStore.user.anggotaId}`) }"
                :to="`/anggota/${authStore.user.anggotaId}`"
                @click="closeAll"
              >
                <i class="bi bi-person-circle me-1"></i> Keanggotaan Saya
              </RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink
                class="nav-link"
                :class="{ active: isActive('/simpanan') }"
                to="/simpanan"
                @click="closeAll"
              >
                <i class="bi bi-wallet2 me-1"></i> Simpanan
              </RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink
                class="nav-link"
                :class="{ active: isActive('/penarikan') }"
                to="/penarikan"
                @click="closeAll"
              >
                <i class="bi bi-dash-circle me-1"></i> Penarikan
              </RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink
                class="nav-link"
                :class="{ active: isActive('/shu-saya') }"
                to="/shu-saya"
                @click="closeAll"
              >
                <i class="bi bi-gift me-1"></i> SHU Saya
              </RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink
                class="nav-link"
                :class="{ active: isActive('/riwayat-status') }"
                to="/riwayat-status"
                @click="closeAll"
              >
                <i class="bi bi-clock-history me-1"></i> Riwayat Status
              </RouterLink>
            </li>
          </template>
        </ul>

        <!-- Right Side: User Profile & Authentication -->
        <ul class="navbar-nav ms-auto align-items-lg-center gap-2">
          <!-- If Authenticated -->
          <template v-if="authStore.isAuthenticated">
            <!-- User Pill Dropdown -->
            <li
              class="nav-item dropdown dropdown-hover"
              @mouseenter="isUserDropdownOpen = true"
              @mouseleave="isUserDropdownOpen = false"
            >
              <a
                class="nav-link dropdown-toggle d-flex align-items-center gap-2 py-1 px-2 rounded-0 user-pill"
                href="#"
                role="button"
                :aria-expanded="isUserDropdownOpen"
                @click.prevent="isUserDropdownOpen = !isUserDropdownOpen"
              >
                <span class="user-avatar text-white">
                  <i class="bi bi-person-circle fs-5"></i>
                </span>
                <span class="d-flex flex-column text-start">
                  <span class="user-name fw-bold text-white small lh-1">{{
                    authStore.nama || authStore.username
                  }}</span>
                  <span
                    class="badge extra-small p-0 text-start"
                    :class="getRoleBadgeClass(authStore.role)"
                  >
                    {{ authStore.role }}
                  </span>
                </span>
              </a>
              <ul
                class="dropdown-menu dropdown-menu-end border-0 shadow"
                :class="{ show: isUserDropdownOpen }"
                @click="closeAll"
              >
                <li class="px-3 py-2 border-bottom bg-light">
                  <div class="small fw-bold text-dark">{{ authStore.nama }}</div>
                  <div class="extra-small text-muted font-monospace">
                    @{{ authStore.username }} ({{ authStore.user?.id }})
                  </div>
                </li>
                <li>
                  <RouterLink class="dropdown-item" to="/profil" @click="closeAll">
                    <i class="bi bi-person-gear text-primary me-2"></i>Profil &amp; Ganti Password
                  </RouterLink>
                </li>
                <li v-if="authStore.isAnggota && authStore.user?.anggotaId">
                  <RouterLink
                    class="dropdown-item"
                    :to="`/anggota/${authStore.user.anggotaId}`"
                    @click="closeAll"
                  >
                    <i class="bi bi-card-checklist text-success me-2"></i>Detail Keanggotaan
                  </RouterLink>
                </li>
                <li><hr class="dropdown-divider my-1" /></li>
                <li>
                  <button class="dropdown-item text-danger" @click="showLogoutModal = true">
                    <i class="bi bi-box-arrow-right me-2"></i>Keluar (Logout)
                  </button>
                </li>
              </ul>
            </li>

            <!-- Quick Logout Button on Desktop -->
            <li class="nav-item d-none d-lg-block">
              <button
                class="btn btn-sm btn-outline-danger btn-logout text-white"
                @click="showLogoutModal = true"
                title="Logout dari aplikasi"
              >
                <i class="bi bi-box-arrow-right"></i>
              </button>
            </li>
          </template>

          <!-- If Not Authenticated -->
          <template v-else>
            <li class="nav-item">
              <RouterLink
                class="btn btn-danger btn-sm px-3 fw-semibold"
                to="/login"
                @click="closeAll"
              >
                <i class="bi bi-box-arrow-in-right me-1"></i> Masuk (Login)
              </RouterLink>
            </li>
          </template>
        </ul>
      </div>
    </div>
  </nav>

  <!-- Logout Confirmation Modal (PBI-FE-KD1-03) -->
  <div
    v-if="showLogoutModal"
    class="modal fade show d-block"
    tabindex="-1"
    style="background-color: rgba(0, 0, 0, 0.5)"
  >
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0 shadow">
        <div class="modal-header">
          <h5 class="modal-title fw-bold text-dark">
            <i class="bi bi-box-arrow-right text-danger me-2"></i>Konfirmasi Logout
          </h5>
          <button type="button" class="btn-close" @click="showLogoutModal = false"></button>
        </div>
        <div class="modal-body">
          <p class="mb-0">
            Apakah Anda yakin ingin keluar dari akun
            <strong>{{ authStore.nama || authStore.username }}</strong
            >?
          </p>
          <small class="text-muted">
            Token sesi Anda akan dihapus dari peramban dan Anda harus login kembali untuk mengakses
            data.
          </small>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" @click="showLogoutModal = false">
            Batal
          </button>
          <button type="button" class="btn btn-danger fw-semibold" @click="handleLogout">
            <i class="bi bi-box-arrow-right me-1"></i> Ya, Logout Sekarang
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bg-navbar {
  background-color: #1e232a !important;
  border-bottom: 2px solid #b91c1c;
}

.brand-badge {
  background-color: #b91c1c;
  color: #ffffff;
  padding: 0.2rem 0.6rem;
  font-size: 0.95rem;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.brand-subtext {
  font-size: 0.85rem;
  font-weight: 400;
}

.nav-link {
  font-weight: 500;
  font-size: 0.9rem;
  color: #cbd5e1 !important;
  padding: 0.6rem 0.9em !important;
  transition: all 0.15s ease-in-out;
  position: relative;
}

.nav-link:hover {
  color: #ffffff !important;
  background-color: rgba(255, 255, 255, 0.05);
}

.nav-link.active {
  color: #ffffff !important;
  background-color: rgba(185, 28, 28, 0.25);
  font-weight: 600;
  border-bottom: 2px solid #b91c1c;
}

.user-pill {
  background-color: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.user-pill:hover {
  background-color: rgba(255, 255, 255, 0.15);
}

.user-avatar {
  line-height: 1;
}

.btn-logout {
  border-color: rgba(239, 68, 68, 0.5);
  padding: 0.35rem 0.65rem;
}

.btn-logout:hover {
  background-color: #dc2626;
  border-color: #dc2626;
}

.dropdown-hover {
  position: relative;
}

@media (min-width: 992px) {
  .dropdown-hover:hover > .dropdown-menu {
    display: block !important;
    margin-top: 0;
  }
}

.dropdown-menu {
  background-color: #ffffff;
  padding: 0.25rem 0;
  min-width: 220px;
  border: 1px solid #e5e7eb !important;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12) !important;
}

.dropdown-item {
  padding: 0.55rem 1rem;
  font-size: 0.875rem;
  color: #374151;
  transition: background-color 0.1s ease;
}

.extra-small {
  font-size: 0.725rem;
}
</style>
