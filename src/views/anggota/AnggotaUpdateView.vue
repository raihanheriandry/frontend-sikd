<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type DetailAnggotaResponse } from '@/services/api'
import { useToast } from '@/composables/useToast'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const anggotaId = computed(() => route.params.id as string)
const anggota = ref<DetailAnggotaResponse | null>(null)
const loading = ref(true)
const loadError = ref(false)
const saving = ref(false)
const validationErrors = ref<Record<string, string>>({})

const form = reactive({
  nama: '',
  email: '',
  telepon: '',
  alamat: '',
})

const isLockedStatus = computed(
  () =>
    anggota.value !== null &&
    ['DITOLAK', 'KELUAR'].includes(anggota.value.statusKeanggotaan),
)

const fetchAnggota = async () => {
  loading.value = true
  loadError.value = false
  try {
    const res = await apiService.getAnggotaById(anggotaId.value)
    anggota.value = res.data.data
    form.nama = anggota.value.nama
    form.email = anggota.value.email
    form.telepon = anggota.value.telepon
    form.alamat = anggota.value.alamat
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!form.nama.trim()) {
    validationErrors.value.nama = 'Nama lengkap wajib diisi'
    valid = false
  }

  if (!form.email.trim()) {
    validationErrors.value.email = 'Email wajib diisi'
    valid = false
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    validationErrors.value.email = 'Format email tidak valid'
    valid = false
  }

  if (!form.telepon.trim()) {
    validationErrors.value.telepon = 'Nomor telepon wajib diisi'
    valid = false
  } else if (!/^\d{10,15}$/.test(form.telepon.trim())) {
    validationErrors.value.telepon = 'Nomor telepon harus terdiri dari 10 sampai 15 digit angka'
    valid = false
  }

  if (!form.alamat.trim()) {
    validationErrors.value.alamat = 'Alamat wajib diisi'
    valid = false
  }

  return valid
}

const handleSubmit = async () => {
  if (!validate()) return

  saving.value = true
  try {
    await apiService.updateAnggota(anggotaId.value, {
      nama: form.nama.trim(),
      email: form.email.trim(),
      telepon: form.telepon.trim(),
      alamat: form.alamat.trim(),
    })
    toast.success('Data anggota diperbarui', `Perubahan untuk ${form.nama.trim()} telah disimpan.`)
    router.push({ name: 'anggota-detail', params: { id: anggotaId.value } })
  } catch (err: any) {
    if (err?.appError?.fieldErrors) {
      validationErrors.value = { ...err.appError.fieldErrors }
    }
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  fetchAnggota()
})
</script>

<template>
  <div class="anggota-update-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <RouterLink
          :to="{ name: 'anggota-detail', params: { id: anggotaId } }"
          class="ds-icon-btn"
          aria-label="Kembali ke Detail Anggota"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li><RouterLink :to="{ name: 'anggota-list' }">Anggota</RouterLink></li>
            <li>
              <RouterLink :to="{ name: 'anggota-detail', params: { id: anggotaId } }">
                {{ anggota?.id || anggotaId }}
              </RouterLink>
            </li>
            <li aria-current="page">Ubah Data</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Ubah Data Anggota</h1>
            <StatusBadge v-if="anggota" :code="anggota.statusKeanggotaan" />
          </div>
          <p class="ds-page-header__desc">
            Perbarui informasi kontak dan alamat anggota. ID, nomor anggota, dan NIK bersifat tetap.
          </p>
        </div>
      </div>
    </header>

    <section v-if="loading" class="ds-card form-card">
      <div class="ds-card__body form-skeleton">
        <span v-for="n in 5" :key="n" class="ds-skeleton" style="width: 75%; height: 22px" />
      </div>
    </section>

    <section v-else-if="loadError" class="ds-card form-card">
      <div class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat data anggota</h2>
        <p class="ds-body">Data anggota belum dapat diambil untuk diubah. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="fetchAnggota">Coba Lagi</button>
      </div>
    </section>

    <section v-else-if="anggota" class="ds-card form-card">
      <div class="ds-card__head">
        <h2 class="ds-h3">Formulir Perubahan Data</h2>
      </div>

      <div class="ds-card__body">
        <div v-if="isLockedStatus" class="ds-alert ds-alert--warning" role="alert">
          <AppIcon name="warning" />
          <div>
            Data anggota berstatus <strong>{{ anggota.statusKeanggotaan }}</strong> tidak dapat
            diubah.
          </div>
        </div>

        <form v-else novalidate @submit.prevent="handleSubmit">
          <div class="ds-form-grid">
            <div class="ds-field">
              <label for="idAnggota" class="ds-field__label">ID Anggota</label>
              <input id="idAnggota" type="text" class="ds-input" :value="anggota.id" disabled />
            </div>

            <div class="ds-field">
              <label for="nomorAnggota" class="ds-field__label">Nomor Anggota</label>
              <input
                id="nomorAnggota"
                type="text"
                class="ds-input"
                :value="anggota.nomorAnggota"
                disabled
              />
            </div>

            <div class="ds-field is-full">
              <label for="nik" class="ds-field__label">NIK</label>
              <input id="nik" type="text" class="ds-input" :value="anggota.nik" disabled />
              <div class="ds-field__hint">NIK bersifat permanen dan tidak dapat diubah.</div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': validationErrors.nama }">
              <label for="nama" class="ds-field__label">
                Nama Lengkap <span class="ds-field__req">*</span>
              </label>
              <input
                id="nama"
                v-model="form.nama"
                type="text"
                class="ds-input"
                :disabled="saving"
              />
              <div v-if="validationErrors.nama" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.nama }}</span>
              </div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': validationErrors.email }">
              <label for="email" class="ds-field__label">
                Alamat Email <span class="ds-field__req">*</span>
              </label>
              <input
                id="email"
                v-model="form.email"
                type="email"
                class="ds-input"
                :disabled="saving"
              />
              <div v-if="validationErrors.email" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.email }}</span>
              </div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': validationErrors.telepon }">
              <label for="telepon" class="ds-field__label">
                Nomor Telepon <span class="ds-field__req">*</span>
              </label>
              <input
                id="telepon"
                v-model="form.telepon"
                type="text"
                maxlength="15"
                inputmode="tel"
                class="ds-input"
                :disabled="saving"
              />
              <div v-if="validationErrors.telepon" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.telepon }}</span>
              </div>
            </div>

            <div class="ds-field is-full" :class="{ 'is-invalid': validationErrors.alamat }">
              <label for="alamat" class="ds-field__label">
                Alamat Lengkap <span class="ds-field__req">*</span>
              </label>
              <textarea
                id="alamat"
                v-model="form.alamat"
                class="ds-textarea"
                :disabled="saving"
              />
              <div v-if="validationErrors.alamat" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.alamat }}</span>
              </div>
            </div>
          </div>

          <div class="ds-form-actions">
            <RouterLink
              :to="{ name: 'anggota-detail', params: { id: anggotaId } }"
              class="ds-btn ds-btn--secondary"
            >
              Batal
            </RouterLink>
            <button
              type="submit"
              class="ds-btn ds-btn--primary"
              :disabled="saving"
              :aria-busy="saving"
            >
              <AppIcon name="check" :size="16" />
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  </div>
</template>

<style scoped>
.form-card {
  max-width: 820px;
}

.form-skeleton {
  display: grid;
  gap: var(--mb-space-4);
}
</style>
