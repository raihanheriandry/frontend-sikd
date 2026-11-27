<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { apiService, type DashboardStats } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { angkaId, rupiah } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const router = useRouter()
const { canWrite } = useAccess()

const {
  data: stats,
  state,
  retry,
} = useAsync<DashboardStats>(
  async () => {
    const res = await apiService.getDashboard()
    return res.data.data
  },
  { immediate: true, isEmpty: (d) => !d },
)

const statusCards = computed(() => {
  const s = stats.value
  if (!s) return []
  return [
    {
      status: 'MENUNGGU_VERIFIKASI',
      label: 'Menunggu Verifikasi',
      desc: 'Calon anggota baru yang menunggu pemeriksaan berkas',
      count: s.waitingVerificationCount,
    },
    {
      status: 'MENUNGGU_SETORAN_POKOK',
      label: 'Menunggu Setoran Pokok',
      desc: 'Sudah terverifikasi, belum menyetor simpanan pokok',
      count: s.waitingPokokCount,
    },
    {
      status: 'AKTIF',
      label: 'Anggota Aktif',
      desc: 'Anggota sah yang berhak penuh atas layanan koperasi',
      count: s.activeCount,
    },
    {
      status: 'DIBEKUKAN',
      label: 'Dibekukan',
      desc: 'Akses layanan dihentikan sementara',
      count: s.frozenCount,
    },
    {
      status: 'NONAKTIF',
      label: 'Nonaktif',
      desc: 'Dinonaktifkan karena tunggakan simpanan wajib',
      count: s.inactiveCount,
    },
  ]
})

const navigateToAnggota = (status: string) => {
  router.push({ name: 'anggota-list', query: { status } })
}
</script>

<template>
  <div class="beranda-page">
    <!-- Page Header -->
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li aria-current="page">Beranda</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Beranda Keanggotaan</h1>
          </div>
          <p class="ds-page-header__desc">
            Ringkasan status keanggotaan dan akumulasi setoran simpanan bulan berjalan.
          </p>
        </div>
      </div>

      <div class="ds-page-header__actions">
        <RouterLink v-if="canWrite" :to="{ name: 'anggota-create' }" class="ds-btn ds-btn--primary">
          <AppIcon name="plus" :size="16" />
          <span>Tambah Anggota</span>
        </RouterLink>
        <RouterLink
          v-if="canWrite"
          :to="{ name: 'simpanan-create' }"
          class="ds-btn ds-btn--secondary"
        >
          <AppIcon name="wallet" :size="16" />
          <span>Catat Simpanan</span>
        </RouterLink>
        <RouterLink :to="{ name: 'simpanan-kepatuhan' }" class="ds-btn ds-btn--secondary">
          <AppIcon name="check" :size="16" />
          <span>Cek Kepatuhan</span>
        </RouterLink>
      </div>
    </header>

    <!-- Loading State -->
    <div v-if="state === 'loading'" class="beranda-sections">
      <div class="ds-card">
        <div class="ds-card__body beranda-skeleton-hero">
          <span class="ds-skeleton" style="width: 30%; height: 14px" />
          <span class="ds-skeleton" style="width: 45%; height: 32px" />
          <span class="ds-skeleton" style="width: 55%; height: 12px" />
        </div>
      </div>

      <div class="status-grid">
        <div v-for="n in 5" :key="n" class="ds-stat">
          <span class="ds-skeleton" style="width: 50%; height: 22px" />
          <span class="ds-skeleton" style="width: 35%; height: 32px" />
          <span class="ds-skeleton" style="width: 80%; height: 12px" />
        </div>
      </div>
    </div>

    <!-- Error State -->
    <section v-else-if="state === 'error'" class="ds-card">
      <div class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat ringkasan beranda</h2>
        <p class="ds-body">
          Data keanggotaan belum dapat diambil saat ini. Periksa koneksi atau coba muat ulang.
        </p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>
    </section>

    <!-- Empty State -->
    <section v-else-if="state === 'empty'" class="ds-card">
      <div class="ds-empty">
        <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
        </div>
        <h2 class="ds-h3">Belum ada data keanggotaan</h2>
        <p class="ds-body">
          Daftarkan anggota pertama untuk mulai mencatat simpanan dan memantau kepatuhan.
        </p>
        <RouterLink v-if="canWrite" :to="{ name: 'anggota-create' }" class="ds-btn ds-btn--primary">
          <AppIcon name="plus" :size="16" />
          <span>Tambah Anggota</span>
        </RouterLink>
      </div>
    </section>

    <!-- Success State -->
    <div v-else-if="stats" class="beranda-sections">
      <!-- Total Simpanan Bulan Berjalan -->
      <section class="ds-stat ds-mod ds-mod--kd1 highlight-card">
        <div class="highlight-card__content">
          <div class="ds-stat__top ds-stat__top--3d">
            <div>
              <span class="ds-overline ds-text-secondary">Simpanan Bulan Berjalan</span>
              <div class="ds-kpi highlight-card__value">
                {{ rupiah(stats.totalCurrentMonthSimpanan) }}
              </div>
              <p class="ds-caption">
                Akumulasi seluruh setoran simpanan pokok, wajib, dan sukarela aktif pada bulan ini.
              </p>
            </div>
            <svg class="ds-icon3d" viewBox="0 0 64 64" aria-hidden="true">
              <use href="#x3d-wallet" />
            </svg>
          </div>
          <div class="ds-stat__foot">
            <RouterLink :to="{ name: 'simpanan-list' }">Lihat semua transaksi simpanan</RouterLink>
          </div>
        </div>
      </section>

      <!-- Ringkasan Jumlah Anggota per Status -->
      <section class="beranda-group">
        <div class="beranda-group__head">
          <h2 class="ds-h3">Ringkasan Keanggotaan</h2>
          <span class="ds-caption">Pilih kartu untuk membuka daftar anggota berdasarkan status</span>
        </div>

        <div class="status-grid">
          <button
            v-for="item in statusCards"
            :key="item.status"
            type="button"
            class="ds-stat status-card"
            @click="navigateToAnggota(item.status)"
          >
            <div class="ds-stat__top">
              <span class="ds-stat__label">{{ item.label }}</span>
              <StatusBadge :code="item.status" />
            </div>
            <div class="ds-stat__value ds-num">{{ angkaId(item.count) }}</div>
            <div class="ds-stat__foot">{{ item.desc }}</div>
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.beranda-sections {
  display: grid;
  gap: var(--mb-space-6);
}

.beranda-skeleton-hero {
  display: grid;
  gap: var(--mb-space-3);
}

.highlight-card__content {
  display: grid;
  gap: var(--mb-space-3);
}

.highlight-card__value {
  margin: var(--mb-space-2) 0 var(--mb-space-1);
}

.beranda-group {
  display: grid;
  gap: var(--mb-space-4);
}

.beranda-group__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--mb-space-2);
}

.status-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mb-space-4);
}

@media (max-width: 1023px) {
  .status-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .status-grid {
    grid-template-columns: 1fr;
  }
}

.status-card {
  width: 100%;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--mb-dur-fast) var(--mb-ease),
    background var(--mb-dur-fast) var(--mb-ease);
}

.status-card:hover {
  border-color: var(--mb-biru-300);
  background: var(--mb-bg-subtle);
}

.status-card:focus-visible {
  outline: none;
  box-shadow: var(--mb-ring);
}
</style>
