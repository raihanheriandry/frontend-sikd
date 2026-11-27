<script setup lang="ts">
import { apiService, type PeriodeTutupBuku } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { angkaId, rupiah, tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const { canWrite } = useAccess()

const {
  data: periodeList,
  state,
  retry,
} = useAsync<PeriodeTutupBuku[]>(
  async () => {
    const res = await apiService.getAllPeriodeTutupBuku()
    return res.data.data ?? []
  },
  { immediate: true },
)
</script>

<template>
  <div class="tutup-buku-list-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li aria-current="page">Tutup Buku &amp; SHU</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Tutup Buku &amp; Pembagian SHU</h1>
          </div>
          <p class="ds-page-header__desc">
            Kelola periode tutup buku tahunan, perhitungan alokasi, penetapan, dan pembagian SHU.
          </p>
        </div>
      </div>

      <div v-if="canWrite" class="ds-page-header__actions">
        <RouterLink :to="{ name: 'tutup-buku-create' }" class="ds-btn ds-btn--primary">
          <AppIcon name="plus" :size="16" />
          <span>Buka Periode</span>
        </RouterLink>
      </div>
    </header>

    <div class="tutup-buku-stack">
      <!-- Ringkasan Siklus -->
      <section class="ds-card">
        <div class="ds-card__body">
          <ol class="ds-stepper workflow-stepper" aria-label="Tahapan siklus tutup buku">
            <li class="ds-step">
              <span class="ds-step__dot">1</span>
              <span class="ds-step__text">
                <span class="ds-step__title">Draf</span>
                <span class="ds-step__desc">Parameter tahun &amp; proporsi SHU diatur</span>
              </span>
            </li>
            <li class="ds-step">
              <span class="ds-step__dot">2</span>
              <span class="ds-step__text">
                <span class="ds-step__title">Dihitung</span>
                <span class="ds-step__desc">Alokasi jasa modal &amp; usaha dikalkulasi</span>
              </span>
            </li>
            <li class="ds-step">
              <span class="ds-step__dot">3</span>
              <span class="ds-step__text">
                <span class="ds-step__title">Ditetapkan</span>
                <span class="ds-step__desc">Hasil perhitungan dikunci resmi</span>
              </span>
            </li>
            <li class="ds-step">
              <span class="ds-step__dot">4</span>
              <span class="ds-step__text">
                <span class="ds-step__title">Dibagikan</span>
                <span class="ds-step__desc">Masuk ke simpanan sukarela anggota</span>
              </span>
            </li>
          </ol>
        </div>
      </section>

      <!-- Tabel Periode -->
      <section class="ds-table-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Daftar Periode Tutup Buku</h2>
          <span v-if="periodeList" class="ds-caption">{{ periodeList.length }} periode</span>
        </div>

        <!-- Loading -->
        <div v-if="state === 'loading'" class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>Tahun Buku</th>
                <th class="is-num">Total SHU</th>
                <th>Proporsi</th>
                <th>Status</th>
                <th class="is-num">Penerima</th>
                <th class="is-num">Sisa Pembulatan</th>
                <th>Waktu Penetapan</th>
                <th class="is-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="n in 4" :key="n">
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
          <h3 class="ds-h3">Gagal memuat periode tutup buku</h3>
          <p class="ds-body">Data periode tutup buku belum dapat dimuat saat ini. Silakan coba lagi.</p>
          <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
        </div>

        <!-- Empty -->
        <div v-else-if="!periodeList || periodeList.length === 0" class="ds-empty">
          <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
            <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
          </div>
          <h3 class="ds-h3">Belum ada periode tutup buku</h3>
          <p class="ds-body">
            Buka periode tutup buku baru untuk mulai menghitung dan membagikan SHU tahunan koperasi.
          </p>
          <RouterLink
            v-if="canWrite"
            :to="{ name: 'tutup-buku-create' }"
            class="ds-btn ds-btn--primary"
          >
            <AppIcon name="plus" :size="16" />
            <span>Buka Periode</span>
          </RouterLink>
        </div>

        <!-- Table -->
        <div v-else class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>Tahun Buku</th>
                <th class="is-num">Total SHU</th>
                <th>Proporsi Alokasi</th>
                <th>Status</th>
                <th class="is-num">Penerima</th>
                <th class="is-num">Sisa Pembulatan</th>
                <th>Waktu Penetapan</th>
                <th class="is-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in periodeList" :key="p.id">
                <td>
                  <RouterLink
                    :to="{ name: 'tutup-buku-detail', params: { id: p.id } }"
                    class="ds-cell-main"
                  >
                    Tahun {{ p.tahun }}
                  </RouterLink>
                  <span class="ds-cell-sub ds-code">{{ p.id }}</span>
                </td>
                <td class="is-num ds-cell-main">{{ rupiah(p.totalSHU) }}</td>
                <td class="is-sub">
                  Modal {{ p.persenJasaModal }}% · Usaha {{ p.persenJasaUsaha }}%
                </td>
                <td><StatusBadge :code="p.status" /></td>
                <td class="is-num">
                  {{
                    p.jumlahAnggotaPenerima !== null && p.jumlahAnggotaPenerima !== undefined
                      ? `${angkaId(p.jumlahAnggotaPenerima)} anggota`
                      : '-'
                  }}
                </td>
                <td class="is-num is-sub">
                  {{
                    p.sisaPembulatan !== null && p.sisaPembulatan !== undefined
                      ? rupiah(p.sisaPembulatan)
                      : '-'
                  }}
                </td>
                <td class="is-sub">{{ tanggalWaktu(p.tanggalDitetapkan) }}</td>
                <td class="is-action">
                  <RouterLink :to="{ name: 'tutup-buku-detail', params: { id: p.id } }">
                    Detail
                  </RouterLink>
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
.tutup-buku-stack {
  display: grid;
  gap: var(--mb-space-6);
}

.workflow-stepper {
  margin-bottom: 0;
}
</style>
