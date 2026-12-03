<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/services/http'

interface PengaturanRetur {
  batasHariRetur: number
  batasPersetujuan: number
  diubahOleh?: string
  updatedAt?: string
}

const auth = useAuthStore()

const isAdmin = computed(() =>
  ['ADMIN', 'PENGURUS'].includes(auth.user?.role || ''),
)

const data = ref<PengaturanRetur | null>(null)
const batasHariRetur = ref<number | null>(null)
const batasPersetujuan = ref<number | null>(null)

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const success = ref('')
const validationErrors = ref<Record<string, string>>({})

const dirty = computed(() =>
  data.value !== null &&
  (
    batasHariRetur.value !== data.value.batasHariRetur ||
    batasPersetujuan.value !== data.value.batasPersetujuan
  ),
)

function uang(value?: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function tanggal(value?: string) {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })
}

function validate(): boolean {
  const errors: Record<string, string> = {}

  if (
    batasHariRetur.value === null ||
    !Number.isInteger(batasHariRetur.value)
  ) {
    errors.batasHariRetur = 'Batas hari retur wajib berupa bilangan bulat.'
  } else if (
    batasHariRetur.value < 1 ||
    batasHariRetur.value > 30
  ) {
    errors.batasHariRetur = 'Batas hari retur harus antara 1 sampai 30 hari.'
  }

  if (
    batasPersetujuan.value === null ||
    !Number.isInteger(batasPersetujuan.value)
  ) {
    errors.batasPersetujuan = 'Batas nilai persetujuan wajib berupa bilangan bulat.'
  } else if (batasPersetujuan.value < 0) {
    errors.batasPersetujuan = 'Batas nilai persetujuan tidak boleh negatif.'
  }

  validationErrors.value = errors
  return Object.keys(errors).length === 0
}

async function load() {
  loading.value = true
  error.value = ''
  success.value = ''

  try {
    const response = await api.kd3.get('/api/pengaturan-retur')
    const result = response.data?.data ?? response.data

    data.value = result
    batasHariRetur.value = Number(result.batasHariRetur)
    batasPersetujuan.value = Number(result.batasPersetujuan)
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } }
      message?: string
    }
    error.value =
      err.response?.data?.message ||
      err.message ||
      'Pengaturan retur gagal dimuat. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

async function simpan() {
  error.value = ''
  success.value = ''

  if (!isAdmin.value) {
    error.value = 'Hanya Admin dan Pengurus yang dapat mengubah pengaturan.'
    return
  }

  if (!validate()) return

  saving.value = true

  try {
    const response = await api.kd3.put('/api/pengaturan-retur', {
      batasHariRetur: batasHariRetur.value,
      batasPersetujuan: batasPersetujuan.value,
    })

    const result = response.data?.data ?? response.data
    data.value = result
    batasHariRetur.value = Number(result.batasHariRetur)
    batasPersetujuan.value = Number(result.batasPersetujuan)
    validationErrors.value = {}
    success.value = 'Pengaturan retur berhasil disimpan.'
  } catch (e: unknown) {
    const err = e as {
      response?: {
        data?: {
          message?: string
          errors?: Record<string, string>
        }
      }
      message?: string
    }

    const responseData = err.response?.data
    validationErrors.value = responseData?.errors || {}
    error.value =
      responseData?.message ||
      err.message ||
      'Pengaturan retur gagal disimpan.'
  } finally {
    saving.value = false
  }
}

function resetForm() {
  if (!data.value) return
  batasHariRetur.value = data.value.batasHariRetur
  batasPersetujuan.value = data.value.batasPersetujuan
  validationErrors.value = {}
  error.value = ''
  success.value = ''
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
            <li aria-current="page">Pengaturan Retur</li>
          </ol>
          <h1 class="ds-h1">Pengaturan Retur</h1>
          <p class="ds-page-header__desc">
            Atur batas waktu pengajuan retur dan nilai yang memerlukan persetujuan.
          </p>
        </div>
      </div>
    </header>

    <div v-if="loading" class="ds-card ds-empty">
      <p>Memuat pengaturan retur...</p>
    </div>

    <div v-else-if="error && !data" class="ds-card ds-empty ds-empty--error">
      <AppIcon name="alert-circle" :size="24" />
      <p>{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">
        Coba Lagi
      </button>
    </div>

    <template v-else-if="data">
      <section class="ds-card">
        <div class="ds-section-heading">
          <div>
            <h2 class="ds-h3">Batas Pengajuan Retur</h2>
            <p class="ds-body">
              Tentukan maksimal jumlah hari sejak transaksi agar retur dapat diajukan.
            </p>
          </div>
          <span class="ds-badge ds-badge--info">1–30 hari</span>
        </div>

        <label class="ds-field">
          <span class="ds-field__label">Batas Hari Retur</span>
          <div class="ds-input-group">
            <input
              v-model.number="batasHariRetur"
              type="number"
              min="1"
              max="30"
              step="1"
              class="ds-input"
              :disabled="!isAdmin || saving"
              :aria-invalid="!!validationErrors.batasHariRetur"
            />
            <span class="ds-input-group__suffix">Hari</span>
          </div>
          <span
            v-if="validationErrors.batasHariRetur"
            class="ds-field__error"
          >
            {{ validationErrors.batasHariRetur }}
          </span>
          <span v-else class="ds-field__hint">
            Nilai yang diperbolehkan adalah 1 sampai 30 hari.
          </span>
        </label>
      </section>

      <section class="ds-card">
        <div class="ds-section-heading">
          <div>
            <h2 class="ds-h3">Batas Nilai Persetujuan</h2>
            <p class="ds-body">
              Tentukan nilai batas persetujuan retur sesuai kebijakan koperasi.
            </p>
          </div>
        </div>

        <label class="ds-field">
          <span class="ds-field__label">Batas Persetujuan</span>
          <div class="ds-input-group">
            <span class="ds-input-group__prefix">Rp</span>
            <input
              v-model.number="batasPersetujuan"
              type="number"
              min="0"
              step="1"
              class="ds-input"
              :disabled="!isAdmin || saving"
              :aria-invalid="!!validationErrors.batasPersetujuan"
            />
          </div>
          <span
            v-if="validationErrors.batasPersetujuan"
            class="ds-field__error"
          >
            {{ validationErrors.batasPersetujuan }}
          </span>
          <span v-else class="ds-field__hint">
            Nilai batas saat ini: {{ uang(data.batasPersetujuan) }}.
          </span>
        </label>
      </section>

      <div v-if="error" class="ds-empty ds-empty--error" role="alert">
        <AppIcon name="alert-circle" :size="20" />
        <p>{{ error }}</p>
      </div>

      <div v-if="success" class="ds-empty" role="status">
        <AppIcon name="check-circle" :size="20" />
        <p>{{ success }}</p>
      </div>

      <section class="ds-card">
        <div class="ds-section-heading">
          <div>
            <h2 class="ds-h3">Informasi Pengaturan</h2>
            <p class="ds-body">
              Pengaturan terakhir yang tersimpan di sistem.
            </p>
          </div>
        </div>

        <div class="ds-detail-grid">
          <div>
            <span class="ds-field__label">Batas Hari Retur</span>
            <strong>{{ data.batasHariRetur }} hari</strong>
          </div>
          <div>
            <span class="ds-field__label">Batas Nilai Persetujuan</span>
            <strong>{{ uang(data.batasPersetujuan) }}</strong>
          </div>
          <div>
            <span class="ds-field__label">Diubah Oleh</span>
            <strong>{{ data.diubahOleh || '-' }}</strong>
          </div>
          <div>
            <span class="ds-field__label">Terakhir Diperbarui</span>
            <strong>{{ tanggal(data.updatedAt) }}</strong>
          </div>
        </div>
      </section>

      <div class="ds-form-actions">
        <button
          v-if="isAdmin"
          class="ds-btn ds-btn--secondary"
          :disabled="saving || !dirty"
          @click="resetForm"
        >
          Reset Perubahan
        </button>

        <button
          v-if="isAdmin"
          class="ds-btn ds-btn--primary"
          :disabled="saving || !dirty"
          @click="simpan"
        >
          {{ saving ? 'Menyimpan...' : 'Simpan Pengaturan' }}
        </button>

        <span v-else class="ds-field__hint">
          Anda memiliki akses lihat saja. Hubungi Admin atau Pengurus untuk mengubah pengaturan.
        </span>
      </div>
    </template>
  </div>
</template>