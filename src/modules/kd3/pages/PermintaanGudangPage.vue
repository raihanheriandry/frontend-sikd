<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { getDaftarGerai, getDaftarPermintaanGudang } from '@/modules/kd3/api'

interface Permintaan {
  id?: string | number
  nomorPermintaan?: string
  nomor?: string
  geraiId?: string
  namaGerai?: string
  namaProduk?: string
  produk?: { nama?: string }
  namaGudang?: string
  gudang?: { nama?: string }
  jumlah?: number
  status?: string
  statusPermintaan?: string
  statusPengiriman?: string
  tanggalPermintaan?: string
  createdAt?: string
  catatan?: string
}

const auth = useAuthStore()
const rows = ref<Permintaan[]>([])
const gerai = ref<Array<{ id: string; nama: string }>>([])
const geraiId = ref(auth.user?.geraiId ?? '')
const status = ref('')
const loading = ref(false)
const error = ref('')

const isKasir = computed(() => auth.user?.role === 'KASIR')

function badgeClass(value?: string) {
  const v = (value ?? '').toUpperCase()
  if (['SELESAI', 'DITERIMA', 'TERKIRIM', 'DISETUJUI'].includes(v)) return 'ds-badge ds-badge--success'
  if (['DITOLAK', 'GAGAL', 'DIBATALKAN'].includes(v)) return 'ds-badge ds-badge--danger'
  if (['DIPROSES', 'DIKIRIM', 'DALAM_PENGIRIMAN'].includes(v)) return 'ds-badge ds-badge--info'
  return 'ds-badge ds-badge--warning'
}

function label(value?: string) {
  return (value || 'MENUNGGU').replaceAll('_', ' ')
}

function tanggal(value?: string) {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('id-ID', { dateStyle: 'medium' })
}

async function load() {
  error.value = ''
  loading.value = true
  try {
    if (!isKasir.value && !geraiId.value) {
      rows.value = []
      error.value = 'Pilih gerai terlebih dahulu untuk melihat permintaan.'
      return
    }

    const data = await getDaftarPermintaanGudang({
      geraiId: geraiId.value,
      ...(status.value ? { status: status.value } : {}),
    })
    rows.value = data as Permintaan[]
  } catch {
    error.value = 'Daftar permintaan gagal dimuat. Periksa koneksi KD3 dan KD4.'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  if (!isKasir.value) {
    try {
      gerai.value = (await getDaftarGerai({ status: true }))
        .filter(g => g.statusAktif)
        .map(g => ({ id: g.id, nama: g.nama }))
    } catch {
      error.value = 'Daftar gerai gagal dimuat.'
    }
  }
  if (geraiId.value) await load()
})
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon">
          <svg class="ds-icon3d" viewBox="0 0 64 64">
            <use href="#x3d-kd3" />
          </svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Gerai &amp; Persediaan</li>
            <li aria-current="page">Permintaan ke Gudang</li>
          </ol>
          <h1 class="ds-h1">Permintaan ke Gudang</h1>
          <p class="ds-page-header__desc">
            Lihat dan pantau permintaan barang dari gerai ke gudang.
          </p>
        </div>
      </div>
      <RouterLink to="/permintaan-gudang/create" class="ds-btn ds-btn--primary">
        <AppIcon name="plus" :size="16" />
        Buat Permintaan
      </RouterLink>
    </header>

    <section class="ds-card">
      <div class="ds-form-grid">
        <label v-if="!isKasir" class="ds-field">
          <span class="ds-field__label">Gerai</span>
          <select v-model="geraiId" class="ds-select">
            <option value="">Pilih gerai</option>
            <option v-for="g in gerai" :key="g.id" :value="g.id">
              {{ g.nama }}
            </option>
          </select>
        </label>
        <label class="ds-field">
          <span class="ds-field__label">Status Permintaan</span>
          <select v-model="status" class="ds-select">
            <option value="">Semua Status</option>
            <option value="MENUNGGU">Menunggu</option>
            <option value="DIPROSES">Diproses</option>
            <option value="DISETUJUI">Disetujui</option>
            <option value="DITOLAK">Ditolak</option>
            <option value="SELESAI">Selesai</option>
          </select>
        </label>
        <div class="ds-field">
          <span class="ds-field__label">&nbsp;</span>
          <button class="ds-btn ds-btn--secondary" :disabled="loading || !geraiId" @click="load">
            Terapkan Filter
          </button>
        </div>
      </div>
    </section>

    <div v-if="error" class="ds-empty ds-empty--error" role="alert">
      <AppIcon name="alert-circle" :size="24" />
      <p>{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
    </div>

    <div v-else-if="loading" class="ds-empty">
      <p>Memuat daftar permintaan...</p>
    </div>

    <section v-else-if="!rows.length" class="ds-empty">
      <AppIcon name="package" :size="32" />
      <h2 class="ds-h3">Belum ada permintaan gudang</h2>
      <p class="ds-body">Permintaan dari gerai akan muncul di halaman ini.</p>
      <RouterLink to="/permintaan-gudang/create" class="ds-btn ds-btn--primary">
        Buat Permintaan
      </RouterLink>
    </section>

    <section v-else class="ds-table-card">
      <div class="ds-table-wrap">
        <table class="ds-table">
          <thead>
            <tr>
              <th>Nomor Permintaan</th>
              <th>Produk</th>
              <th>Gudang</th>
              <th>Jumlah</th>
              <th>Tanggal</th>
              <th>Status Permintaan</th>
              <th>Status Pengiriman</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, index) in rows" :key="item.id ?? item.nomor ?? index">
              <td class="ds-code">{{ item.nomorPermintaan || item.nomor || item.id || '-' }}</td>
              <td>{{ item.namaProduk || item.produk?.nama || '-' }}</td>
              <td>{{ item.namaGudang || item.gudang?.nama || '-' }}</td>
              <td>{{ item.jumlah ?? '-' }}</td>
              <td>{{ tanggal(item.tanggalPermintaan || item.createdAt) }}</td>
              <td>
                <span :class="badgeClass(item.statusPermintaan || item.status)">
                  {{ label(item.statusPermintaan || item.status) }}
                </span>
              </td>
              <td>
                <span :class="badgeClass(item.statusPengiriman)">
                  {{ label(item.statusPengiriman) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>