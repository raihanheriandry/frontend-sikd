<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { useAccess } from '@/composables/useAccess'
import { getDetailProduk, type ProdukDetail } from '@/modules/kd3/api'
import { rupiah } from '@/utils/format'

const route = useRoute()
const { canWrite } = useAccess()
const data = ref<ProdukDetail | null>(null)
const loading = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await getDetailProduk(String(route.params.id))
  } catch {
    error.value = 'Data detail produk belum dapat diambil. Periksa koneksi backend, lalu coba lagi.'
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
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li><RouterLink to="/produk">Daftar Produk</RouterLink></li><li aria-current="page">Detail Produk</li></ol>
          <h1 class="ds-h1">Detail Produk</h1>
          <p class="ds-page-header__desc">Informasi produk dan persediaan di setiap gerai.</p>
        </div>
      </div>
      <RouterLink v-if="canWrite && data?.produk.statusAktif" :to="`/produk/${data.produk.id}/update`" class="ds-btn ds-btn--secondary">Ubah Produk</RouterLink>
    </header>

    <div v-if="loading" class="ds-card ds-empty"><p>Memuat detail produk...</p></div>
    <div v-else-if="error" class="ds-card ds-empty ds-empty--error">
      <AppIcon name="cloud-slash" :size="32" />
      <h2 class="ds-h3">Gagal memuat detail produk</h2>
      <p class="ds-body">{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
    </div>
    <template v-else-if="data">
      <section class="ds-card">
        <div class="ds-card__head">
          <div><h2 class="ds-h3">{{ data.produk.nama }}</h2><p class="ds-cell-sub ds-code">{{ data.produk.kodeProduk }}</p></div>
          <StatusBadge :code="data.produk.statusAktif ? 'AKTIF' : 'NONAKTIF'" />
        </div>
        <div class="ds-stat-grid">
          <article class="ds-stat"><span class="ds-stat__label">Harga Normal</span><strong>{{ rupiah(data.produk.hargaNormal) }}</strong></article>
          <article class="ds-stat"><span class="ds-stat__label">Harga Anggota</span><strong>{{ rupiah(data.produk.hargaAnggota) }}</strong></article>
        </div>
      </section>

      <section class="ds-table-card">
        <div class="ds-card__head"><div><h2 class="ds-h3">Stok per Gerai</h2><p class="ds-cell-sub">Jumlah persediaan produk pada setiap gerai.</p></div></div>
        <div v-if="!data.stokGerai?.length" class="ds-empty"><p>Belum ada data stok untuk produk ini.</p></div>
        <div v-else class="ds-table-wrap">
          <table class="ds-table">
            <thead><tr><th>No</th><th>Kode Gerai</th><th>Nama Gerai</th><th>Jumlah Stok</th></tr></thead>
            <tbody>
              <tr v-for="(stok,index) in data.stokGerai" :key="stok.id">
                <td>{{ index + 1 }}</td><td class="ds-code">{{ stok.gerai.kodeGerai }}</td>
                <td class="ds-cell-main">{{ stok.gerai.nama }}</td><td>{{ stok.jumlah }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <div class="ds-form-actions">
        <RouterLink to="/produk" class="ds-btn ds-btn--secondary">Kembali ke Daftar Produk</RouterLink>
      </div>
    </template>
  </div>
</template>