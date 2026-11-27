<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { apiService, type Simpanan } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { useToast } from '@/composables/useToast'
import { periode as formatPeriode, rupiah, tanggal, tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const route = useRoute()
const { canWrite } = useAccess()
const toast = useToast()

const simpananId = computed(() => route.params.id as string)
const actionLoading = ref(false)
const showBatalModal = ref(false)
const batalAlasan = ref('')
const batalError = ref<string | null>(null)

const JENIS_LABEL: Record<string, string> = {
  POKOK: 'Simpanan Pokok',
  WAJIB: 'Simpanan Wajib',
  SUKARELA: 'Simpanan Sukarela',
}

const {
  data: simpanan,
  state,
  retry,
} = useAsync<Simpanan>(
  async () => {
    const res = await apiService.getSimpananById(simpananId.value)
    return res.data.data
  },
  { immediate: true, isEmpty: (d) => !d },
)

const isCancelled = computed(
  () => simpanan.value?.status === 'DIBATALKAN' || simpanan.value?.status === 'BATAL',
)

const isFromSHU = computed(() => {
  if (!simpanan.value) return false
  const ket = (simpanan.value.keterangan || '').toLowerCase()
  return ket.includes('shu') || ket.includes('sisa hasil usaha')
})

const canModify = computed(() => {
  if (!simpanan.value || !canWrite.value) return false
  if (isCancelled.value) return false
  if (simpanan.value.jenisSimpanan === 'POKOK') return false
  if (isFromSHU.value) return false
  return true
})

const openBatalModal = () => {
  batalAlasan.value = ''
  batalError.value = null
  showBatalModal.value = true
}

const closeBatalModal = () => {
  if (actionLoading.value) return
  showBatalModal.value = false
  batalAlasan.value = ''
  batalError.value = null
}

const handleBatalSubmit = async () => {
  batalError.value = null
  if (!batalAlasan.value.trim()) {
    batalError.value = 'Alasan pembatalan wajib diisi.'
    return
  }

  actionLoading.value = true
  try {
    await apiService.batalSimpanan(simpananId.value, batalAlasan.value.trim())
    toast.success('Simpanan dibatalkan', `Transaksi ${simpananId.value} telah dibatalkan.`)
    showBatalModal.value = false
    await retry()
  } catch (err: any) {
    batalError.value =
      err?.response?.data?.message ||
      err?.appError?.pesan ||
      'Transaksi simpanan tidak dapat dibatalkan.'
  } finally {
    actionLoading.value = false
  }
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && showBatalModal.value && !actionLoading.value) {
    closeBatalModal()
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <div class="simpanan-detail-page">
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
            <li aria-current="page">{{ simpanan?.id || simpananId }}</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Detail Transaksi Simpanan</h1>
            <StatusBadge v-if="simpanan" :code="simpanan.status || 'AKTIF'" />
          </div>
          <p class="ds-page-header__desc ds-code">{{ simpanan?.id || simpananId }}</p>
        </div>
      </div>

      <div v-if="canModify && simpanan" class="ds-page-header__actions">
        <RouterLink
          :to="{ name: 'simpanan-update', params: { id: simpanan.id } }"
          class="ds-btn ds-btn--primary"
        >
          <AppIcon name="pencil-simple" :size="16" />
          <span>Ubah Simpanan</span>
        </RouterLink>
        <button type="button" class="ds-btn ds-btn--danger" @click="openBatalModal">
          <span>Batalkan</span>
        </button>
      </div>
    </header>

    <section v-if="state === 'loading'" class="ds-card detail-card">
      <div class="ds-card__body detail-skeleton">
        <span v-for="n in 6" :key="n" class="ds-skeleton" style="width: 70%; height: 18px" />
      </div>
    </section>

    <section v-else-if="state === 'error'" class="ds-card detail-card">
      <div class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat detail simpanan</h2>
        <p class="ds-body">Data transaksi tidak dapat dimuat saat ini. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>
    </section>

    <div v-else-if="simpanan" class="detail-stack detail-card">
      <!-- Nominal Summary -->
      <section class="ds-stat">
        <span class="ds-overline ds-text-secondary">
          {{ isCancelled ? 'Nominal Dibatalkan' : 'Nominal Setoran' }}
        </span>
        <div class="ds-kpi ds-num" :class="{ 'nominal-cancelled': isCancelled }">
          {{ rupiah(simpanan.nominal) }}
        </div>
        <div class="ds-stat__foot">
          {{ JENIS_LABEL[simpanan.jenisSimpanan] ?? simpanan.jenisSimpanan }}
          <template v-if="simpanan.periode"> · Periode {{ formatPeriode(simpanan.periode) }}</template>
        </div>
      </section>

      <!-- Info Pembatalan -->
      <div v-if="isCancelled" class="ds-alert ds-alert--danger" role="status">
        <AppIcon name="warning" />
        <div>
          <div class="ds-alert__title">Transaksi Dibatalkan</div>
          <div class="ds-body">
            Alasan: {{ simpanan.alasanPembatalan || simpanan.keterangan || '-' }} · Oleh:
            {{ simpanan.dibatalkanOleh || 'Pengurus' }}
            <template v-if="simpanan.dibatalkanPada">
              · {{ tanggalWaktu(simpanan.dibatalkanPada) }}
            </template>
          </div>
        </div>
      </div>

      <!-- Detail Data -->
      <section class="ds-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Rincian Transaksi</h2>
        </div>
        <div class="ds-card__body">
          <dl class="ds-dl">
            <div>
              <dt>ID Transaksi</dt>
              <dd class="ds-code">{{ simpanan.id }}</dd>
            </div>
            <div>
              <dt>Anggota</dt>
              <dd class="member-dd">
                <RouterLink
                  :to="{ name: 'anggota-detail', params: { id: simpanan.anggotaId } }"
                  class="ds-code"
                >
                  {{ simpanan.nomorAnggota || simpanan.anggotaId }}
                </RouterLink>
                <span class="ds-caption">{{ simpanan.namaAnggota || '-' }}</span>
              </dd>
            </div>
            <div>
              <dt>Jenis Simpanan</dt>
              <dd>{{ JENIS_LABEL[simpanan.jenisSimpanan] ?? simpanan.jenisSimpanan }}</dd>
            </div>
            <div v-if="simpanan.jenisSimpanan === 'WAJIB'">
              <dt>Periode</dt>
              <dd>{{ simpanan.periode ? formatPeriode(simpanan.periode) : '-' }}</dd>
            </div>
            <div>
              <dt>Tanggal Setor</dt>
              <dd>{{ tanggal(simpanan.tanggalSetor) }}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd><StatusBadge :code="simpanan.status || 'AKTIF'" /></dd>
            </div>
            <div>
              <dt>Waktu Pencatatan</dt>
              <dd>{{ tanggalWaktu(simpanan.createdAt) }}</dd>
            </div>
            <div v-if="simpanan.keterangan">
              <dt>Keterangan</dt>
              <dd>{{ simpanan.keterangan }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <!-- Catatan Lock -->
      <div v-if="isFromSHU" class="ds-alert ds-alert--info" role="status">
        <AppIcon name="wallet" />
        <div>
          <strong>Simpanan Hasil Pembagian SHU:</strong> Transaksi ini dibuat otomatis melalui tutup
          buku tahunan sehingga tidak dapat diubah atau dibatalkan secara langsung.
        </div>
      </div>

      <div v-else-if="simpanan.jenisSimpanan === 'POKOK'" class="ds-alert ds-alert--info" role="status">
        <AppIcon name="wallet" />
        <div>
          <strong>Simpanan Pokok Bersifat Final:</strong> Simpanan pokok mengaktivasi keanggotaan dan
          tidak dapat diubah atau dibatalkan.
        </div>
      </div>
    </div>

    <!-- Modal Batalkan Simpanan -->
    <div
      v-if="showBatalModal"
      class="ds-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="batal-simpanan-title"
      @click.self="closeBatalModal"
    >
      <div class="ds-modal">
        <div class="ds-modal__head">
          <h3 id="batal-simpanan-title" class="ds-h3">Batalkan Transaksi Simpanan</h3>
          <button
            type="button"
            class="ds-icon-btn ds-icon-btn--plain"
            aria-label="Tutup dialog"
            :disabled="actionLoading"
            @click="closeBatalModal"
          >
            <AppIcon name="x" :size="16" />
          </button>
        </div>

        <div class="ds-modal__body">
          <div v-if="batalError" class="ds-alert ds-alert--danger" role="alert">
            <AppIcon name="warning" />
            <div>{{ batalError }}</div>
          </div>

          <p class="ds-body">
            Pembatalan transaksi <strong class="ds-code">{{ simpanan?.id }}</strong> sebesar
            <strong>{{ rupiah(simpanan?.nominal) }}</strong> akan mengurangi saldo simpanan anggota.
            Alasan pembatalan wajib diisi.
          </p>

          <div class="ds-field" :class="{ 'is-invalid': batalError && !batalAlasan.trim() }">
            <label for="batalAlasan" class="ds-field__label">
              Alasan Pembatalan <span class="ds-field__req">*</span>
            </label>
            <textarea
              id="batalAlasan"
              v-model="batalAlasan"
              class="ds-textarea"
              placeholder="Contoh: Kesalahan input nominal atau pencatatan ganda..."
              :disabled="actionLoading"
            />
          </div>
        </div>

        <div class="ds-modal__foot">
          <button
            type="button"
            class="ds-btn ds-btn--secondary"
            :disabled="actionLoading"
            @click="closeBatalModal"
          >
            Batal
          </button>
          <button
            type="button"
            class="ds-btn ds-btn--danger"
            :disabled="actionLoading"
            :aria-busy="actionLoading"
            @click="handleBatalSubmit"
          >
            Batalkan Transaksi
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-card {
  max-width: 780px;
}

.detail-stack {
  display: grid;
  gap: var(--mb-space-5);
}

.detail-skeleton {
  display: grid;
  gap: var(--mb-space-4);
}

.nominal-cancelled {
  text-decoration: line-through;
  color: var(--mb-text-muted);
}

.member-dd {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}
</style>
