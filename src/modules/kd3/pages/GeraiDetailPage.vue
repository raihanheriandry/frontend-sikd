<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { useAccess } from '@/composables/useAccess'
import { getDetailGerai, type GeraiDetail } from '@/modules/kd3/api'
import { rupiah, tanggalWaktu } from '@/utils/format'

const route = useRoute()
const { canWrite } = useAccess()
const data = ref<GeraiDetail | null>(null)
const loading = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await getDetailGerai(String(route.params.id))
  } catch {
    error.value = 'Data detail gerai belum dapat diambil. Periksa koneksi backend, lalu coba lagi.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon"><svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd3" /></svg></div>
        <div>
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li><RouterLink to="/gerai">Daftar Gerai</RouterLink></li><li aria-current="page">Detail Gerai</li></ol>
          <h1 class="ds-h1">Detail Gerai</h1>
          <p class="ds-page-header__desc">Informasi gerai, kondisi stok, dan aktivitas transaksi terbaru.</p>
        </div>
      </div>
      <template v-if="data">
        <RouterLink v-if="canWrite && data.gerai.statusAktif" :to="`/gerai/${data.gerai.id}/update`" class="ds-btn ds-btn--secondary">Ubah Gerai</RouterLink>
      </template>
    </header>

    <div v-if="loading" class="ds-card ds-empty"><p>Memuat detail gerai...</p></div>
    <div v-else-if="error" class="ds-card ds-empty ds-empty--error">
      <AppIcon name="cloud-slash" :size="32" />
      <h2 class="ds-h3">Gagal memuat detail gerai</h2>
      <p class="ds-body">{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
    </div>

    <template v-else-if="data">
      <section class="ds-card">
        <div class="ds-card__head">
          <div><h2 class="ds-h3">{{ data.gerai.nama }}</h2><p class="ds-cell-sub">{{ data.gerai.kodeGerai }}</p></div>
          <StatusBadge :code="data.gerai.statusAktif ? 'AKTIF' : 'NONAKTIF'" />
        </div>
        <div class="ds-form-grid">
          <div class="ds-field"><span class="ds-field__label">Alamat</span><p>{{ data.gerai.alamat || '-' }}</p></div>
          <div class="ds-field"><span class="ds-field__label">ID Gerai</span><p class="ds-code">{{ data.gerai.id }}</p></div>
          <div class="ds-field"><span class="ds-field__label">Latitude</span><p>{{ data.gerai.latitude ?? '-' }}</p></div>
          <div class="ds-field"><span class="ds-field__label">Longitude</span><p>{{ data.gerai.longitude ?? '-' }}</p></div>
        </div>
      </section>

      <section class="ds-stat-grid">
        <article class="ds-stat"><span class="ds-stat__label">Jumlah Stok Gerai</span><strong>{{ data.jumlahStokGerai }}</strong></article>
        <article class="ds-stat"><span class="ds-stat__label">Produk dengan Stok</span><strong>{{ data.jumlahProdukDenganStok }}</strong></article>
      </section>

      <section class="ds-table-card">
        <div class="ds-card__head"><div><h2 class="ds-h3">Lima Transaksi Terbaru</h2><p class="ds-cell-sub">Riwayat transaksi penjualan pada gerai ini.</p></div></div>
        <div v-if="!data.transaksiTerbaru?.length" class="ds-empty"><p>Belum ada transaksi pada gerai ini.</p></div>
        <div v-else class="ds-table-wrap">
          <table class="ds-table">
            <thead><tr><th>ID Transaksi</th><th>Tanggal</th><th>Anggota</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              <tr v-for="trx in data.transaksiTerbaru" :key="trx.id">
                <td class="ds-code">{{ trx.id }}</td>
                <td>{{ trx.tanggalTransaksi ? tanggalWaktu(trx.tanggalTransaksi) : '-' }}</td>
                <td>{{ trx.anggotaId || '-' }}</td>
                <td>{{ rupiah(trx.total ?? 0) }}</td>
                <td><StatusBadge :code="trx.status || '-'" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="ds-form-actions">
        <RouterLink to="/gerai" class="ds-btn ds-btn--secondary">Kembali ke Daftar Gerai</RouterLink>
        <RouterLink v-if="data.gerai.statusAktif" :to="`/permintaan-gudang/create?geraiId=${data.gerai.id}`" class="ds-btn ds-btn--primary">
          <AppIcon name="package" :size="16" /> Ajukan ke Gudang
        </RouterLink>
      </div>
    </template>
  </div>
</template>