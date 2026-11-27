<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type Anggota } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { rupiah } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const initialAnggotaId = (route.query.anggotaId as string) || ''

const form = reactive({
  anggotaId: initialAnggotaId,
  nominal: 100000,
  tanggalSetor: new Date().toISOString().substring(0, 10),
})

const eligibleAnggota = ref<Anggota[]>([])
const loadingAnggota = ref(true)
const loadError = ref(false)
const submitting = ref(false)
const validationErrors = ref<Record<string, string>>({})

const fetchEligibleAnggota = async () => {
  loadingAnggota.value = true
  loadError.value = false
  try {
    const res = await apiService.getAllAnggota(undefined, 'MENUNGGU_SETORAN_POKOK')
    eligibleAnggota.value = res.data.data ?? []

    if (initialAnggotaId && !eligibleAnggota.value.some((a) => a.id === initialAnggotaId)) {
      try {
        const single = await apiService.getAnggotaById(initialAnggotaId)
        if (single.data.data.statusKeanggotaan === 'MENUNGGU_SETORAN_POKOK') {
          eligibleAnggota.value.push(single.data.data)
        }
      } catch {
        // Non-blocking
      }
    }
  } catch {
    loadError.value = true
  } finally {
    loadingAnggota.value = false
  }
}

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!form.anggotaId) {
    validationErrors.value.anggotaId = 'Pilih anggota yang akan membayar simpanan pokok'
    valid = false
  }

  if (!form.nominal || Number(form.nominal) < 100000) {
    validationErrors.value.nominal = 'Nominal simpanan pokok minimal Rp100.000'
    valid = false
  }

  const todayStr = new Date().toISOString().substring(0, 10)
  if (!form.tanggalSetor) {
    validationErrors.value.tanggalSetor = 'Tanggal setor wajib diisi'
    valid = false
  } else if (form.tanggalSetor > todayStr) {
    validationErrors.value.tanggalSetor = 'Tanggal setor tidak boleh berada di masa depan'
    valid = false
  }

  return valid
}

const handleSubmit = async () => {
  if (!validate()) return

  submitting.value = true
  try {
    const res = await apiService.createSimpananPokok({
      anggotaId: form.anggotaId,
      nominal: Number(form.nominal),
      tanggalSetor: form.tanggalSetor,
    })
    const saved = res.data.data
    toast.success(
      'Simpanan pokok dicatat',
      `Setoran ${rupiah(saved.nominal)} berhasil dan anggota kini berstatus Aktif.`,
    )
    router.push({ name: 'anggota-detail', params: { id: saved.anggotaId } })
  } catch (err: any) {
    if (err?.appError?.fieldErrors) {
      validationErrors.value = { ...err.appError.fieldErrors }
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchEligibleAnggota()
})
</script>

<template>
  <div class="simpanan-pokok-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <RouterLink
          :to="{ name: 'simpanan-list' }"
          class="ds-icon-btn"
          aria-label="Kembali ke Daftar Simpanan"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li><RouterLink :to="{ name: 'simpanan-list' }">Simpanan</RouterLink></li>
            <li aria-current="page">Catat Simpanan Pokok</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Catat Simpanan Pokok</h1>
          </div>
          <p class="ds-page-header__desc">
            Setoran awal minimal Rp100.000 untuk mengaktifkan calon anggota koperasi.
          </p>
        </div>
      </div>
    </header>

    <section class="ds-card form-card">
      <div class="ds-card__head">
        <h2 class="ds-h3">Formulir Simpanan Pokok</h2>
      </div>

      <div class="ds-card__body">
        <div v-if="loadingAnggota" class="form-skeleton">
          <span v-for="n in 4" :key="n" class="ds-skeleton" style="width: 75%; height: 22px" />
        </div>

        <div v-else-if="loadError" class="ds-empty ds-empty--error">
          <div class="ds-empty__icon" aria-hidden="true">
            <AppIcon name="cloud-slash" :size="34" />
          </div>
          <h3 class="ds-h3">Gagal memuat daftar anggota</h3>
          <p class="ds-body">Daftar anggota menunggu setoran pokok belum dapat dimuat.</p>
          <button type="button" class="ds-btn ds-btn--primary" @click="fetchEligibleAnggota">
            Coba Lagi
          </button>
        </div>

        <div v-else-if="eligibleAnggota.length === 0" class="ds-empty">
          <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
            <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
          </div>
          <h3 class="ds-h3">Tidak ada anggota menunggu setoran pokok</h3>
          <p class="ds-body">
            Verifikasi pendaftaran calon anggota terlebih dahulu sebelum mencatat simpanan pokok.
          </p>
          <RouterLink
            :to="{ name: 'anggota-list', query: { status: 'MENUNGGU_VERIFIKASI' } }"
            class="ds-btn ds-btn--secondary"
          >
            Lihat Calon Anggota
          </RouterLink>
        </div>

        <form v-else novalidate @submit.prevent="handleSubmit">
          <div class="ds-form-grid">
            <div class="ds-field is-full" :class="{ 'is-invalid': validationErrors.anggotaId }">
              <label for="anggotaId" class="ds-field__label">
                Anggota <span class="ds-field__req">*</span>
              </label>
              <select
                id="anggotaId"
                v-model="form.anggotaId"
                class="ds-select"
                :disabled="submitting"
              >
                <option value="" disabled>Pilih calon anggota (Menunggu Setoran Pokok)</option>
                <option v-for="a in eligibleAnggota" :key="a.id" :value="a.id">
                  {{ a.nomorAnggota }} — {{ a.nama }} (NIK: {{ a.nik }})
                </option>
              </select>
              <div v-if="validationErrors.anggotaId" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.anggotaId }}</span>
              </div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': validationErrors.nominal }">
              <label for="nominal" class="ds-field__label">
                Nominal Simpanan Pokok <span class="ds-field__req">*</span>
              </label>
              <div class="ds-input-group">
                <span class="ds-input-group__addon">Rp</span>
                <input
                  id="nominal"
                  v-model.number="form.nominal"
                  type="number"
                  min="100000"
                  step="1"
                  class="ds-input"
                  :disabled="submitting"
                />
              </div>
              <div class="ds-field__hint">Minimal Rp100.000.</div>
              <div v-if="validationErrors.nominal" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.nominal }}</span>
              </div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': validationErrors.tanggalSetor }">
              <label for="tanggalSetor" class="ds-field__label">
                Tanggal Setor <span class="ds-field__req">*</span>
              </label>
              <input
                id="tanggalSetor"
                v-model="form.tanggalSetor"
                type="date"
                class="ds-input"
                :disabled="submitting"
              />
              <div class="ds-field__hint">Tanggal setor tidak boleh berada di masa depan.</div>
              <div v-if="validationErrors.tanggalSetor" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.tanggalSetor }}</span>
              </div>
            </div>
          </div>

          <div class="ds-alert ds-alert--info form-notice">
            <AppIcon name="check" />
            <div>
              Setelah disimpan, status anggota berubah otomatis menjadi <strong>Aktif</strong> dan
              tanggal aktivasi dicatat oleh sistem.
            </div>
          </div>

          <div class="ds-form-actions">
            <RouterLink :to="{ name: 'simpanan-list' }" class="ds-btn ds-btn--secondary">
              Batal
            </RouterLink>
            <button
              type="submit"
              class="ds-btn ds-btn--primary"
              :disabled="submitting"
              :aria-busy="submitting"
            >
              <AppIcon name="check" :size="16" />
              <span>Catat &amp; Aktifkan Anggota</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  </div>
</template>

<style scoped>
.form-card {
  max-width: 780px;
}

.form-skeleton {
  display: grid;
  gap: var(--mb-space-4);
}

.form-notice {
  margin-top: var(--mb-space-5);
}
</style>
