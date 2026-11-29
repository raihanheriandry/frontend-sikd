<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { useToast } from '@/composables/useToast'
import { getDetailGerai, createGerai, updateGerai } from '@/modules/kd3/api'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const isEdit = computed(() => Boolean(route.params.id))
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const errors = ref<Record<string, string>>({})

const form = ref({
  kodeGerai: '',
  nama: '',
  alamat: '',
  latitude: '',
  longitude: '',
})

onMounted(async () => {
  if (!isEdit.value) return
  loading.value = true
  try {
    const result = await getDetailGerai(String(route.params.id))
    const gerai = result.gerai
    form.value = {
      kodeGerai: gerai.kodeGerai,
      nama: gerai.nama,
      alamat: gerai.alamat ?? '',
      latitude: gerai.latitude == null ? '' : String(gerai.latitude),
      longitude: gerai.longitude == null ? '' : String(gerai.longitude),
    }
  } catch {
    error.value = 'Data gerai tidak dapat dimuat. Periksa koneksi backend, lalu coba lagi.'
  } finally {
    loading.value = false
  }
})

function validate() {
  const next: Record<string, string> = {}
  if (!isEdit.value && !form.value.kodeGerai.trim()) next.kodeGerai = 'Kode gerai wajib diisi.'
  if (!form.value.nama.trim()) next.nama = 'Nama gerai wajib diisi.'

  const lat = form.value.latitude.trim()
  const lon = form.value.longitude.trim()
  if (lat && (!Number.isFinite(Number(lat)) || Number(lat) < -90 || Number(lat) > 90)) {
    next.latitude = 'Latitude harus berupa angka antara -90 sampai 90.'
  }
  if (lon && (!Number.isFinite(Number(lon)) || Number(lon) < -180 || Number(lon) > 180)) {
    next.longitude = 'Longitude harus berupa angka antara -180 sampai 180.'
  }

  errors.value = next
  return Object.keys(next).length === 0
}

async function submit() {
  if (!validate()) return
  saving.value = true
  error.value = ''
  try {
    const payload = {
      ...(isEdit.value ? {} : { kodeGerai: form.value.kodeGerai.trim() }),
      nama: form.value.nama.trim(),
      alamat: form.value.alamat.trim(),
      latitude: form.value.latitude.trim() ? Number(form.value.latitude) : null,
      longitude: form.value.longitude.trim() ? Number(form.value.longitude) : null,
    }
    const saved = isEdit.value
      ? await updateGerai(String(route.params.id), payload)
      : await createGerai(payload)

    toast.success(isEdit.value ? 'Gerai berhasil diperbarui' : 'Gerai berhasil ditambahkan', saved.nama)
    await router.push(`/gerai/${saved.id}`)
  } catch {
    error.value = 'Data gerai gagal disimpan. Periksa kembali isian dan koneksi backend.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd3" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Gerai &amp; Persediaan</li>
            <li><RouterLink to="/gerai">Daftar Gerai</RouterLink></li>
            <li aria-current="page">{{ isEdit ? 'Ubah Gerai' : 'Tambah Gerai' }}</li>
          </ol>
          <h1 class="ds-h1">{{ isEdit ? 'Ubah Gerai' : 'Tambah Gerai' }}</h1>
          <p class="ds-page-header__desc">Lengkapi informasi gerai koperasi.</p>
        </div>
      </div>
    </header>

    <section class="ds-card">
      <div v-if="loading" class="ds-empty"><p>Memuat data gerai...</p></div>
      <div v-else-if="error && isEdit" class="ds-empty ds-empty--error">
        <AppIcon name="cloud-slash" :size="32" />
        <p>{{ error }}</p>
        <button class="ds-btn ds-btn--primary" type="button" @click="router.go(0)">Coba Lagi</button>
      </div>
      <form v-else class="ds-form" @submit.prevent="submit" novalidate>
        <div v-if="error" class="ds-empty ds-empty--error">{{ error }}</div>

        <div v-if="!isEdit" class="ds-field">
          <label class="ds-field__label" for="kodeGerai">Kode Gerai <span>*</span></label>
          <input id="kodeGerai" v-model="form.kodeGerai" class="ds-input" placeholder="Contoh: GR-001" />
          <small v-if="errors.kodeGerai" class="ds-field__error">{{ errors.kodeGerai }}</small>
        </div>

        <div class="ds-field">
          <label class="ds-field__label" for="nama">Nama Gerai <span>*</span></label>
          <input id="nama" v-model="form.nama" class="ds-input" placeholder="Masukkan nama gerai" />
          <small v-if="errors.nama" class="ds-field__error">{{ errors.nama }}</small>
        </div>

        <div class="ds-field">
          <label class="ds-field__label" for="alamat">Alamat</label>
          <textarea id="alamat" v-model="form.alamat" class="ds-input" rows="3" placeholder="Masukkan alamat gerai"></textarea>
        </div>

        <div class="ds-form-grid">
          <div class="ds-field">
            <label class="ds-field__label" for="latitude">Latitude</label>
            <input id="latitude" v-model="form.latitude" class="ds-input" inputmode="decimal" placeholder="-6.200000" />
            <small v-if="errors.latitude" class="ds-field__error">{{ errors.latitude }}</small>
            <small v-else class="ds-field__hint">Rentang -90 sampai 90.</small>
          </div>
          <div class="ds-field">
            <label class="ds-field__label" for="longitude">Longitude</label>
            <input id="longitude" v-model="form.longitude" class="ds-input" inputmode="decimal" placeholder="106.816666" />
            <small v-if="errors.longitude" class="ds-field__error">{{ errors.longitude }}</small>
            <small v-else class="ds-field__hint">Rentang -180 sampai 180.</small>
          </div>
        </div>

        <div class="ds-form-actions">
          <RouterLink to="/gerai" class="ds-btn ds-btn--secondary">Batal</RouterLink>
          <button class="ds-btn ds-btn--primary" type="submit" :disabled="saving">
            {{ saving ? 'Menyimpan...' : 'Simpan' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>