<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { apiService, type CreatePeriodeTutupBukuRequest } from '@/services/api'

const router = useRouter()

const currentYear = new Date().getFullYear()
const form = ref<CreatePeriodeTutupBukuRequest>({
  tahun: currentYear - 1,
  totalSHU: 0,
  persenJasaModal: 50,
  persenJasaUsaha: 50,
})

const submitting = ref(false)
const errorMessage = ref('')
const validationErrors = ref<string[]>([])

// Total persentase harus tepat 100%
const totalPersen = computed(() => {
  return (Number(form.value.persenJasaModal) || 0) + (Number(form.value.persenJasaUsaha) || 0)
})

const isPersenValid = computed(() => totalPersen.value === 100)

const formatRupiah = (val?: number | null) => {
  if (val === undefined || val === null) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val)
}

const estimasiJasaModal = computed(() => {
  const total = Number(form.value.totalSHU) || 0
  const persen = Number(form.value.persenJasaModal) || 0
  return Math.floor((total * persen) / 100)
})

const estimasiJasaUsaha = computed(() => {
  const total = Number(form.value.totalSHU) || 0
  const persen = Number(form.value.persenJasaUsaha) || 0
  return Math.floor((total * persen) / 100)
})

const handleSubmit = async () => {
  errorMessage.value = ''
  validationErrors.value = []

  const errors: string[] = []
  if (!form.value.tahun) {
    errors.push('Tahun buku wajib diisi.')
  } else if (form.value.tahun >= currentYear) {
    errors.push(`Tahun buku harus merupakan tahun yang telah lampau (< ${currentYear}).`)
  }

  if (!form.value.totalSHU || form.value.totalSHU <= 0) {
    errors.push('Total SHU harus lebih dari Rp 0.')
  }

  if (totalPersen.value !== 100) {
    errors.push(
      `Total persentase alokasi jasa modal dan jasa usaha harus tepat 100% (saat ini ${totalPersen.value}%).`,
    )
  }

  if (errors.length > 0) {
    validationErrors.value = errors
    return
  }

  submitting.value = true
  try {
    const payload: CreatePeriodeTutupBukuRequest = {
      tahun: Number(form.value.tahun),
      totalSHU: Number(form.value.totalSHU),
      persenJasaModal: Number(form.value.persenJasaModal),
      persenJasaUsaha: Number(form.value.persenJasaUsaha),
    }

    const res = await apiService.createPeriodeTutupBuku(payload)
    const newId = res.data.data.id
    router.push(`/tutup-buku/${newId}`)
  } catch (err: any) {
    errorMessage.value =
      err.response?.data?.message ||
      'Gagal membuka periode tutup buku. Pastikan tahun belum pernah dibuka sebelumnya.'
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
          <li class="breadcrumb-item">
            <RouterLink to="/tutup-buku">Tutup Buku & SHU</RouterLink>
          </li>
          <li class="breadcrumb-item active" aria-current="page">Buka Periode</li>
        </ol>
      </nav>
      <h2 class="fw-bold mb-1">Buka Periode Tutup Buku Baru</h2>
      <p class="text-muted mb-0">
        Atur parameter dan alokasi SHU tahunan koperasi sebelum perhitungan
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
            <h5 class="card-title fw-bold mb-0">Formulir Periode Tutup Buku</h5>
          </div>
          <div class="card-body p-4">
            <form @submit.prevent="handleSubmit">
              <!-- Tahun Buku -->
              <div class="mb-3">
                <label for="tahun" class="form-label fw-semibold">
                  Tahun Buku <span class="text-danger">*</span>
                </label>
                <input
                  type="number"
                  id="tahun"
                  v-model.number="form.tahun"
                  class="form-control rounded-0"
                  :max="currentYear - 1"
                  min="2000"
                  placeholder="Contoh: 2025"
                  required
                />
                <div class="form-text">
                  Hanya tahun lampau yang dapat ditutup bukukan (maksimal tahun
                  {{ currentYear - 1 }}).
                </div>
              </div>

              <!-- Total SHU -->
              <div class="mb-3">
                <label for="totalSHU" class="form-label fw-semibold">
                  Total SHU yang Dibagikan (Rp) <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <span class="input-group-text rounded-0">Rp</span>
                  <input
                    type="number"
                    id="totalSHU"
                    v-model.number="form.totalSHU"
                    class="form-control rounded-0"
                    min="1"
                    step="1000"
                    placeholder="Masukkan total SHU bersih"
                    required
                  />
                </div>
                <div class="form-text">
                  Jumlah total SHU bersih koperasi setelah dikurangi cadangan dan dana lainnya.
                </div>
              </div>

              <!-- Proporsi Persentase -->
              <div class="row g-3 mb-3">
                <div class="col-md-6">
                  <label for="persenJasaModal" class="form-label fw-semibold">
                    Persen Jasa Modal (%) <span class="text-danger">*</span>
                  </label>
                  <div class="input-group">
                    <input
                      type="number"
                      id="persenJasaModal"
                      v-model.number="form.persenJasaModal"
                      class="form-control rounded-0"
                      min="0"
                      max="100"
                      required
                    />
                    <span class="input-group-text rounded-0">%</span>
                  </div>
                  <div class="form-text small">
                    Bagian SHU atas dasar kontribusi simpanan anggota.
                  </div>
                </div>

                <div class="col-md-6">
                  <label for="persenJasaUsaha" class="form-label fw-semibold">
                    Persen Jasa Usaha (%) <span class="text-danger">*</span>
                  </label>
                  <div class="input-group">
                    <input
                      type="number"
                      id="persenJasaUsaha"
                      v-model.number="form.persenJasaUsaha"
                      class="form-control rounded-0"
                      min="0"
                      max="100"
                      required
                    />
                    <span class="input-group-text rounded-0">%</span>
                  </div>
                  <div class="form-text small">
                    Bagian SHU atas dasar aktivitas transaksi anggota.
                  </div>
                </div>
              </div>

              <!-- Status Persentase Badge -->
              <div
                class="p-3 mb-4 rounded-0 border"
                :class="isPersenValid ? 'bg-light border-success' : 'bg-light border-danger'"
              >
                <div class="d-flex justify-content-between align-items-center">
                  <span class="fw-semibold">Total Persentase:</span>
                  <span
                    class="fs-5 fw-bold"
                    :class="isPersenValid ? 'text-success' : 'text-danger'"
                  >
                    {{ totalPersen }}%
                  </span>
                </div>
                <div v-if="!isPersenValid" class="small text-danger mt-1">
                  Total persen jasa modal + jasa usaha harus tepat 100%. Selisih:
                  {{ 100 - totalPersen }}%.
                </div>
              </div>

              <!-- Buttons -->
              <div class="d-flex justify-content-between align-items-center pt-2">
                <RouterLink to="/tutup-buku" class="btn btn-outline-secondary rounded-0 px-4">
                  Batal
                </RouterLink>
                <button
                  type="submit"
                  class="btn btn-danger rounded-0 px-4 py-2 fw-semibold"
                  :disabled="submitting || !isPersenValid"
                >
                  <span
                    v-if="submitting"
                    class="spinner-border spinner-border-sm me-1"
                    role="status"
                  ></span>
                  <i v-else class="bi bi-calendar-plus me-1"></i> Buka Periode
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Preview Summary -->
      <div class="col-lg-5">
        <div class="card border-0 shadow-sm rounded-0">
          <div class="card-header bg-white border-bottom py-3">
            <h5 class="card-title fw-bold mb-0">Simulasi Alokasi SHU</h5>
          </div>
          <div class="card-body p-4">
            <div class="mb-3">
              <span class="text-muted small">Tahun Buku Target:</span>
              <div class="fs-4 fw-bold text-danger">{{ form.tahun || '-' }}</div>
            </div>

            <div class="mb-3">
              <span class="text-muted small">Total Anggaran SHU:</span>
              <div class="fs-5 fw-bold font-monospace">{{ formatRupiah(form.totalSHU) }}</div>
            </div>

            <hr />

            <div class="d-flex justify-content-between align-items-center mb-2">
              <div>
                <strong>Jasa Modal ({{ form.persenJasaModal }}%)</strong>
                <div class="text-muted extra-small">Dibagi berdasar saldo simpanan</div>
              </div>
              <span class="font-monospace fw-bold text-primary">
                {{ formatRupiah(estimasiJasaModal) }}
              </span>
            </div>

            <div class="d-flex justify-content-between align-items-center mb-3">
              <div>
                <strong>Jasa Usaha ({{ form.persenJasaUsaha }}%)</strong>
                <div class="text-muted extra-small">
                  Dibagi berdasar transaksi belanja & pinjaman
                </div>
              </div>
              <span class="font-monospace fw-bold text-success">
                {{ formatRupiah(estimasiJasaUsaha) }}
              </span>
            </div>

            <div class="alert alert-secondary rounded-0 small mb-0">
              Setelah periode dibuka, status awal adalah <strong>DRAF</strong>. Anda kemudian dapat
              memicu kalkulasi otomatis dengan menekan tombol <em>Hitung SHU</em> pada halaman
              detail periode.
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
