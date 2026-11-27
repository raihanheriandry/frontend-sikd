<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  apiService,
  type Anggota,
  type CreatePenarikanRequest,
  type SaldoSukarelaResponse,
} from '@/services/api'
import { useToast } from '@/composables/useToast'
import { rupiah } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'

const router = useRouter()
const toast = useToast()

const anggotaList = ref<Anggota[]>([])
const loadingAnggota = ref(true)
const selectedAnggotaId = ref('')
const saldoData = ref<SaldoSukarelaResponse | null>(null)
const loadingSaldo = ref(false)

const now = new Date()
const localIsoNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 19)

const form = reactive<{
  nominal: number | null
  tanggal: string
  keterangan: string
}>({
  nominal: null,
  tanggal: localIsoNow,
  keterangan: '',
})

const submitting = ref(false)
const validationErrors = ref<Record<string, string>>({})

const fetchActiveMembers = async () => {
  loadingAnggota.value = true
  try {
    const res = await apiService.getAllAnggota(undefined, 'AKTIF')
    anggotaList.value = res.data.data ?? []
  } catch {
    // ErrorDialog otomatis muncul
  } finally {
    loadingAnggota.value = false
  }
}

watch(selectedAnggotaId, async (newVal) => {
  saldoData.value = null
  validationErrors.value.anggotaId = ''
  if (!newVal) return

  loadingSaldo.value = true
  try {
    const res = await apiService.getSaldoSukarela(newVal)
    saldoData.value = res.data.data
  } catch {
    // ErrorDialog otomatis muncul
  } finally {
    loadingSaldo.value = false
  }
})

const saldoTersedia = computed(() => saldoData.value?.saldo ?? 0)
const sisaSaldoSetelahPenarikan = computed(
  () => saldoTersedia.value - (Number(form.nominal) || 0),
)
const isNominalValid = computed(() => {
  const nom = Number(form.nominal) || 0
  return nom > 0 && nom <= saldoTersedia.value
})

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!selectedAnggotaId.value) {
    validationErrors.value.anggotaId = 'Pilih anggota terlebih dahulu'
    valid = false
  }

  const nom = Number(form.nominal) || 0
  if (nom <= 0) {
    validationErrors.value.nominal = 'Nominal penarikan harus lebih dari Rp0'
    valid = false
  } else if (nom > saldoTersedia.value) {
    validationErrors.value.nominal = `Nominal penarikan melebihi saldo sukarela tersedia (${rupiah(saldoTersedia.value)})`
    valid = false
  }

  return valid
}

const handleSubmit = async () => {
  if (!validate()) return

  submitting.value = true
  try {
    let normalizedTanggal = form.tanggal ? form.tanggal.trim() : undefined
    if (normalizedTanggal && normalizedTanggal.length === 16) {
      normalizedTanggal = `${normalizedTanggal}:00`
    }

    const payload: CreatePenarikanRequest = {
      anggotaId: selectedAnggotaId.value,
      nominal: Number(form.nominal),
      tanggal: normalizedTanggal,
      keterangan: form.keterangan.trim() || undefined,
    }

    await apiService.createPenarikan(payload)
    toast.success('Penarikan dicatat', `Penarikan sebesar ${rupiah(payload.nominal)} berhasil diproses.`)
    router.push({ name: 'penarikan-list' })
  } catch (err: any) {
    if (err?.appError?.fieldErrors) {
      validationErrors.value = { ...err.appError.fieldErrors }
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchActiveMembers()
})
</script>

<template>
  <div class="penarikan-create-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <RouterLink
          :to="{ name: 'penarikan-list' }"
          class="ds-icon-btn"
          aria-label="Kembali ke Daftar Penarikan"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li><RouterLink :to="{ name: 'penarikan-list' }">Penarikan Simpanan</RouterLink></li>
            <li aria-current="page">Catat Penarikan</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Catat Penarikan Simpanan Sukarela</h1>
          </div>
          <p class="ds-page-header__desc">
            Catat penarikan tunai manual dari saldo simpanan sukarela anggota aktif.
          </p>
        </div>
      </div>
    </header>

    <div class="create-grid">
      <section class="ds-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Formulir Penarikan Manual</h2>
        </div>

        <div class="ds-card__body">
          <form novalidate @submit.prevent="handleSubmit">
            <div class="ds-form-grid">
              <div class="ds-field is-full" :class="{ 'is-invalid': validationErrors.anggotaId }">
                <label for="anggotaSelect" class="ds-field__label">
                  Anggota <span class="ds-field__req">*</span>
                </label>
                <select
                  id="anggotaSelect"
                  v-model="selectedAnggotaId"
                  class="ds-select"
                  :disabled="loadingAnggota || submitting"
                >
                  <option value="" disabled>
                    {{ loadingAnggota ? 'Memuat anggota aktif...' : 'Pilih anggota aktif' }}
                  </option>
                  <option v-for="a in anggotaList" :key="a.id" :value="a.id">
                    {{ a.nomorAnggota }} — {{ a.nama }}
                  </option>
                </select>
                <div class="ds-field__hint">
                  Hanya anggota berstatus Aktif yang dapat melakukan penarikan simpanan sukarela.
                </div>
                <div v-if="validationErrors.anggotaId" class="ds-field__error">
                  <AppIcon name="warning" :size="14" />
                  <span>{{ validationErrors.anggotaId }}</span>
                </div>
              </div>

              <div class="ds-field" :class="{ 'is-invalid': validationErrors.nominal }">
                <label for="nominal" class="ds-field__label">
                  Nominal Penarikan <span class="ds-field__req">*</span>
                </label>
                <div class="ds-input-group">
                  <span class="ds-input-group__addon">Rp</span>
                  <input
                    id="nominal"
                    v-model.number="form.nominal"
                    type="number"
                    min="1"
                    :max="saldoTersedia"
                    class="ds-input"
                    placeholder="Contoh: 100000"
                    :disabled="!selectedAnggotaId || saldoTersedia <= 0 || submitting"
                  />
                </div>
                <div
                  v-if="selectedAnggotaId && !loadingSaldo && saldoTersedia <= 0"
                  class="ds-field__hint ds-text-accent"
                >
                  Anggota ini belum memiliki saldo simpanan sukarela tersedia.
                </div>
                <div v-else class="ds-field__hint">
                  Maksimal: {{ rupiah(saldoTersedia) }}.
                </div>
                <div v-if="validationErrors.nominal" class="ds-field__error">
                  <AppIcon name="warning" :size="14" />
                  <span>{{ validationErrors.nominal }}</span>
                </div>
              </div>

              <div class="ds-field">
                <label for="tanggal" class="ds-field__label">Waktu Transaksi</label>
                <input
                  id="tanggal"
                  v-model="form.tanggal"
                  type="datetime-local"
                  step="1"
                  class="ds-input"
                  :disabled="submitting"
                />
              </div>

              <div class="ds-field is-full">
                <label for="keterangan" class="ds-field__label">
                  Keterangan <span class="ds-field__opt">(opsional)</span>
                </label>
                <textarea
                  id="keterangan"
                  v-model="form.keterangan"
                  class="ds-textarea"
                  placeholder="Catatan keperluan penarikan atau nomor bukti kwitansi..."
                  :disabled="submitting"
                />
              </div>
            </div>

            <div class="ds-form-actions">
              <RouterLink :to="{ name: 'penarikan-list' }" class="ds-btn ds-btn--secondary">
                Batal
              </RouterLink>
              <button
                type="submit"
                class="ds-btn ds-btn--primary"
                :disabled="submitting || !selectedAnggotaId || !isNominalValid"
                :aria-busy="submitting"
              >
                <AppIcon name="check" :size="16" />
                <span>Proses Penarikan</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      <!-- Ringkasan Saldo Real-Time -->
      <section class="ds-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Saldo Sukarela Anggota</h2>
        </div>
        <div class="ds-card__body preview-body">
          <div v-if="!selectedAnggotaId" class="ds-empty">
            <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
              <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-wallet" /></svg>
            </div>
            <h3 class="ds-h3">Pilih anggota terlebih dahulu</h3>
            <p class="ds-body">Saldo simpanan sukarela anggota akan ditampilkan otomatis di sini.</p>
          </div>

          <div v-else-if="loadingSaldo" class="preview-body">
            <span v-for="n in 3" :key="n" class="ds-skeleton" style="width: 80%; height: 18px" />
          </div>

          <template v-else-if="saldoData">
            <dl class="ds-dl ds-dl--total">
              <div>
                <dt>Total Setoran Sukarela</dt>
                <dd class="ds-num">{{ rupiah(saldoData.totalSukarela) }}</dd>
              </div>
              <div>
                <dt>Total Penarikan &amp; Debit</dt>
                <dd class="ds-num">-{{ rupiah(saldoData.totalPenarikan) }}</dd>
              </div>
              <div>
                <dt>Saldo Tersedia</dt>
                <dd class="ds-num">{{ rupiah(saldoData.saldo) }}</dd>
              </div>
            </dl>

            <div v-if="form.nominal && form.nominal > 0" class="ds-summary">
              <dl class="ds-dl">
                <div>
                  <dt>Nominal Ditarik</dt>
                  <dd class="ds-num">-{{ rupiah(form.nominal) }}</dd>
                </div>
                <div>
                  <dt>Estimasi Sisa Saldo</dt>
                  <dd
                    class="ds-num"
                    :class="sisaSaldoSetelahPenarikan < 0 ? 'ds-text-accent' : ''"
                  >
                    {{ rupiah(sisaSaldoSetelahPenarikan) }}
                  </dd>
                </div>
              </dl>
            </div>
          </template>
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
  gap: var(--mb-space-4);
}
</style>
