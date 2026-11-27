<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type Anggota } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { rupiah, tanggal } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const initialAnggotaId = (route.query.anggotaId as string) || ''
const initialJenis =
  (route.query.jenis as string)?.toUpperCase() === 'SUKARELA' ? 'SUKARELA' : 'WAJIB'

const form = reactive<{
  anggotaId: string
  jenisSimpanan: 'WAJIB' | 'SUKARELA'
  nominal: number
  tanggalSetor: string
  periode: string
}>({
  anggotaId: initialAnggotaId,
  jenisSimpanan: initialJenis,
  nominal: initialJenis === 'WAJIB' ? 20000 : 50000,
  tanggalSetor: new Date().toISOString().substring(0, 10),
  periode: initialJenis === 'WAJIB' ? new Date().toISOString().substring(0, 7) : '',
})

const anggotaList = ref<Anggota[]>([])
const loadingAnggota = ref(true)
const submitting = ref(false)
const validationErrors = ref<Record<string, string>>({})

const eligibleAnggota = computed(() => {
  if (form.jenisSimpanan === 'SUKARELA') {
    return anggotaList.value.filter((a) => a.statusKeanggotaan === 'AKTIF')
  }
  return anggotaList.value
})

const selectedAnggota = computed(
  () => anggotaList.value.find((a) => a.id === form.anggotaId) ?? null,
)

const fetchAnggota = async () => {
  loadingAnggota.value = true
  try {
    const [resAktif, resNonaktif] = await Promise.all([
      apiService.getAllAnggota(undefined, 'AKTIF'),
      apiService.getAllAnggota(undefined, 'NONAKTIF'),
    ])
    const combined = [...(resAktif.data.data ?? []), ...(resNonaktif.data.data ?? [])]
    combined.sort((a, b) => a.nama.localeCompare(b.nama))
    anggotaList.value = combined
  } catch {
    // Pop-up ErrorDialog ditangani interceptor api.ts
  } finally {
    loadingAnggota.value = false
  }
}

watch(
  () => form.anggotaId,
  () => {
    if (selectedAnggota.value?.statusKeanggotaan === 'NONAKTIF') {
      form.jenisSimpanan = 'WAJIB'
    }
  },
)

watch(
  () => form.jenisSimpanan,
  (newJenis) => {
    if (newJenis === 'WAJIB') {
      if (form.nominal < 20000) form.nominal = 20000
      if (!form.periode) form.periode = new Date().toISOString().substring(0, 7)
    } else {
      form.periode = ''
      if (selectedAnggota.value?.statusKeanggotaan === 'NONAKTIF') {
        form.anggotaId = ''
      }
      if (form.nominal <= 0) form.nominal = 50000
    }
  },
)

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!form.anggotaId) {
    validationErrors.value.anggotaId = 'Pilih anggota penyetor'
    valid = false
  }

  if (selectedAnggota.value?.statusKeanggotaan === 'NONAKTIF' && form.jenisSimpanan !== 'WAJIB') {
    validationErrors.value.jenisSimpanan =
      'Anggota Nonaktif hanya diperbolehkan menyetor Simpanan Wajib'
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

  if (form.jenisSimpanan === 'WAJIB') {
    if (!form.nominal || Number(form.nominal) < 20000) {
      validationErrors.value.nominal = 'Nominal simpanan wajib minimal Rp20.000'
      valid = false
    }

    if (!form.periode || !/^\d{4}-(0[1-9]|1[0-2])$/.test(form.periode.trim())) {
      validationErrors.value.periode = 'Periode wajib dipilih dalam format YYYY-MM'
      valid = false
    } else {
      const currentYmStr = new Date().toISOString().substring(0, 7)
      if (form.periode > currentYmStr) {
        validationErrors.value.periode = `Periode tidak boleh melebihi bulan berjalan (${currentYmStr})`
        valid = false
      }
      if (selectedAnggota.value?.tanggalAktivasi) {
        const aktYmStr = selectedAnggota.value.tanggalAktivasi.substring(0, 7)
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
    // Aturan Revisi PBI-BE-KD1-21: SUKARELA tidak boleh menyertakan field periode
    const payload: {
      anggotaId: string
      jenisSimpanan: 'WAJIB' | 'SUKARELA'
      nominal: number
      tanggalSetor: string
      periode?: string
    } = {
      anggotaId: form.anggotaId,
      jenisSimpanan: form.jenisSimpanan,
      nominal: Number(form.nominal),
      tanggalSetor: form.tanggalSetor,
    }
    if (form.jenisSimpanan === 'WAJIB') {
      payload.periode = form.periode.trim()
    }

    const res = await apiService.createSimpanan(payload)
    const saved = res.data.data
    toast.success('Simpanan dicatat', `${saved.id} · ${rupiah(saved.nominal)}`)
    router.push({ name: 'simpanan-detail', params: { id: saved.id } })
  } catch (err: any) {
    if (err?.appError?.fieldErrors) {
      validationErrors.value = { ...err.appError.fieldErrors }
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchAnggota()
})
</script>

<template>
  <div class="simpanan-create-page">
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
            <li aria-current="page">Catat Simpanan</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Catat Simpanan Wajib &amp; Sukarela</h1>
          </div>
          <p class="ds-page-header__desc">
            Catat setoran iuran bulanan wajib atau tabungan sukarela anggota koperasi.
          </p>
        </div>
      </div>
    </header>

    <section class="ds-card form-card">
      <div class="ds-card__head">
        <h2 class="ds-h3">Detail Setoran Simpanan</h2>
      </div>

      <div class="ds-card__body">
        <form novalidate @submit.prevent="handleSubmit">
          <div class="ds-form-grid">
            <!-- Jenis Simpanan -->
            <div class="ds-field is-full" :class="{ 'is-invalid': validationErrors.jenisSimpanan }">
              <span class="ds-field__label">
                Jenis Simpanan <span class="ds-field__req">*</span>
              </span>
              <div class="ds-choice-group">
                <label class="ds-choice">
                  <input
                    v-model="form.jenisSimpanan"
                    type="radio"
                    name="jenisSimpanan"
                    value="WAJIB"
                    :disabled="submitting"
                  />
                  <span class="ds-choice__icon" aria-hidden="true">
                    <AppIcon name="calendar-blank" :size="18" />
                  </span>
                  <span>
                    <span class="ds-body-strong">Simpanan Wajib</span>
                    <span class="ds-caption choice-desc">Iuran rutin per periode bulan, min Rp20.000</span>
                  </span>
                </label>

                <label
                  class="ds-choice"
                  :class="{ 'is-choice-disabled': selectedAnggota?.statusKeanggotaan === 'NONAKTIF' }"
                >
                  <input
                    v-model="form.jenisSimpanan"
                    type="radio"
                    name="jenisSimpanan"
                    value="SUKARELA"
                    :disabled="submitting || selectedAnggota?.statusKeanggotaan === 'NONAKTIF'"
                  />
                  <span class="ds-choice__icon" aria-hidden="true">
                    <AppIcon name="wallet" :size="18" />
                  </span>
                  <span>
                    <span class="ds-body-strong">Simpanan Sukarela</span>
                    <span class="ds-caption choice-desc">Tabungan fleksibel anggota aktif, tanpa periode</span>
                  </span>
                </label>
              </div>
              <div
                v-if="selectedAnggota?.statusKeanggotaan === 'NONAKTIF'"
                class="ds-field__hint"
              >
                Anggota Nonaktif hanya dapat menyetor Simpanan Wajib untuk melunasi tunggakan.
              </div>
              <div v-if="validationErrors.jenisSimpanan" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.jenisSimpanan }}</span>
              </div>
            </div>

            <!-- Pilih Anggota -->
            <div class="ds-field is-full" :class="{ 'is-invalid': validationErrors.anggotaId }">
              <label for="anggotaId" class="ds-field__label">
                Anggota Penyetor <span class="ds-field__req">*</span>
              </label>
              <select
                id="anggotaId"
                v-model="form.anggotaId"
                class="ds-select"
                :disabled="loadingAnggota || submitting"
              >
                <option value="" disabled>
                  {{
                    loadingAnggota
                      ? 'Memuat daftar anggota...'
                      : form.jenisSimpanan === 'WAJIB'
                        ? 'Pilih anggota (Aktif atau Nonaktif)'
                        : 'Pilih anggota (Aktif)'
                  }}
                </option>
                <option v-for="a in eligibleAnggota" :key="a.id" :value="a.id">
                  {{ a.nomorAnggota }} — {{ a.nama }} ({{ a.statusKeanggotaan }})
                </option>
              </select>
              <div v-if="selectedAnggota" class="ds-rule">
                <span>Status: {{ selectedAnggota.statusKeanggotaan }}</span>
                <b v-if="selectedAnggota.tanggalAktivasi">
                  Aktivasi: {{ tanggal(selectedAnggota.tanggalAktivasi) }}
                </b>
              </div>
              <div v-if="validationErrors.anggotaId" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.anggotaId }}</span>
              </div>
            </div>

            <!-- Periode (hanya WAJIB) -->
            <div
              v-if="form.jenisSimpanan === 'WAJIB'"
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
                Tidak boleh lebih awal dari bulan aktivasi anggota atau melebihi bulan berjalan.
              </div>
              <div v-if="validationErrors.periode" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.periode }}</span>
              </div>
            </div>

            <!-- Nominal -->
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
                  :min="form.jenisSimpanan === 'WAJIB' ? 20000 : 1"
                  step="1"
                  class="ds-input"
                  :disabled="submitting"
                />
              </div>
              <div class="ds-field__hint">
                {{
                  form.jenisSimpanan === 'WAJIB'
                    ? 'Minimal Rp20.000 untuk simpanan wajib.'
                    : 'Nominal harus lebih dari Rp0.'
                }}
              </div>
              <div v-if="validationErrors.nominal" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.nominal }}</span>
              </div>
            </div>

            <!-- Tanggal Setor -->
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
              <span>Simpan Transaksi</span>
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

.choice-desc {
  display: block;
}

.is-choice-disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
