<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { apiService, type CreatePeriodeTutupBukuRequest } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { rupiah } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'

const router = useRouter()
const toast = useToast()

const currentYear = new Date().getFullYear()
const form = reactive<CreatePeriodeTutupBukuRequest>({
  tahun: currentYear - 1,
  totalSHU: 0,
  persenJasaModal: 50,
  persenJasaUsaha: 50,
})

const submitting = ref(false)
const validationErrors = ref<Record<string, string>>({})

const totalPersen = computed(
  () => (Number(form.persenJasaModal) || 0) + (Number(form.persenJasaUsaha) || 0),
)
const isPersenValid = computed(() => totalPersen.value === 100)

const estimasiJasaModal = computed(() =>
  Math.floor(((Number(form.totalSHU) || 0) * (Number(form.persenJasaModal) || 0)) / 100),
)

const estimasiJasaUsaha = computed(() =>
  Math.floor(((Number(form.totalSHU) || 0) * (Number(form.persenJasaUsaha) || 0)) / 100),
)

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!form.tahun) {
    validationErrors.value.tahun = 'Tahun buku wajib diisi'
    valid = false
  } else if (Number(form.tahun) >= currentYear) {
    validationErrors.value.tahun = `Tahun buku harus tahun yang telah selesai (< ${currentYear})`
    valid = false
  }

  if (!form.totalSHU || Number(form.totalSHU) <= 0) {
    validationErrors.value.totalSHU = 'Total SHU harus lebih dari Rp0'
    valid = false
  }

  if (!isPersenValid.value) {
    validationErrors.value.persen = `Total persen jasa modal + jasa usaha harus tepat 100% (saat ini ${totalPersen.value}%)`
    valid = false
  }

  return valid
}

const handleSubmit = async () => {
  if (!validate()) return

  submitting.value = true
  try {
    const payload: CreatePeriodeTutupBukuRequest = {
      tahun: Number(form.tahun),
      totalSHU: Number(form.totalSHU),
      persenJasaModal: Number(form.persenJasaModal),
      persenJasaUsaha: Number(form.persenJasaUsaha),
    }

    const res = await apiService.createPeriodeTutupBuku(payload)
    const created = res.data.data
    toast.success('Periode tutup buku dibuka', `Tahun buku ${created.tahun} siap dihitung.`)
    router.push({ name: 'tutup-buku-detail', params: { id: created.id } })
  } catch (err: any) {
    if (err?.appError?.fieldErrors) {
      validationErrors.value = { ...err.appError.fieldErrors }
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="tutup-buku-create-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <RouterLink
          :to="{ name: 'tutup-buku-list' }"
          class="ds-icon-btn"
          aria-label="Kembali ke Daftar Periode Tutup Buku"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li><RouterLink :to="{ name: 'tutup-buku-list' }">Tutup Buku &amp; SHU</RouterLink></li>
            <li aria-current="page">Buka Periode</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Buka Periode Tutup Buku</h1>
          </div>
          <p class="ds-page-header__desc">
            Tentukan tahun buku, total SHU, serta proporsi jasa modal dan jasa usaha (total 100%).
          </p>
        </div>
      </div>
    </header>

    <div class="create-grid">
      <section class="ds-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Parameter Tutup Buku</h2>
        </div>

        <div class="ds-card__body">
          <form novalidate @submit.prevent="handleSubmit">
            <div class="ds-form-grid">
              <div class="ds-field" :class="{ 'is-invalid': validationErrors.tahun }">
                <label for="tahun" class="ds-field__label">
                  Tahun Buku <span class="ds-field__req">*</span>
                </label>
                <input
                  id="tahun"
                  v-model.number="form.tahun"
                  type="number"
                  min="2000"
                  :max="currentYear - 1"
                  class="ds-input"
                  :disabled="submitting"
                />
                <div class="ds-field__hint">Maksimal tahun {{ currentYear - 1 }}.</div>
                <div v-if="validationErrors.tahun" class="ds-field__error">
                  <AppIcon name="warning" :size="14" />
                  <span>{{ validationErrors.tahun }}</span>
                </div>
              </div>

              <div class="ds-field" :class="{ 'is-invalid': validationErrors.totalSHU }">
                <label for="totalSHU" class="ds-field__label">
                  Total SHU Dibagikan <span class="ds-field__req">*</span>
                </label>
                <div class="ds-input-group">
                  <span class="ds-input-group__addon">Rp</span>
                  <input
                    id="totalSHU"
                    v-model.number="form.totalSHU"
                    type="number"
                    min="1"
                    step="1000"
                    class="ds-input"
                    placeholder="Contoh: 10000000"
                    :disabled="submitting"
                  />
                </div>
                <div v-if="validationErrors.totalSHU" class="ds-field__error">
                  <AppIcon name="warning" :size="14" />
                  <span>{{ validationErrors.totalSHU }}</span>
                </div>
              </div>

              <div class="ds-field" :class="{ 'is-invalid': !isPersenValid }">
                <label for="persenJasaModal" class="ds-field__label">
                  Persen Jasa Modal <span class="ds-field__req">*</span>
                </label>
                <div class="ds-input-group">
                  <input
                    id="persenJasaModal"
                    v-model.number="form.persenJasaModal"
                    type="number"
                    min="0"
                    max="100"
                    class="ds-input"
                    :disabled="submitting"
                  />
                  <span class="ds-input-group__addon">%</span>
                </div>
                <div class="ds-field__hint">Proporsi berdasarkan kontribusi simpanan.</div>
              </div>

              <div class="ds-field" :class="{ 'is-invalid': !isPersenValid }">
                <label for="persenJasaUsaha" class="ds-field__label">
                  Persen Jasa Usaha <span class="ds-field__req">*</span>
                </label>
                <div class="ds-input-group">
                  <input
                    id="persenJasaUsaha"
                    v-model.number="form.persenJasaUsaha"
                    type="number"
                    min="0"
                    max="100"
                    class="ds-input"
                    :disabled="submitting"
                  />
                  <span class="ds-input-group__addon">%</span>
                </div>
                <div class="ds-field__hint">Proporsi berdasarkan transaksi pinjaman &amp; belanja.</div>
              </div>

              <div class="ds-field is-full">
                <div
                  class="ds-alert"
                  :class="isPersenValid ? 'ds-alert--success' : 'ds-alert--danger'"
                >
                  <AppIcon :name="isPersenValid ? 'check' : 'warning'" />
                  <div>
                    <div class="ds-alert__title">Total Persentase: {{ totalPersen }}%</div>
                    <div v-if="!isPersenValid">
                      Jumlah persen jasa modal dan jasa usaha harus tepat 100% (selisih
                      {{ 100 - totalPersen }}%).
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="ds-form-actions">
              <RouterLink :to="{ name: 'tutup-buku-list' }" class="ds-btn ds-btn--secondary">
                Batal
              </RouterLink>
              <button
                type="submit"
                class="ds-btn ds-btn--primary"
                :disabled="submitting || !isPersenValid"
                :aria-busy="submitting"
              >
                <AppIcon name="check" :size="16" />
                <span>Buka Periode</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      <!-- Preview Simulasi -->
      <section class="ds-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Simulasi Alokasi SHU</h2>
        </div>
        <div class="ds-card__body preview-body">
          <dl class="ds-dl ds-dl--total">
            <div>
              <dt>Tahun Buku</dt>
              <dd>{{ form.tahun || '-' }}</dd>
            </div>
            <div>
              <dt>Jasa Modal ({{ form.persenJasaModal || 0 }}%)</dt>
              <dd class="ds-num">{{ rupiah(estimasiJasaModal) }}</dd>
            </div>
            <div>
              <dt>Jasa Usaha ({{ form.persenJasaUsaha || 0 }}%)</dt>
              <dd class="ds-num">{{ rupiah(estimasiJasaUsaha) }}</dd>
            </div>
            <div>
              <dt>Total Anggaran SHU</dt>
              <dd class="ds-num">{{ rupiah(form.totalSHU || 0) }}</dd>
            </div>
          </dl>

          <div class="ds-alert ds-alert--info">
            <AppIcon name="calendar-blank" />
            <div>
              Periode baru akan tersimpan dengan status <strong>Draf</strong>. Lanjutkan perhitungan
              melalui tombol <strong>Hitung SHU</strong> pada halaman detail periode.
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.create-grid {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--mb-space-6);
  align-items: start;
}

@media (max-width: 1023px) {
  .create-grid {
    grid-template-columns: 1fr;
  }
}

.preview-body {
  display: grid;
  gap: var(--mb-space-5);
}
</style>
