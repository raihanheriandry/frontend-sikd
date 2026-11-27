<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { apiService, type RiwayatSHUAnggota } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { rupiah } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const route = useRoute()
const authStore = useAuthStore()
const { isOwn } = useAccess()

const targetAnggotaId = computed(
  () => (route.params.anggotaId as string) || authStore.user?.anggotaId || '',
)

const isViewingOtherMember = computed(() => !isOwn.value && Boolean(route.params.anggotaId))

const {
  data: shuList,
  state,
  run,
  retry,
} = useAsync<RiwayatSHUAnggota[]>(
  async () => {
    if (!targetAnggotaId.value) return []
    const res = await apiService.getRiwayatSHUAnggota(targetAnggotaId.value)
    return res.data.data ?? []
  },
  { immediate: true },
)

watch(targetAnggotaId, () => run())

const totalSHUAllTime = computed(() =>
  (shuList.value ?? []).reduce((acc, curr) => acc + (curr.totalSHU || 0), 0),
)
const totalModalAllTime = computed(() =>
  (shuList.value ?? []).reduce((acc, curr) => acc + (curr.shuJasaModal || 0), 0),
)
const totalUsahaAllTime = computed(() =>
  (shuList.value ?? []).reduce((acc, curr) => acc + (curr.shuJasaUsaha || 0), 0),
)
</script>

<template>
  <div class="shu-saya-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <RouterLink
          v-if="isViewingOtherMember"
          :to="{ name: 'anggota-detail', params: { id: targetAnggotaId } }"
          class="ds-icon-btn"
          aria-label="Kembali ke Detail Anggota"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div v-else class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-wallet" /></svg>
        </div>

        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li aria-current="page">{{ isViewingOtherMember ? 'SHU Anggota' : 'SHU Saya' }}</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">
              {{ isViewingOtherMember ? `Riwayat SHU Anggota ${targetAnggotaId}` : 'SHU Saya' }}
            </h1>
          </div>
          <p class="ds-page-header__desc">
            Riwayat pembagian Sisa Hasil Usaha per tahun buku beserta rincian jasa modal dan jasa
            usaha.
          </p>
        </div>
      </div>
    </header>

    <div class="shu-stack">
      <!-- Ringkasan 3 Kartu -->
      <div class="stat-grid-3">
        <div class="ds-stat ds-mod ds-mod--kd1">
          <span class="ds-stat__label">Total SHU Diterima</span>
          <div class="ds-stat__value ds-num">{{ rupiah(totalSHUAllTime) }}</div>
          <div class="ds-stat__foot">{{ (shuList ?? []).length }} periode tutup buku</div>
        </div>

        <div class="ds-stat">
          <span class="ds-stat__label">Akumulasi Jasa Modal</span>
          <div class="ds-stat__value ds-num">{{ rupiah(totalModalAllTime) }}</div>
          <div class="ds-stat__foot">Dari partisipasi simpanan</div>
        </div>

        <div class="ds-stat">
          <span class="ds-stat__label">Akumulasi Jasa Usaha</span>
          <div class="ds-stat__value ds-num">{{ rupiah(totalUsahaAllTime) }}</div>
          <div class="ds-stat__foot">Dari pinjaman &amp; belanja di gerai</div>
        </div>
      </div>

      <!-- Tabel Riwayat SHU -->
      <section class="ds-table-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Daftar SHU per Tahun Buku</h2>
        </div>

        <!-- Loading -->
        <div v-if="state === 'loading'" class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>Tahun Buku</th>
                <th class="is-num">Basis Simpanan</th>
                <th class="is-num">Basis Transaksi</th>
                <th class="is-num">Jasa Modal</th>
                <th class="is-num">Jasa Usaha</th>
                <th class="is-num">Total SHU</th>
                <th>Status</th>
                <th class="is-action">Mutasi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="n in 3" :key="n">
                <td v-for="c in 8" :key="c">
                  <span class="ds-skeleton" style="width: 75%" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Error -->
        <div v-else-if="state === 'error'" class="ds-empty ds-empty--error">
          <div class="ds-empty__icon" aria-hidden="true">
            <AppIcon name="cloud-slash" :size="34" />
          </div>
          <h3 class="ds-h3">Gagal memuat riwayat SHU</h3>
          <p class="ds-body">Riwayat SHU belum dapat diambil saat ini. Silakan coba lagi.</p>
          <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
        </div>

        <!-- Empty -->
        <div v-else-if="!shuList || shuList.length === 0" class="ds-empty">
          <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
            <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-wallet" /></svg>
          </div>
          <h3 class="ds-h3">Belum ada riwayat SHU</h3>
          <p class="ds-body">
            Pembagian SHU dari periode tutup buku yang telah dibagikan akan tampil otomatis di sini.
          </p>
        </div>

        <!-- Table -->
        <div v-else class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>Tahun Buku</th>
                <th class="is-num">Basis Simpanan</th>
                <th class="is-num">Basis Transaksi</th>
                <th class="is-num">Jasa Modal</th>
                <th class="is-num">Jasa Usaha</th>
                <th class="is-num">Total SHU</th>
                <th>Status</th>
                <th class="is-action">Mutasi Simpanan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in shuList" :key="item.id">
                <td class="ds-cell-main">Tahun {{ item.tahun }}</td>
                <td class="is-num is-sub">{{ rupiah(item.totalSimpanan) }}</td>
                <td class="is-num is-sub">{{ rupiah(item.totalTransaksi) }}</td>
                <td class="is-num">{{ rupiah(item.shuJasaModal) }}</td>
                <td class="is-num">{{ rupiah(item.shuJasaUsaha) }}</td>
                <td class="is-num ds-cell-main">{{ rupiah(item.totalSHU) }}</td>
                <td><StatusBadge :code="item.statusPeriode" /></td>
                <td class="is-action">
                  <RouterLink
                    v-if="item.simpananId"
                    :to="{ name: 'simpanan-detail', params: { id: item.simpananId } }"
                  >
                    Lihat Simpanan
                  </RouterLink>
                  <span v-else class="is-sub">-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.shu-stack {
  display: grid;
  gap: var(--mb-space-6);
}

.stat-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mb-space-4);
}

@media (max-width: 1023px) {
  .stat-grid-3 {
    grid-template-columns: 1fr;
  }
}
</style>
