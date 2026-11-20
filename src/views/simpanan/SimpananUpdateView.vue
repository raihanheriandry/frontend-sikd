<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type Simpanan, type Anggota } from '@/services/api'
import { getJenisSimpananBadge } from '@/utils/formatters'

const route = useRoute()
const router = useRouter()
const simpananId = route.params.id as string

const simpanan = ref<Simpanan | null>(null)
const anggota = ref<Anggota | null>(null)
const loading = ref(true)
const submitting = ref(false)
const error = ref<string | null>(null)
const validationErrors = ref<Record<string, string>>({})

const form = ref({
  nominal: 0,
  tanggalSetor: '',
  periode: '',
  keterangan: '',
})

const fetchDetail = async () => {
  loading.value = true
  error.value = null
  try {
    const res = await apiService.getSimpananById(simpananId)
    simpanan.value = res.data.data

    if (simpanan.value.status === 'DIBATALKAN') {
      error.value = 'Simpanan yang sudah dibatalkan tidak dapat diubah!'
      return
    }

    if (simpanan.value.jenisSimpanan === 'POKOK') {
      error.value = 'Simpanan pokok bersifat final dan tidak dapat diubah!'
      return
    }

    form.value.nominal = simpanan.value.nominal
    form.value.tanggalSetor = simpanan.value.tanggalSetor
      ? simpanan.value.tanggalSetor.substring(0, 10)
      : ''
    form.value.periode = simpanan.value.periode || ''
    form.value.keterangan = simpanan.value.keterangan || ''

    // Fetch member details to validate against activation date
    if (simpanan.value.anggotaId) {
      try {
        const memRes = await apiService.getAnggotaById(simpanan.value.anggotaId)
        anggota.value = memRes.data.data
      } catch {
        // Non-blocking
      }
    }
  } catch (err: any) {
    error.value = err.response?.data?.message || err.message || 'Gagal memuat data simpanan'
  } finally {
    loading.value = false
  }
}

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  const todayStr = new Date().toISOString().substring(0, 10)
  if (!form.value.tanggalSetor) {
    validationErrors.value.tanggalSetor = 'Tanggal setor wajib diisi'
    valid = false
  } else if (form.value.tanggalSetor > todayStr) {
    validationErrors.value.tanggalSetor = 'Tanggal setor tidak boleh berada di masa depan'
    valid = false
  }

  if (simpanan.value?.jenisSimpanan === 'WAJIB') {
    if (!form.value.nominal || form.value.nominal < 20000) {
      validationErrors.value.nominal = 'Nominal simpanan wajib minimal Rp20.000'
      valid = false
    }

    if (!form.value.periode || !/^\d{4}-(0[1-9]|1[0-2])$/.test(form.value.periode.trim())) {
      validationErrors.value.periode = 'Periode harus dalam format YYYY-MM'
      valid = false
    } else {
      const currentYmStr = new Date().toISOString().substring(0, 7)
      if (form.value.periode > currentYmStr) {
        validationErrors.value.periode = `Periode tidak boleh melebihi bulan berjalan (${currentYmStr})`
        valid = false
      }
      if (anggota.value?.tanggalAktivasi) {
        const aktYmStr = anggota.value.tanggalAktivasi.substring(0, 7)
        if (form.value.periode < aktYmStr) {
          validationErrors.value.periode = `Periode tidak boleh lebih awal dari bulan tanggal aktivasi (${aktYmStr})`
          valid = false
        }
      }
    }
  } else {
    // SUKARELA
    if (!form.value.nominal || form.value.nominal <= 0) {
      validationErrors.value.nominal = 'Nominal simpanan sukarela harus lebih dari Rp0'
      valid = false
    }
  }

  return valid
}

const handleSubmit = async () => {
  if (!validate()) return

  submitting.value = true
  error.value = null

  try {
    const payload: any = {
      nominal: Number(form.value.nominal),
      tanggalSetor: form.value.tanggalSetor,
      keterangan: form.value.keterangan ? form.value.keterangan.trim() : null,
    }

    if (simpanan.value?.jenisSimpanan === 'WAJIB') {
      payload.periode = form.value.periode
    }

    await apiService.updateSimpanan(simpananId, payload)
    router.push(`/simpanan/${simpananId}`)
  } catch (err: any) {
    error.value =
      err.response?.data?.message || err.message || 'Gagal memperbarui transaksi simpanan'
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchDetail()
})
</script>

<template>
  <div class="simpanan-update-view">
    <div class="row justify-content-center">
      <div class="col-12 col-md-8 col-lg-7">
        <!-- Back Link -->
        <RouterLink :to="`/simpanan/${simpananId}`" class="btn btn-sm btn-outline-secondary mb-3">
          &larr; Kembali ke Detail Transaksi
        </RouterLink>

        <!-- Form Card -->
        <div class="card border-0 shadow-sm">
          <div class="card-header bg-white py-3 border-bottom">
            <h4 class="fw-bold mb-0 text-primary">Koreksi Transaksi Simpanan</h4>
            <small class="text-muted"
              >ID Transaksi: <strong>{{ simpananId }}</strong></small
            >
          </div>

          <div class="card-body p-4">
            <!-- Loading -->
            <div v-if="loading" class="text-center py-5">
              <div class="spinner-border text-danger" role="status">
                <span class="visually-hidden">Memuat data...</span>
              </div>
              <p class="mt-2 text-muted small">Memuat data transaksi simpanan...</p>
            </div>

            <!-- Error Alert -->
            <div
              v-else-if="error"
              class="alert alert-danger alert-dismissible fade show border-0 border-start border-danger border-4"
              role="alert"
            >
              <div class="d-flex align-items-center gap-2">
                <div>{{ error }}</div>
              </div>
              <button type="button" class="btn-close" @click="error = null"></button>
            </div>

            <form v-if="!loading && simpanan" @submit.prevent="handleSubmit">
              <!-- Anggota Terkait (Locked) -->
              <div class="mb-3">
                <label class="form-label small fw-semibold text-dark">Anggota Penyetor</label>
                <input
                  type="text"
                  class="form-control bg-light"
                  :value="`${simpanan.nomorAnggota || simpanan.anggotaId} - ${simpanan.namaAnggota || ''}`"
                  disabled
                />
                <small class="text-muted extra-small">Anggota penyetor tidak dapat diubah.</small>
              </div>

              <!-- Jenis Simpanan (Locked) -->
              <div class="mb-3">
                <label class="form-label small fw-semibold text-dark">Jenis Simpanan</label>
                <div class="input-group">
                  <input
                    type="text"
                    class="form-control bg-light fw-bold"
                    :value="simpanan.jenisSimpanan"
                    disabled
                  />
                  <span class="input-group-text bg-white">
                    <span
                      class="badge"
                      :class="getJenisSimpananBadge(simpanan.jenisSimpanan).bgClass"
                    >
                      {{ getJenisSimpananBadge(simpanan.jenisSimpanan).label }}
                    </span>
                  </span>
                </div>
                <small class="text-muted extra-small"
                  >Jenis simpanan tidak dapat diubah setelah dicatat.</small
                >
              </div>

              <!-- Nominal -->
              <div class="mb-3">
                <label for="nominal" class="form-label small fw-semibold text-dark">
                  Nominal Setoran (Rp) <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <span class="input-group-text bg-white">Rp</span>
                  <input
                    id="nominal"
                    type="number"
                    class="form-control fw-bold"
                    :class="{ 'is-invalid': validationErrors.nominal }"
                    placeholder="0"
                    v-model.number="form.nominal"
                    :disabled="submitting"
                    required
                  />
                </div>
                <div v-if="validationErrors.nominal" class="invalid-feedback d-block">
                  {{ validationErrors.nominal }}
                </div>
                <small class="text-muted extra-small">
                  {{
                    simpanan.jenisSimpanan === 'WAJIB'
                      ? 'Minimal Rp20.000 untuk simpanan wajib.'
                      : 'Harus lebih dari Rp0.'
                  }}
                </small>
              </div>

              <!-- Tanggal Setor -->
              <div class="mb-3">
                <label for="tanggalSetor" class="form-label small fw-semibold text-dark">
                  Tanggal Setor <span class="text-danger">*</span>
                </label>
                <input
                  id="tanggalSetor"
                  type="date"
                  class="form-control"
                  :class="{ 'is-invalid': validationErrors.tanggalSetor }"
                  v-model="form.tanggalSetor"
                  :disabled="submitting"
                  required
                />
                <div v-if="validationErrors.tanggalSetor" class="invalid-feedback">
                  {{ validationErrors.tanggalSetor }}
                </div>
                <small class="text-muted extra-small"
                  >Tanggal setor tidak boleh berada di masa depan.</small
                >
              </div>

              <!-- Periode (HANYA untuk jenis WAJIB) -->
              <div v-if="simpanan.jenisSimpanan === 'WAJIB'" class="mb-3">
                <label for="periode" class="form-label small fw-semibold text-dark">
                  Periode Simpanan Wajib (YYYY-MM) <span class="text-danger">*</span>
                </label>
                <input
                  id="periode"
                  type="month"
                  class="form-control font-monospace"
                  :class="{ 'is-invalid': validationErrors.periode }"
                  v-model="form.periode"
                  :disabled="submitting"
                  required
                />
                <div v-if="validationErrors.periode" class="invalid-feedback">
                  {{ validationErrors.periode }}
                </div>
                <small class="text-muted extra-small">
                  Periode tidak boleh mendahului tanggal aktivasi anggota dan tidak boleh melebihi
                  bulan berjalan.
                </small>
              </div>

              <!-- Catatan / Keterangan -->
              <div class="mb-4">
                <label for="keterangan" class="form-label small fw-semibold text-dark">
                  Catatan Koreksi / Keterangan
                </label>
                <textarea
                  id="keterangan"
                  class="form-control"
                  rows="3"
                  placeholder="Masukkan alasan atau catatan koreksi..."
                  v-model="form.keterangan"
                  :disabled="submitting"
                ></textarea>
              </div>

              <!-- Buttons -->
              <div class="d-flex justify-content-end gap-2 border-top pt-3">
                <RouterLink :to="`/simpanan/${simpananId}`" class="btn btn-secondary px-4">
                  Batal
                </RouterLink>
                <button
                  type="submit"
                  class="btn btn-primary px-4 fw-semibold d-flex align-items-center gap-2"
                  :disabled="submitting"
                >
                  <span
                    v-if="submitting"
                    class="spinner-border spinner-border-sm"
                    role="status"
                  ></span>
                  <i v-else class="bi bi-check-lg me-1"></i>
                  <span>{{ submitting ? 'Menyimpan Koreksi...' : 'Simpan Koreksi' }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.extra-small {
  font-size: 0.75rem;
}
</style>
