<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { useAccess } from '@/composables/useAccess'
import { useAuthStore } from '@/stores/auth'
import {
  getDaftarGerai, getDaftarPenjualan,
  type GeraiItem, type PenjualanItem,
} from '@/modules/kd3/api'
import { rupiah } from '@/utils/format'

const { isScoped } = useAccess()
const auth = useAuthStore()
const canCreate = computed(() => ['ADMIN', 'KASIR'].includes(auth.user?.role ?? ''))
const rows = ref<PenjualanItem[]>([])
const gerai = ref<GeraiItem[]>([])
const geraiId = ref('')
const status = ref('')
const metodePembayaran = ref('')
const startDate = ref('')
const endDate = ref('')
const minTotal = ref<number | null>(null)
const maxTotal = ref<number | null>(null)
const searchInput = ref('')
const loading = ref(false)
const error = ref('')

function tanggal(value?: string | null) {
  if (!value) return '-'
  return new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

async function load() {
  error.value = ''
  if (startDate.value && endDate.value && startDate.value > endDate.value) {
    error.value = 'Tanggal awal tidak boleh melebihi tanggal akhir.'
    return
  }
  if (minTotal.value !== null && maxTotal.value !== null && minTotal.value > maxTotal.value) {
    error.value = 'Minimum total tidak boleh lebih besar dari maksimum total.'
    return
  }
  loading.value = true
  try {
    rows.value = await getDaftarPenjualan({
      geraiId: isScoped.value ? undefined : (geraiId.value || undefined),
      status: status.value || undefined,
      metodePembayaran: metodePembayaran.value || undefined,
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
      minTotal: minTotal.value ?? undefined,
      maxTotal: maxTotal.value ?? undefined,
      search: searchInput.value.trim() || undefined,
    })
  } catch {
    error.value = 'Daftar penjualan gagal dimuat. Periksa koneksi backend, lalu coba lagi.'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try { gerai.value = await getDaftarGerai() } catch { /* filter tetap tersedia */ }
  await load()
})
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon"><svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd3" /></svg></div>
        <div>
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li aria-current="page">Penjualan</li></ol>
          <h1 class="ds-h1">Daftar Penjualan</h1>
          <p class="ds-page-header__desc">Lihat transaksi penjualan dan informasi pembayarannya.</p>
        </div>
      </div>
      <RouterLink v-if="canCreate" to="/penjualan/create" class="ds-btn ds-btn--primary">
        <AppIcon name="plus" :size="16" /> Transaksi Baru
      </RouterLink>
    </header>

    <section class="ds-table-card">
      <div class="ds-toolbar">
        <div class="ds-toolbar__filters">
          <input v-model="searchInput" class="ds-input" placeholder="Cari ID atau anggota..." @keyup.enter="load" />
          <select v-model="geraiId" class="ds-select" :disabled="isScoped">
            <option value="">{{ isScoped ? 'Gerai Saya' : 'Semua Gerai' }}</option>
            <option v-for="g in gerai" :key="g.id" :value="g.id">{{ g.nama }}</option>
          </select>
          <select v-model="status" class="ds-select">
            <option value="">Semua Status</option>
            <option value="SELESAI">Selesai</option>
            <option value="DIBATALKAN">Dibatalkan</option>
          </select>
          <select v-model="metodePembayaran" class="ds-select">
            <option value="">Semua Metode</option>
            <option value="TUNAI">Tunai</option>
            <option value="TEMPO">Tempo</option>
          </select>
        </div>
        <div class="ds-toolbar__filters">
          <label class="ds-field"><span class="ds-field__label">Dari tanggal</span><input v-model="startDate" class="ds-input" type="date" /></label>
          <label class="ds-field"><span class="ds-field__label">Sampai tanggal</span><input v-model="endDate" class="ds-input" type="date" /></label>
          <label class="ds-field"><span class="ds-field__label">Minimum total</span><input v-model.number="minTotal" class="ds-input" type="number" min="0" placeholder="0" /></label>
          <label class="ds-field"><span class="ds-field__label">Maksimum total</span><input v-model.number="maxTotal" class="ds-input" type="number" min="0" placeholder="Tidak dibatasi" /></label>
          <button class="ds-btn ds-btn--secondary ds-btn--sm" @click="load">Terapkan Filter</button>
        </div>
      </div>

      <div v-if="error" class="ds-empty ds-empty--error" role="alert">
        <AppIcon name="cloud-slash" :size="28" />
        <p>{{ error }}</p>
        <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
      </div>
      <div v-else-if="loading" class="ds-empty"><p>Memuat daftar penjualan...</p></div>
      <div v-else-if="!rows.length" class="ds-empty">
        <h2 class="ds-h3">Belum ada transaksi penjualan</h2>
        <p class="ds-body">Transaksi akan ditampilkan di sini setelah tersedia.</p>
      </div>
      <div v-else class="ds-table-wrap">
        <table class="ds-table">
          <thead><tr><th>ID Transaksi</th><th>Tanggal</th><th>Gerai</th><th>Anggota</th><th>Metode</th><th>Total</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            <tr v-for="item in rows" :key="item.id">
              <td class="ds-code">{{ item.id }}</td>
              <td>{{ tanggal(item.tanggalTransaksi) }}</td>
              <td>{{ item.gerai?.nama || '-' }}</td>
              <td>{{ item.namaAnggota || item.nomorAnggota || item.anggotaId || '-' }}</td>
              <td>
                <span>{{ item.metodePembayaran || '-' }}</span>
                <small v-if="item.metodePembayaran === 'TEMPO' && item.klaimId" class="ds-body">Klaim: {{ item.klaimId }}</small>
              </td>
              <td>{{ rupiah(item.total ?? 0) }}</td>
              <td><StatusBadge :code="item.status || 'UNKNOWN'" /></td>
              <td><RouterLink class="ds-link" :to="`/penjualan/${item.id}`">Lihat Detail</RouterLink></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>