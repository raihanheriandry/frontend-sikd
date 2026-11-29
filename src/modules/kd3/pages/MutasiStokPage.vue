<script setup lang="ts">
import { ref, onMounted } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { useAccess } from '@/composables/useAccess'
import { getDaftarGerai, getDaftarProduk, getRiwayatMutasi, type GeraiItem, type ProdukItem, type MutasiStokItem } from '@/modules/kd3/api'

const { isScoped } = useAccess()
const gerai = ref<GeraiItem[]>([])
const produk = ref<ProdukItem[]>([])
const rows = ref<MutasiStokItem[]>([])
const geraiId = ref('')
const produkId = ref('')
const jenis = ref('')
const sumber = ref('')
const startDate = ref('')
const endDate = ref('')
const loading = ref(false)
const error = ref('')

function tanggal(value: string) {
  if (!value) return '-'
  return new Date(value).toLocaleString('id-ID', {
    dateStyle: 'medium', timeStyle: 'short',
  })
}

async function load() {
  loading.value = true
  error.value = ''
  if (startDate.value && endDate.value && startDate.value > endDate.value) {
    error.value = 'Tanggal awal tidak boleh melebihi tanggal akhir.'
    loading.value = false
    return
  }
  try {
    rows.value = await getRiwayatMutasi({
      geraiId: isScoped.value ? undefined : (geraiId.value || undefined),
      produkId: produkId.value || undefined,
      jenis: jenis.value || undefined,
      sumber: sumber.value || undefined,
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    })
  } catch {
    error.value = 'Riwayat mutasi belum dapat diambil. Periksa koneksi backend, lalu coba lagi.'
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
    // Filter tetap dapat digunakan setelah koneksi backend tersedia.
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
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li aria-current="page">Riwayat Mutasi</li></ol>
          <h1 class="ds-h1">Riwayat Mutasi Stok</h1>
          <p class="ds-page-header__desc">Lihat riwayat perubahan stok produk di gerai.</p>
        </div>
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
          <select v-model="jenis" class="ds-select" aria-label="Filter jenis mutasi">
            <option value="">Semua Jenis</option>
            <option value="MASUK">Masuk</option>
            <option value="KELUAR">Keluar</option>
            <option value="PENYESUAIAN">Penyesuaian</option>
          </select>
          <select v-model="sumber" class="ds-select" aria-label="Filter sumber mutasi">
            <option value="">Semua Sumber</option>
            <option value="MANUAL">Manual</option>
            <option value="PENJUALAN">Penjualan</option>
            <option value="PENGIRIMAN_GUDANG">Pengiriman Gudang</option>
            <option value="RETUR">Retur</option>
          </select>
        </div>
        <div class="ds-toolbar__filters">
          <label class="ds-field"><span class="ds-field__label">Dari tanggal</span><input v-model="startDate" class="ds-input" type="date" /></label>
          <label class="ds-field"><span class="ds-field__label">Sampai tanggal</span><input v-model="endDate" class="ds-input" type="date" /></label>
          <button class="ds-btn ds-btn--secondary ds-btn--sm" @click="load">Terapkan Filter</button>
        </div>
      </div>

      <div v-if="loading" class="ds-empty"><p>Memuat riwayat mutasi...</p></div>
      <div v-else-if="error" class="ds-empty ds-empty--error">
        <AppIcon name="cloud-slash" :size="32" />
        <h2 class="ds-h3">Gagal memuat riwayat mutasi</h2>
        <p class="ds-body">{{ error }}</p>
        <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
      </div>
      <div v-else-if="!rows.length" class="ds-empty">
        <h2 class="ds-h3">Belum ada riwayat mutasi</h2>
        <p class="ds-body">Riwayat perubahan stok akan muncul di sini.</p>
      </div>
      <div v-else class="ds-table-wrap">
        <table class="ds-table">
          <thead><tr><th>Tanggal</th><th>Gerai</th><th>Produk</th><th>Jenis</th><th>Jumlah</th><th>Sebelum</th><th>Sesudah</th><th>Sumber</th><th>Keterangan</th></tr></thead>
          <tbody>
            <tr v-for="item in rows" :key="item.id">
              <td>{{ tanggal(item.tanggalMutasi) }}</td>
              <td>{{ item.gerai?.nama || '-' }}</td>
              <td>{{ item.produk?.nama || '-' }}</td>
              <td><StatusBadge :code="item.jenis" /></td>
              <td>{{ item.jumlah }}</td>
              <td>{{ item.stokSebelum }}</td>
              <td>{{ item.stokSesudah }}</td>
              <td>
                <span v-if="item.sumber === 'PENGIRIMAN_GUDANG'" class="ds-badge ds-badge--info">PENGIRIMAN GUDANG</span>
                <StatusBadge v-else :code="item.sumber || 'LAINNYA'" />
              </td>
              <td>{{ item.keterangan || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>