<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import {
  apiService,
  type Anggota,
  type SaldoSukarelaResponse,
  type CreatePenarikanRequest,
} from '@/services/api'

const router = useRouter()

const anggotaList = ref<Anggota[]>([])
const loadingAnggota = ref(true)
const selectedAnggotaId = ref('')
const saldoData = ref<SaldoSukarelaResponse | null>(null)
const loadingSaldo = ref(false)

const now = new Date()
const localIsoNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 19)

const form = ref<{
  nominal: number | null
  tanggal: string
  keterangan: string
}>({
  nominal: null,
  tanggal: localIsoNow,
  keterangan: '',
})

const submitting = ref(false)
const errorMessage = ref('')
const validationErrors = ref<string[]>([])

// Fetch list of active members
const fetchActiveMembers = async () => {
  loadingAnggota.value = true
  try {
    const res = await apiService.getAllAnggota(undefined, 'AKTIF')
    anggotaList.value = res.data.data || []
  } catch {
    errorMessage.value = 'Gagal memuat daftar anggota aktif.'
  } finally {
    loadingAnggota.value = false
  }
}

// Watch selected member and fetch current voluntary balance
watch(selectedAnggotaId, async (newVal) => {
  saldoData.value = null
  if (!newVal) return

  loadingSaldo.value = true
  try {
    const res = await apiService.getSaldoSukarela(newVal)
    saldoData.value = res.data.data
  } catch {
    errorMessage.value = 'Gagal mengambil saldo simpanan sukarela anggota.'
  } finally {
    loadingSaldo.value = false
  }
})

onMounted(() => {
  fetchActiveMembers()
})

const formatRupiah = (val?: number | null) => {
  if (val === undefined || val === null) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val)
}

const saldoTersedia = computed(() => {
  return saldoData.value?.saldo || 0
})

const sisaSaldoSetelahPenarikan = computed(() => {
  const nom = Number(form.value.nominal) || 0
  return saldoTersedia.value - nom
})

const isNominalValid = computed(() => {
  const nom = Number(form.value.nominal) || 0
  return nom > 0 && nom <= saldoTersedia.value
})

const handleSubmit = async () => {
  errorMessage.value = ''
  validationErrors.value = []

  const errors: string[] = []
  if (!selectedAnggotaId.value) {
    errors.push('Silakan pilih anggota koperasi.')
  }

  const nom = Number(form.value.nominal) || 0
  if (nom <= 0) {
    errors.push('Nominal penarikan harus lebih dari Rp 0.')
  } else if (nom > saldoTersedia.value) {
    errors.push(
      `Nominal penarikan (${formatRupiah(nom)}) melebihi saldo sukarela tersedia (${formatRupiah(saldoTersedia.value)}).`,
    )
  }

  if (errors.length > 0) {
    validationErrors.value = errors
    return
  }

  submitting.value = true
  try {
    let normalizedTanggal = form.value.tanggal ? form.value.tanggal.trim() : undefined
    if (normalizedTanggal && normalizedTanggal.length === 16) {
      normalizedTanggal = `${normalizedTanggal}:00`
    }

    const payload: CreatePenarikanRequest = {
      anggotaId: selectedAnggotaId.value,
      nominal: nom,
      tanggal: normalizedTanggal,
      keterangan: form.value.keterangan || undefined,
    }

    await apiService.createPenarikan(payload)
    router.push('/penarikan')
  } catch (err: any) {
    errorMessage.value =
      err.response?.data?.message || 'Gagal memproses transaksi penarikan simpanan.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="container py-4">
    <!-- Breadcrumb & Header -->
    <div class="mb-4">
      <nav aria-label="breadcrumb">
        <ol class="breadcrumb mb-1">
          <li class="breadcrumb-item"><RouterLink to="/">Beranda</RouterLink></li>
          <li class="breadcrumb-item"><RouterLink to="/penarikan">Penarikan</RouterLink></li>
          <li class="breadcrumb-item active" aria-current="page">Catat Penarikan</li>
        </ol>
      </nav>
      <h2 class="fw-bold mb-1">Catat Penarikan Simpanan Sukarela</h2>
      <p class="text-muted mb-0">
        Penarikan tunai saldo simpanan sukarela anggota koperasi secara manual
      </p>
    </div>

    <!-- Error Alerts -->
    <div
      v-if="errorMessage"
      class="alert alert-danger rounded-0 shadow-sm d-flex align-items-center mb-4"
    >
      <div>{{ errorMessage }}</div>
    </div>

    <div v-if="validationErrors.length > 0" class="alert alert-warning rounded-0 shadow-sm mb-4">
      <div class="fw-bold mb-1">Periksa kembali isian formulir:</div>
      <ul class="mb-0 ps-3">
        <li v-for="(err, idx) in validationErrors" :key="idx">{{ err }}</li>
      </ul>
    </div>

    <div class="row g-4">
      <!-- Main Form -->
      <div class="col-lg-7">
        <div class="card border-0 shadow-sm rounded-0">
          <div class="card-header bg-white border-bottom py-3">
            <h5 class="card-title fw-bold mb-0">Formulir Penarikan Manual</h5>
          </div>
          <div class="card-body p-4">
            <form @submit.prevent="handleSubmit">
              <!-- Pilih Anggota -->
              <div class="mb-3">
                <label for="anggotaSelect" class="form-label fw-semibold">
                  Pilih Anggota <span class="text-danger">*</span>
                </label>
                <select
                  id="anggotaSelect"
                  v-model="selectedAnggotaId"
                  class="form-select rounded-0"
                  :disabled="loadingAnggota"
                  required
                >
                  <option value="" disabled>-- Pilih Anggota Aktif --</option>
                  <option v-for="anggota in anggotaList" :key="anggota.id" :value="anggota.id">
                    {{ anggota.nomorAnggota }} - {{ anggota.nama }}
                  </option>
                </select>
                <div class="form-text">
                  Hanya anggota berstatus AKTIF yang dapat melakukan penarikan simpanan sukarela.
                </div>
              </div>

              <!-- Nominal Penarikan -->
              <div class="mb-3">
                <label for="nominal" class="form-label fw-semibold">
                  Nominal Penarikan (Rp) <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <span class="input-group-text rounded-0">Rp</span>
                  <input
                    type="number"
                    id="nominal"
                    v-model.number="form.nominal"
                    class="form-control rounded-0"
                    min="1"
                    :max="saldoTersedia"
                    placeholder="Contoh: 100000"
                    :disabled="!selectedAnggotaId || saldoTersedia <= 0"
                    required
                  />
                </div>
                <div v-if="selectedAnggotaId && saldoTersedia <= 0" class="small text-danger mt-1">
                  Anggota ini tidak memiliki saldo simpanan sukarela yang dapat ditarik.
                </div>
                <div v-else class="form-text">
                  Maksimal nominal penarikan adalah saldo sukarela tersedia:
                  {{ formatRupiah(saldoTersedia) }}.
                </div>
              </div>

              <!-- Tanggal Transaksi -->
              <div class="mb-3">
                <label for="tanggal" class="form-label fw-semibold">
                  Waktu Transaksi Penarikan
                </label>
                <input
                  type="datetime-local"
                  id="tanggal"
                  step="1"
                  v-model="form.tanggal"
                  class="form-control rounded-0"
                />
              </div>

              <!-- Keterangan -->
              <div class="mb-4">
                <label for="keterangan" class="form-label fw-semibold">Keterangan (Opsional)</label>
                <textarea
                  id="keterangan"
                  v-model="form.keterangan"
                  class="form-control rounded-0"
                  rows="2"
                  placeholder="Catatan keperluan penarikan atau nomor bukti kwitansi fisik..."
                ></textarea>
              </div>

              <!-- Action Buttons -->
              <div class="d-flex justify-content-between align-items-center pt-2">
                <RouterLink to="/penarikan" class="btn btn-outline-secondary rounded-0 px-4">
                  Batal
                </RouterLink>
                <button
                  type="submit"
                  class="btn btn-danger rounded-0 px-4 py-2 fw-semibold"
                  :disabled="submitting || !selectedAnggotaId || !isNominalValid"
                >
                  <span
                    v-if="submitting"
                    class="spinner-border spinner-border-sm me-1"
                    role="status"
                  ></span>
                  <i v-else class="bi bi-cash-stack me-1"></i> Proses Penarikan
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Info Saldo Real-Time Preview -->
      <div class="col-lg-5">
        <div class="card border-0 shadow-sm rounded-0">
          <div class="card-header bg-white border-bottom py-3">
            <h5 class="card-title fw-bold mb-0">Informasi Saldo Sukarela</h5>
          </div>
          <div class="card-body p-4">
            <div v-if="!selectedAnggotaId" class="text-center py-4 text-muted">
              <p class="mt-2 mb-0">Silakan pilih anggota terlebih dahulu untuk memeriksa saldo.</p>
            </div>

            <div v-else-if="loadingSaldo" class="text-center py-4">
              <div class="spinner-border text-danger spinner-border-sm" role="status"></div>
              <p class="text-muted small mt-2 mb-0">Memeriksa saldo simpanan sukarela...</p>
            </div>

            <div v-else-if="saldoData">
              <div class="mb-3">
                <span class="text-muted small">Total Setoran Sukarela:</span>
                <div class="fs-6 font-monospace fw-semibold text-secondary">
                  {{ formatRupiah(saldoData.totalSukarela) }}
                </div>
              </div>

              <div class="mb-3">
                <span class="text-muted small">Total Riwayat Penarikan:</span>
                <div class="fs-6 font-monospace fw-semibold text-danger">
                  -{{ formatRupiah(saldoData.totalPenarikan) }}
                </div>
              </div>

              <hr />

              <div class="p-3 bg-light rounded-0 border border-success mb-3">
                <span class="text-muted small text-uppercase fw-semibold"
                  >Saldo Sukarela Tersedia:</span
                >
                <div class="fs-4 fw-bold font-monospace text-success mt-1">
                  {{ formatRupiah(saldoData.saldo) }}
                </div>
              </div>

              <!-- Preview Simulation -->
              <div v-if="form.nominal && form.nominal > 0" class="p-3 bg-light rounded-0 border">
                <div class="d-flex justify-content-between align-items-center mb-1 small">
                  <span class="text-muted">Nominal Ditarik:</span>
                  <span class="font-monospace text-danger fw-bold"
                    >-{{ formatRupiah(form.nominal) }}</span
                  >
                </div>
                <div class="d-flex justify-content-between align-items-center small">
                  <span class="fw-semibold">Estimasi Sisa Saldo:</span>
                  <span
                    class="font-monospace fw-bold"
                    :class="sisaSaldoSetelahPenarikan >= 0 ? 'text-dark' : 'text-danger'"
                  >
                    {{ formatRupiah(sisaSaldoSetelahPenarikan) }}
                  </span>
                </div>
                <div v-if="sisaSaldoSetelahPenarikan < 0" class="text-danger extra-small mt-1">
                  Saldo tidak mencukupi untuk penarikan ini.
                </div>
              </div>
            </div>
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
