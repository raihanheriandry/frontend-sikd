<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type Anggota, type Simpanan } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { rupiah } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const simpananId = computed(() => route.params.id as string)
const simpanan = ref<Simpanan | null>(null)
const anggota = ref<Anggota | null>(null)
const loading = ref(true)
const loadError = ref(false)
const submitting = ref(false)
const validationErrors = ref<Record<string, string>>({})

const form = reactive({
  nominal: 0,
  tanggalSetor: '',
  periode: '',
  keterangan: '',
})

const lockReason = computed<string | null>(() => {
  if (!simpanan.value) return null
  if (simpanan.value.status === 'DIBATALKAN' || simpanan.value.status === 'BATAL') {
    return 'Simpanan yang sudah dibatalkan tidak dapat diubah.'
  }
  if (simpanan.value.jenisSimpanan === 'POKOK') {
    return 'Simpanan pokok bersifat final dan tidak dapat diubah.'
  }
  const ket = (simpanan.value.keterangan || '').toLowerCase()
  if (ket.includes('shu') || ket.includes('sisa hasil usaha')) {
    return 'Simpanan sukarela hasil pembagian SHU tidak dapat diubah.'
  }
  return null
})

const fetchDetail = async () => {
  loading.value = true
  loadError.value = false
  try {
    const res = await apiService.getSimpananById(simpananId.value)
    simpanan.value = res.data.data
    form.nominal = simpanan.value.nominal
    form.tanggalSetor = simpanan.value.tanggalSetor
      ? simpanan.value.tanggalSetor.substring(0, 10)
      : ''
    form.periode = simpanan.value.periode || ''
    form.keterangan = simpanan.value.keterangan || ''

    if (simpanan.value.anggotaId) {
      try {
        const memRes = await apiService.getAnggotaById(simpanan.value.anggotaId)
        anggota.value = memRes.data.data
      } catch {
        // Non-blocking
      }
    }
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  const todayStr = new Date().toISOString().substring(0, 10)
  if (!form.tanggalSetor) {
    validationErrors.value.tanggalSetor = 'Tanggal setor wajib diisi'
    valid = false
  } else if (form.tanggalSetor > todayStr) {
    validationErrors.value.tanggalSetor = 'Tanggal setor tidak boleh berada di masa depan'
    valid = false
  }

  if (simpanan.value?.jenisSimpanan === 'WAJIB') {
    if (!form.nominal || Number(form.nominal) < 20000) {
      validationErrors.value.nominal = 'Nominal simpanan wajib minimal Rp20.000'
      valid = false
    }

    if (!form.periode || !/^\d{4}-(0[1-9]|1[0-2])$/.test(form.periode.trim())) {
      validationErrors.value.periode = 'Periode wajib dalam format YYYY-MM'
      valid = false
    } else {
      const currentYmStr = new Date().toISOString().substring(0, 7)
      if (form.periode > currentYmStr) {
        validationErrors.value.periode = `Periode tidak boleh melebihi bulan berjalan (${currentYmStr})`
        valid = false
      }
      if (anggota.value?.tanggalAktivasi) {
        const aktYmStr = anggota.value.tanggalAktivasi.substring(0, 7)
        if (form.periode < aktYmStr) {
          validationErrors.value.periode = `Periode tidak boleh lebih awal dari bulan tanggal aktivasi (${aktYmStr})`
          valid = false
        }
      }
    }
  } else if (!form.nominal || Number(form.nominal) <= 0) {
    validationErrors.value.nominal = 'Nominal simpanan sukarela harus lebih dari Rp0'
    valid = false
  }

  return valid
}

const handleSubmit = async () => {
  if (!validate()) return

  submitting.value = true
  try {
    const payload: Record<string, any> = {
      nominal: Number(form.nominal),
      tanggalSetor: form.tanggalSetor,
      keterangan: form.keterangan.trim() || null,
    }
    if (simpanan.value?.jenisSimpanan === 'WAJIB') {
      payload.periode = form.periode.trim()
    }

    await apiService.updateSimpanan(simpananId.value, payload)
    toast.success('Simpanan diperbarui', `Koreksi ${simpananId.value} (${rupiah(form.nominal)}) tersimpan.`)
    router.push({ name: 'simpanan-detail', params: { id: simpananId.value } })
  } catch (err: any) {
    if (err?.appError?.fieldErrors) {
      validationErrors.value = { ...err.appError.fieldErrors }
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchDetail()
})
</script>

<template>
  <div class="simpanan-update-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <RouterLink
          :to="{ name: 'simpanan-detail', params: { id: simpananId } }"
          class="ds-icon-btn"
          aria-label="Kembali ke Detail Simpanan"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li><RouterLink :to="{ name: 'simpanan-list' }">Simpanan</RouterLink></li>
            <li>
              <RouterLink :to="{ name: 'simpanan-detail', params: { id: simpananId } }">
                {{ simpananId }}
              </RouterLink>
            </li>
            <li aria-current="page">Ubah Simpanan</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Koreksi Transaksi Simpanan</h1>
            <StatusBadge v-if="simpanan" :code="simpanan.status || 'AKTIF'" />
          </div>
          <p class="ds-page-header__desc">
            Perbarui nominal, tanggal setor, atau periode transaksi. Anggota dan jenis terkunci.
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
        <h2 class="ds-h3">Gagal memuat data simpanan</h2>
        <p class="ds-body">Transaksi belum dapat diambil untuk dikoreksi. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="fetchDetail">Coba Lagi</button>
      </div>
    </section>

    <section v-else-if="simpanan" class="ds-card form-card">
      <div class="ds-card__head">
        <h2 class="ds-h3">Formulir Koreksi Simpanan</h2>
      </div>

      <div class="ds-card__body">
        <div v-if="lockReason" class="ds-alert ds-alert--warning" role="alert">
          <AppIcon name="warning" />
          <div>{{ lockReason }}</div>
        </div>

        <form v-else novalidate @submit.prevent="handleSubmit">
          <div class="ds-form-grid">
            <div class="ds-field">
              <label for="anggotaLocked" class="ds-field__label">Anggota Penyetor</label>
              <input
                id="anggotaLocked"
                type="text"
                class="ds-input"
                :value="`${simpanan.nomorAnggota || simpanan.anggotaId} — ${simpanan.namaAnggota || ''}`"
                disabled
              />
              <div class="ds-field__hint">Anggota penyetor tidak dapat diubah.</div>
            </div>

            <div class="ds-field">
              <label for="jenisLocked" class="ds-field__label">Jenis Simpanan</label>
              <input
                id="jenisLocked"
                type="text"
                class="ds-input"
                :value="simpanan.jenisSimpanan"
                disabled
              />
              <div class="ds-field__hint">Jenis simpanan tidak dapat diubah.</div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': validationErrors.nominal }">
              <label for="nominal" class="ds-field__label">
                Nominal Setoran <span class="ds-field__req">*</span>
              </label>
              <div class="ds-input-group">
                <span class="ds-input-group__addon">Rp</span>
                <input
                  id="nominal"
                  v-model.number="form.nominal"
                  type="number"
                  class="ds-input"
                  :disabled="submitting"
                />
              </div>
              <div class="ds-field__hint">
                {{
                  simpanan.jenisSimpanan === 'WAJIB'
                    ? 'Minimal Rp20.000 untuk simpanan wajib.'
                    : 'Harus lebih dari Rp0.'
                }}
              </div>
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

            <div
              v-if="simpanan.jenisSimpanan === 'WAJIB'"
              class="ds-field"
              :class="{ 'is-invalid': validationErrors.periode }"
            >
              <label for="periode" class="ds-field__label">
                Periode Simpanan Wajib <span class="ds-field__req">*</span>
              </label>
              <input
                id="periode"
                v-model="form.periode"
                type="month"
                class="ds-input"
                :disabled="submitting"
              />
              <div class="ds-field__hint">
                Tidak boleh mendahului bulan aktivasi anggota atau melebihi bulan berjalan.
              </div>
              <div v-if="validationErrors.periode" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.periode }}</span>
              </div>
            </div>

            <div class="ds-field is-full">
              <label for="keterangan" class="ds-field__label">
                Catatan Koreksi <span class="ds-field__opt">(opsional)</span>
              </label>
              <textarea
                id="keterangan"
                v-model="form.keterangan"
                class="ds-textarea"
                placeholder="Tuliskan alasan atau catatan koreksi..."
                :disabled="submitting"
              />
            </div>
          </div>

          <div class="ds-form-actions">
            <RouterLink
              :to="{ name: 'simpanan-detail', params: { id: simpananId } }"
              class="ds-btn ds-btn--secondary"
            >
              Batal
            </RouterLink>
            <button
              type="submit"
              class="ds-btn ds-btn--primary"
              :disabled="submitting"
              :aria-busy="submitting"
            >
              <AppIcon name="check" :size="16" />
              <span>Simpan Koreksi</span>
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
