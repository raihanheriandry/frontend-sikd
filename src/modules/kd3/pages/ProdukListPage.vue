<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { useAccess } from '@/composables/useAccess'
import { getDaftarProduk, type ProdukItem } from '@/modules/kd3/api'
import { rupiah } from '@/utils/format'

const { canWrite } = useAccess()
const rows = ref<ProdukItem[]>([])
const search = ref('')
const status = ref('ALL')
const loading = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await getDaftarProduk({
      search: search.value.trim() || undefined,
      status: status.value === 'ALL' ? undefined : status.value === 'AKTIF',
    })
  } catch {
    error.value = 'Data produk belum dapat diambil. Periksa koneksi backend, lalu coba lagi.'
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
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li aria-current="page">Daftar Produk</li></ol>
          <h1 class="ds-h1">Daftar Produk</h1>
          <p class="ds-page-header__desc">Kelola informasi dan harga produk koperasi.</p>
        </div>
      </div>
      <RouterLink v-if="canWrite" to="/produk/create" class="ds-btn ds-btn--primary">
        <AppIcon name="plus" :size="16" /> Tambah Produk
      </RouterLink>
    </header>

    <section class="ds-table-card">
      <div class="ds-toolbar">
        <form class="ds-search ds-toolbar__search" @submit.prevent="load">
          <AppIcon name="magnifying-glass" :size="16" />
          <input v-model="search" class="ds-input" placeholder="Cari kode atau nama produk" aria-label="Cari produk" />
        </form>
        <div class="ds-toolbar__filters">
          <select v-model="status" class="ds-select" aria-label="Filter status produk">
            <option value="ALL">Semua Status</option>
            <option value="AKTIF">Aktif</option>
            <option value="NONAKTIF">Nonaktif</option>
          </select>
          <button class="ds-btn ds-btn--secondary ds-btn--sm" type="button" @click="load">Cari</button>
        </div>
      </div>

      <div v-if="loading" class="ds-empty"><p>Memuat daftar produk...</p></div>
      <div v-else-if="error" class="ds-empty ds-empty--error">
        <AppIcon name="cloud-slash" :size="32" />
        <h2 class="ds-h3">Gagal memuat daftar produk</h2>
        <p class="ds-body">{{ error }}</p>
        <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
      </div>
      <div v-else-if="!rows.length" class="ds-empty">
        <h2 class="ds-h3">Tidak ada produk ditemukan</h2>
        <p class="ds-body">Coba ubah kata kunci atau filter status.</p>
      </div>
      <div v-else class="ds-table-wrap">
        <table class="ds-table">
          <thead><tr><th>No</th><th>Kode Produk</th><th>Nama Produk</th><th>Harga Normal</th><th>Harga Anggota</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            <tr v-for="(item,index) in rows" :key="item.id">
              <td>{{ index + 1 }}</td>
              <td class="ds-code">{{ item.kodeProduk }}</td>
              <td class="ds-cell-main">{{ item.nama }}</td>
              <td>{{ rupiah(item.hargaNormal) }}</td>
              <td>{{ rupiah(item.hargaAnggota) }}</td>
              <td><StatusBadge :code="item.statusAktif ? 'AKTIF' : 'NONAKTIF'" /></td>
              <td><div class="ds-table-actions">
                <RouterLink :to="`/produk/${item.id}`" class="ds-btn ds-btn--secondary ds-btn--sm">Detail</RouterLink>
                <RouterLink v-if="canWrite && item.statusAktif" :to="`/produk/${item.id}/update`" class="ds-btn ds-btn--secondary ds-btn--sm">Ubah</RouterLink>
              </div></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>