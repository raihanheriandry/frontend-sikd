<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { api } from '@/services/http'

type DataMap = Record<string, any>

const route = useRoute()
const loading = ref(true)
const error = ref('')
const data = ref<DataMap | null>(null)

function pick(source: DataMap | null, ...keys: string[]) {
  if (!source) return null
  for (const key of keys) {
    const value = source[key]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return null
}

function display(value: unknown) {
  if (value === null || value === undefined || value === '') return '-'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function dateTime(value: unknown) {
  if (!value) return '-'
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return display(value)
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function stops() {
  const value = pick(data.value, 'urutanGerai', 'ruteGerai', 'daftarGerai', 'stops', 'route')
  if (Array.isArray(value)) return value
  if (Array.isArray(data.value?.trip?.urutanGerai)) return data.value.trip.urutanGerai
  if (Array.isArray(data.value?.trip?.stops)) return data.value.trip.stops
  return []
}

async function load() {
  loading.value = true
  error.value = ''
  data.value = null

  try {
    const nomor = encodeURIComponent(String(route.params.nomor))
    const response = await api.kd3.get(`/api/permintaan-gudang/${nomor}/pelacakan`)
    const body = response.data?.data ?? response.data
    if (!body || typeof body !== 'object') {
      throw new Error('Data pelacakan tidak memiliki format yang sesuai.')
    }
    data.value = body as DataMap
  } catch (err: any) {
    error.value =
      err?.response?.data?.message ||
      err?.message ||
      'Pelacakan pengiriman gagal dimuat. Pastikan layanan KD4 tersedia.'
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
        <div class="ds-page-header__icon">
          <svg class="ds-icon3d" viewBox="0 0 64 64">
            <use href="#x3d-kd3" />
          </svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Gerai &amp; Persediaan</li>
            <li><RouterLink to="/permintaan-gudang">Permintaan ke Gudang</RouterLink></li>
            <li aria-current="page">Pelacakan Pengiriman</li>
          </ol>
          <h1 class="ds-h1">Pelacakan Pengiriman</h1>
          <p class="ds-page-header__desc">Nomor Permintaan: {{ route.params.nomor }}</p>
        </div>
      </div>
    </header>

    <div v-if="loading" class="ds-card">
      <p>Memuat informasi pelacakan pengiriman...</p>
    </div>

    <div v-else-if="error" class="ds-card ds-empty ds-empty--error">
      <p>{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
    </div>

    <template v-else-if="data">
      <section class="ds-card">
        <h2 class="ds-h3">Informasi Permintaan</h2>
        <div class="ds-detail-grid">
          <div>
            <span class="ds-field__label">Nomor Permintaan</span>
            <strong>{{ pick(data, 'nomor', 'nomorPermintaan', 'nomorPermintaanGudang') || route.params.nomor }}</strong>
          </div>
          <div>
            <span class="ds-field__label">Status Permintaan</span>
            <strong>{{ display(pick(data, 'statusPermintaan', 'status')) }}</strong>
          </div>
          <div>
            <span class="ds-field__label">Gerai</span>
            <strong>{{ display(pick(data, 'namaGerai', 'geraiNama', 'gerai')) }}</strong>
          </div>
          <div>
            <span class="ds-field__label">Gudang</span>
            <strong>{{ display(pick(data, 'namaGudang', 'gudangNama', 'gudang')) }}</strong>
          </div>
        </div>
      </section>

      <section class="ds-card">
        <h2 class="ds-h3">Informasi Pengiriman</h2>
        <div class="ds-detail-grid">
          <div>
            <span class="ds-field__label">Status Trip</span>
            <strong>{{ display(pick(data, 'statusTrip') ?? pick(data.trip, 'status', 'statusTrip')) }}</strong>
          </div>
          <div>
            <span class="ds-field__label">Kurir</span>
            <strong>{{ display(pick(data, 'namaKurir', 'kurirNama', 'kurir') ?? pick(data.trip, 'namaKurir', 'kurir')) }}</strong>
          </div>
          <div>
            <span class="ds-field__label">Estimasi Tiba</span>
            <strong>{{ dateTime(pick(data, 'estimasiTiba', 'estimatedArrival', 'eta') ?? pick(data.trip, 'estimasiTiba', 'eta')) }}</strong>
          </div>
          <div>
            <span class="ds-field__label">Nomor Trip</span>
            <strong>{{ display(pick(data, 'nomorTrip', 'tripId') ?? pick(data.trip, 'nomor', 'id')) }}</strong>
          </div>
        </div>
      </section>

      <section class="ds-card">
        <h2 class="ds-h3">Urutan Gerai Pengiriman</h2>
        <ol v-if="stops().length" class="ds-timeline">
          <li v-for="(stop, index) in stops()" :key="index" class="ds-timeline__item">
            <div>
              <strong>{{ Number(index) + 1 }}. {{ display(typeof stop === 'object' ? pick(stop, 'namaGerai', 'nama', 'gerai', 'label') : stop) }}</strong>
              <p v-if="typeof stop === 'object'">
                {{ display(pick(stop, 'alamat', 'lokasi')) }}
              </p>
              <p v-if="typeof stop === 'object'">
                Estimasi tiba: {{ dateTime(pick(stop, 'estimasiTiba', 'eta', 'estimatedArrival')) }}
              </p>
              <p v-if="typeof stop === 'object'">
                Status: {{ display(pick(stop, 'status', 'statusKunjungan')) }}
              </p>
            </div>
          </li>
        </ol>
        <p v-else class="ds-empty">Urutan gerai belum tersedia dari layanan KD4.</p>
      </section>

      <section class="ds-card" v-if="data">
        <h2 class="ds-h3">Informasi Tambahan</h2>
        <p v-if="pick(data, 'pesan', 'message', 'keterangan')">
          {{ display(pick(data, 'pesan', 'message', 'keterangan')) }}
        </p>
        <p v-else>Informasi pelacakan ditampilkan berdasarkan data yang dikirim oleh layanan gudang.</p>
      </section>
    </template>

    <div class="ds-table-actions">
      <RouterLink to="/permintaan-gudang" class="ds-btn ds-btn--secondary">
        Kembali ke Permintaan Gudang
      </RouterLink>
    </div>
  </div>
</template>