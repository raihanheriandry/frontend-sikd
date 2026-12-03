<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { useAccess } from '@/composables/useAccess'
import { useAuthStore } from '@/stores/auth'
import { getPersediaanGerai, getDaftarGerai, getDaftarProduk, type PersediaanItem, type GeraiItem, type ProdukItem } from '@/modules/kd3/api'

const { isScoped } = useAccess()
const auth = useAuthStore()
const rows = ref<PersediaanItem[]>([])
const gerai = ref<GeraiItem[]>([])
const produk = ref<ProdukItem[]>([])
const geraiId = ref('')
const produkId = ref('')
const sort = ref('JUMLAH_ASC')
const loading = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await getPersediaanGerai({
      geraiId: isScoped.value ? undefined : (geraiId.value || undefined),
      produkId: produkId.value || undefined,
      sort: sort.value,
    })
  } catch {
    error.value = 'Data persediaan belum dapat diambil. Periksa koneksi backend, lalu coba lagi.'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    const [g,p] = await Promise.all([getDaftarGerai(),getDaftarProduk()])
    gerai.value = g
    produk.value = p
  } catch {
    // Daftar filter dapat dimuat ulang saat backend tersedia.
  }
  await load()
})
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon"><svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd3" /></svg></div>
        <div>
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li aria-current="page">Persediaan</li></ol>
          <h1 class="ds-h1">Persediaan</h1>
          <p class="ds-page-header__desc">Pantau jumlah stok produk di setiap gerai.</p>
        </div>
      </div>
      <div class="ds-table-actions">
        <RouterLink to="/mutasi-stok/create" class="ds-btn ds-btn--secondary">Catat Mutasi</RouterLink>
        <RouterLink to="/permintaan-gudang/create" class="ds-btn ds-btn--primary">
          <AppIcon name="package" :size="16" /> Ajukan ke Gudang
        </RouterLink>
      </div>
    </header>

    <section class="ds-table-card">
      <div class="ds-toolbar">
        <div class="ds-toolbar__filters">
          <select v-model="geraiId" class="ds-select" :disabled="isScoped" aria-label="Filter gerai">
            <option value="">{{ isScoped ? 'Gerai Saya' : 'Semua Gerai' }}</option>
            <option v-for="g in gerai" :key="g.id" :value="g.id">{{ g.nama }}</option>
          </select>
          <select v-model="produkId" class="ds-select" aria-label="Filter produk">
            <option value="">Semua Produk</option>
            <option v-for="p in produk" :key="p.id" :value="p.id">{{ p.nama }}</option>
          </select>
          <select v-model="sort" class="ds-select" aria-label="Urutkan persediaan">
            <option value="JUMLAH_ASC">Stok Terendah</option>
            <option value="JUMLAH_DESC">Stok Tertinggi</option>
            <option value="PRODUK_ASC">Nama Produk A–Z</option>
            <option value="PRODUK_DESC">Nama Produk Z–A</option>
          </select>
          <button class="ds-btn ds-btn--secondary ds-btn--sm" @click="load">Terapkan</button>
        </div>
      </div>

      <div v-if="loading" class="ds-empty"><p>Memuat data persediaan...</p></div>
      <div v-else-if="error" class="ds-empty ds-empty--error">
        <AppIcon name="cloud-slash" :size="32" />
        <h2 class="ds-h3">Gagal memuat persediaan</h2>
        <p class="ds-body">{{ error }}</p>
        <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
      </div>
      <div v-else-if="!rows.length" class="ds-empty">
        <h2 class="ds-h3">Belum ada data persediaan</h2>
        <p class="ds-body">Data stok akan muncul setelah tersedia dari backend.</p>
      </div>
      <div v-else class="ds-table-wrap">
        <table class="ds-table">
          <thead><tr><th>No</th><th>Gerai</th><th>Kode Produk</th><th>Nama Produk</th><th>Jumlah Stok</th></tr></thead>
          <tbody>
            <tr v-for="(item,index) in rows" :key="item.id">
              <td>{{ index + 1 }}</td>
              <td>{{ item.gerai?.nama || '-' }}</td>
              <td class="ds-code">{{ item.produk?.kodeProduk || '-' }}</td>
              <td class="ds-cell-main">{{ item.produk?.nama || '-' }}</td>
              <td>{{ item.jumlah ?? 0 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>