<script setup lang="ts">
import AppIcon from '@/components/ds/AppIcon.vue'
import { useAsync } from '@/composables/useAsync'
import { getGeraiDashboard } from '@/modules/kd3/api'
import { periode, rupiah } from '@/utils/format'

const { data, loading, error, retry } = useAsync(getGeraiDashboard, {
  immediate: true,
  isEmpty: () => false,
})

const statistics = [
  { key: 'omzet', label: 'Total Omzet Selesai', icon: 'wallet', format: 'money' },
  { key: 'tunai', label: 'Omzet Tunai', icon: 'cash', format: 'money' },
  { key: 'tempo', label: 'Omzet Tempo', icon: 'clock', format: 'money' },
  { key: 'transaksi', label: 'Transaksi Selesai', icon: 'cart', format: 'number' },
  { key: 'gerai', label: 'Gerai Aktif', icon: 'kd3', format: 'number' },
  { key: 'produk', label: 'Produk Aktif', icon: 'box', format: 'number' },
] as const

function statisticValue(key: typeof statistics[number]['key']): string {
  if (!data.value) return '-'

  switch (key) {
    case 'omzet':
      return rupiah(data.value.totalOmzetSelesai)
    case 'tunai':
      return rupiah(data.value.omzetTunai)
    case 'tempo':
      return rupiah(data.value.omzetTempo)
    case 'transaksi':
      return String(data.value.jumlahTransaksiSelesai)
    case 'gerai':
      return String(data.value.jumlahGeraiAktif)
    case 'produk':
      return String(data.value.jumlahProdukAktif)
  }
}
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <span class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64">
            <use href="#x3d-kd3" />
          </svg>
        </span>

        <div>
          <ol class="ds-breadcrumb">
            <li>Gerai &amp; Persediaan</li>
            <li aria-current="page">Beranda Gerai</li>
          </ol>

          <div class="ds-page-header__title">
            <h1>Beranda Gerai</h1>
          </div>

          <p class="ds-page-header__desc">
            Ringkasan omzet, aktivitas penjualan, dan kondisi stok gerai.
          </p>
        </div>
      </div>
    </header>

    <section aria-label="Ringkasan gerai">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 class="ds-h2">Ringkasan Bulan Berjalan</h2>
          <p v-if="data" class="text-fg-secondary text-sm">
            Periode {{ periode(data.bulan) }}
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <template v-if="loading">
          <div v-for="item in 6" :key="item" class="ds-stat" aria-hidden="true">
            <span class="ds-skeleton" style="width: 48%" />
            <span class="ds-skeleton" style="width: 72%; height: 28px" />
            <span class="ds-skeleton" style="width: 38%" />
          </div>
        </template>

        <template v-else-if="data">
          <article
            v-for="item in statistics"
            :key="item.key"
            class="ds-stat ds-mod ds-mod--kd3"
          >
            <div class="ds-stat__top ds-stat__top--3d">
              <span class="ds-stat__label">{{ item.label }}</span>
              <svg class="ds-icon3d" viewBox="0 0 64 64" aria-hidden="true">
                <use :href="`#x3d-${item.icon}`" />
              </svg>
            </div>
            <div class="ds-stat__value ds-stat__value--live">
              {{ statisticValue(item.key) }}
            </div>
            <div class="ds-stat__foot">
              Data bulan berjalan
            </div>
          </article>
        </template>
      </div>
    </section>

    <section class="mt-6" aria-labelledby="stok-terendah-title">
      <div class="ds-card">
        <div class="ds-card__head">
          <div>
            <h2 id="stok-terendah-title" class="ds-h2">Lima Stok Terendah</h2>
            <p class="text-fg-secondary text-sm">
              Produk aktif dengan jumlah stok paling sedikit.
            </p>
          </div>
          <span class="ds-chip">
            {{ data?.stokTerendah.length ?? 0 }} produk
          </span>
        </div>

        <div v-if="loading" class="p-5 flex flex-col gap-3" aria-label="Memuat data stok">
          <span v-for="item in 5" :key="item" class="ds-skeleton" style="height: 40px" />
        </div>

        <div v-else-if="error" class="p-5">
          <div class="ds-empty ds-mod ds-mod--kd3 ds-empty--error" role="alert">
            <span class="ds-empty__icon">
              <AppIcon name="cloud-slash" :size="34" />
            </span>
            <h3>Gagal memuat ringkasan gerai</h3>
            <p>Data belum dapat diambil. Periksa koneksi backend, lalu coba lagi.</p>
            <button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="retry">
              Coba Lagi
            </button>
          </div>
        </div>

        <template v-else-if="data">
          <div v-if="data.stokTerendah.length" class="ds-table-wrap">
            <table class="ds-table">
              <thead>
                <tr>
                  <th scope="col">No.</th>
                  <th scope="col">Nama Produk</th>
                  <th scope="col">Gerai</th>
                  <th scope="col" class="is-num">Jumlah Stok</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in data.stokTerendah" :key="`${item.produkId}-${item.geraiId}`">
                  <td>{{ index + 1 }}</td>
                  <td>
                    <span class="ds-cell-main">{{ item.namaProduk }}</span>
                  </td>
                  <td>{{ item.namaGerai }}</td>
                  <td class="is-num">
                    <strong>{{ item.jumlah ?? 0 }}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-else class="ds-empty ds-mod ds-mod--kd3">
            <span class="ds-empty__icon ds-empty__icon--3d">
              <svg class="ds-icon3d" viewBox="0 0 64 64" aria-hidden="true">
                <use href="#x3d-box" />
              </svg>
            </span>
            <h3>Belum ada data stok</h3>
            <p>Data stok produk aktif akan muncul di sini setelah tersedia.</p>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>