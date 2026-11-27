<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { apiService } from '@/services/api'
import { useToast } from '@/composables/useToast'
import AppIcon from '@/components/ds/AppIcon.vue'

const router = useRouter()
const toast = useToast()

const form = reactive({
  nama: '',
  nik: '',
  email: '',
  telepon: '',
  alamat: '',
})

const saving = ref(false)
const validationErrors = ref<Record<string, string>>({})

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!form.nama.trim()) {
    validationErrors.value.nama = 'Nama lengkap wajib diisi'
    valid = false
  }

  if (!form.nik.trim()) {
    validationErrors.value.nik = 'NIK wajib diisi'
    valid = false
  } else if (!/^\d{16}$/.test(form.nik.trim())) {
    validationErrors.value.nik = 'NIK harus terdiri dari tepat 16 digit angka'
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
    const res = await apiService.createAnggota({
      nama: form.nama.trim(),
      nik: form.nik.trim(),
      email: form.email.trim(),
      telepon: form.telepon.trim(),
      alamat: form.alamat.trim(),
    })
    const created = res.data.data
    toast.success('Calon anggota didaftarkan', `${created.nomorAnggota} · ${created.nama}`)
    router.push({ name: 'anggota-detail', params: { id: created.id } })
  } catch (err: any) {
    // Jangan reset form; ErrorDialog muncul otomatis dari interceptor api.ts
    if (err?.appError?.fieldErrors) {
      validationErrors.value = { ...err.appError.fieldErrors }
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="anggota-form-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <RouterLink
          :to="{ name: 'anggota-list' }"
          class="ds-icon-btn"
          aria-label="Kembali ke Daftar Anggota"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li><RouterLink :to="{ name: 'anggota-list' }">Anggota</RouterLink></li>
            <li aria-current="page">Tambah Anggota</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Pendaftaran Calon Anggota</h1>
          </div>
          <p class="ds-page-header__desc">
            Isi data identitas calon anggota koperasi. Status awal akan tercatat sebagai Menunggu
            Verifikasi.
          </p>
        </div>
      </div>
    </header>

    <section class="ds-card form-card">
      <div class="ds-card__head">
        <h2 class="ds-h3">Identitas Calon Anggota</h2>
      </div>

      <div class="ds-card__body">
        <form novalidate @submit.prevent="handleSubmit">
          <div class="ds-form-grid">
            <div class="ds-field" :class="{ 'is-invalid': validationErrors.nama }">
              <label for="nama" class="ds-field__label">
                Nama Lengkap <span class="ds-field__req">*</span>
              </label>
              <input
                id="nama"
                v-model="form.nama"
                type="text"
                class="ds-input"
                placeholder="Contoh: Budi Santoso"
                :disabled="saving"
              />
              <div v-if="validationErrors.nama" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.nama }}</span>
              </div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': validationErrors.nik }">
              <label for="nik" class="ds-field__label">
                NIK (16 Digit) <span class="ds-field__req">*</span>
              </label>
              <input
                id="nik"
                v-model="form.nik"
                type="text"
                maxlength="16"
                inputmode="numeric"
                class="ds-input"
                placeholder="Contoh: 3171012345670001"
                :disabled="saving"
              />
              <div class="ds-field__hint">
                Harus tepat 16 digit angka dan unik di antara anggota aktif/proses.
              </div>
              <div v-if="validationErrors.nik" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.nik }}</span>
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
                placeholder="Contoh: budi.santoso@example.com"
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
                placeholder="Contoh: 081234567890"
                :disabled="saving"
              />
              <div class="ds-field__hint">Terdiri dari 10 sampai 15 digit angka.</div>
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
                placeholder="Contoh: Jl. Desa Merah Biru No. 12, RT 01 / RW 02"
                :disabled="saving"
              />
              <div v-if="validationErrors.alamat" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.alamat }}</span>
              </div>
            </div>
          </div>

          <div class="ds-alert ds-alert--info form-notice">
            <AppIcon name="users-three" />
            <div>
              Setelah disimpan, ID dan Nomor Anggota dibangkitkan otomatis dengan status awal
              <strong>Menunggu Verifikasi</strong>.
            </div>
          </div>

          <div class="ds-form-actions">
            <RouterLink :to="{ name: 'anggota-list' }" class="ds-btn ds-btn--secondary">
              Batal
            </RouterLink>
            <button
              type="submit"
              class="ds-btn ds-btn--primary"
              :disabled="saving"
              :aria-busy="saving"
            >
              <AppIcon name="check" :size="16" />
              <span>Daftarkan Anggota</span>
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

.form-notice {
  margin-top: var(--mb-space-5);
}
</style>
