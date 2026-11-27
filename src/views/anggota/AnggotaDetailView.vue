<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type DetailAnggotaResponse, type SaldoSukarelaResponse } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { useToast } from '@/composables/useToast'
import { periode, rupiah, tanggal, tanggalPendek, tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

type ModalAction = 'VERIFIKASI' | 'TOLAK' | 'BEKUKAN' | 'AKTIFKAN' | 'KELUAR'

const route = useRoute()
const router = useRouter()
const { canWrite, isOwn } = useAccess()
const toast = useToast()

const anggotaId = computed(() => route.params.id as string)
const activeTab = ref<'simpanan' | 'riwayat'>(
  route.query.tab === 'riwayat' ? 'riwayat' : 'simpanan',
)

const saldoSukarela = ref<SaldoSukarelaResponse | null>(null)
const actionLoading = ref(false)

// Modal state
const showModal = ref(false)
const modalType = ref<ModalAction | null>(null)
const modalTitle = ref('')
const modalReason = ref('')
const modalError = ref<string | null>(null)
const modalDetails = ref<string[]>([])

const {
  data: anggota,
  state,
  run,
  retry,
} = useAsync<DetailAnggotaResponse>(
  async () => {
    const res = await apiService.getAnggotaById(anggotaId.value)
    const detail = res.data.data
    saldoSukarela.value = null

    if (detail.statusKeanggotaan !== 'DITOLAK') {
      try {
        const saldoRes = await apiService.getSaldoSukarela(anggotaId.value)
        saldoSukarela.value = saldoRes.data.data
      } catch {
        // Non-blocking
      }
    }
    return detail
  },
  { immediate: true, isEmpty: (d) => !d },
)

const isReasonRequired = computed(() =>
  ['TOLAK', 'BEKUKAN', 'KELUAR'].includes(modalType.value ?? ''),
)

const isDangerModal = computed(() =>
  ['TOLAK', 'BEKUKAN', 'KELUAR'].includes(modalType.value ?? ''),
)

const canEditAnggota = computed(() => {
  if (!canWrite.value || !anggota.value) return false
  return !['DITOLAK', 'KELUAR'].includes(anggota.value.statusKeanggotaan)
})

const shuRoute = computed(() =>
  isOwn.value
    ? { name: 'shu-saya' }
    : { name: 'shu-anggota-detail', params: { anggotaId: anggotaId.value } },
)

const setTab = (tab: 'simpanan' | 'riwayat') => {
  activeTab.value = tab
  router.replace({ query: { ...route.query, tab } })
}

const JENIS_LABEL: Record<string, string> = {
  POKOK: 'Pokok',
  WAJIB: 'Wajib',
  SUKARELA: 'Sukarela',
}

const openModal = (type: ModalAction) => {
  modalType.value = type
  modalReason.value = ''
  modalError.value = null
  modalDetails.value = []

  const titles: Record<ModalAction, string> = {
    VERIFIKASI: 'Verifikasi Calon Anggota',
    TOLAK: 'Tolak Pendaftaran Anggota',
    BEKUKAN: 'Bekukan Keanggotaan',
    AKTIFKAN: 'Aktifkan Kembali Anggota',
    KELUAR: 'Keluarkan Anggota dari Koperasi',
  }
  modalTitle.value = titles[type]
  showModal.value = true
}

const closeModal = () => {
  if (actionLoading.value) return
  showModal.value = false
  modalType.value = null
  modalReason.value = ''
  modalError.value = null
  modalDetails.value = []
}

const extractFailureDetails = (payload: any): string[] => {
  const details: string[] = []
  const data = payload?.data ?? payload
  if (!data || typeof data !== 'object') return details

  const arrayKeys = [
    { key: 'periodeTertunggak', label: 'Periode tertunggak' },
    { key: 'tunggakan', label: 'Periode tertunggak' },
    { key: 'pinjamanAktif', label: 'Pinjaman (KD2)' },
    { key: 'pengajuanPinjaman', label: 'Pengajuan pinjaman (KD2)' },
    { key: 'tagihanBelumLunas', label: 'Tagihan belanja tempo (KD5)' },
    { key: 'klaimBelumDitagih', label: 'Klaim belum ditagih (KD5)' },
    { key: 'kewajiban', label: 'Kewajiban tersisa' },
  ]

  for (const item of arrayKeys) {
    const val = data[item.key]
    if (Array.isArray(val) && val.length > 0) {
      const formatted = val.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join(', ')
      details.push(`${item.label}: ${formatted}`)
    }
  }

  if (typeof data.jumlahPinjamanAktif === 'number' && data.jumlahPinjamanAktif > 0) {
    details.push(`Pinjaman berjalan/diajukan di Simpan Pinjam: ${data.jumlahPinjamanAktif}`)
  }
  if (typeof data.jumlahTagihanBelumLunas === 'number' && data.jumlahTagihanBelumLunas > 0) {
    details.push(`Tagihan/klaim belum lunas di Tagihan: ${data.jumlahTagihanBelumLunas}`)
  }

  return details
}

const handleModalSubmit = async () => {
  modalError.value = null
  modalDetails.value = []

  if (isReasonRequired.value && !modalReason.value.trim()) {
    modalError.value = 'Alasan wajib diisi sebelum melanjutkan.'
    return
  }

  actionLoading.value = true
  try {
    if (modalType.value === 'VERIFIKASI') {
      await apiService.verifikasiAnggota(anggotaId.value, 'VERIFIKASI', modalReason.value.trim())
      toast.success(
        'Anggota diverifikasi',
        'Status berubah menjadi Menunggu Setoran Pokok.',
      )
    } else if (modalType.value === 'TOLAK') {
      await apiService.verifikasiAnggota(anggotaId.value, 'TOLAK', modalReason.value.trim())
      toast.success('Pendaftaran ditolak', 'Status keanggotaan berubah menjadi Ditolak.')
    } else if (modalType.value === 'BEKUKAN') {
      await apiService.updateStatusAnggota(anggotaId.value, 'DIBEKUKAN', modalReason.value.trim())
      toast.success('Anggota dibekukan', 'Akses layanan anggota dihentikan sementara.')
    } else if (modalType.value === 'AKTIFKAN') {
      await apiService.updateStatusAnggota(anggotaId.value, 'AKTIF', modalReason.value.trim())
      toast.success('Anggota diaktifkan kembali', 'Status keanggotaan kembali Aktif.')
    } else if (modalType.value === 'KELUAR') {
      await apiService.keluarAnggota(anggotaId.value, modalReason.value.trim())
      toast.success('Anggota dikeluarkan', 'Status berubah menjadi Keluar dan plafon ditutup.')
    }

    showModal.value = false
    modalType.value = null
    modalReason.value = ''
    await retry()
  } catch (err: any) {
    const httpStatus = err?.response?.status
    const payload = err?.response?.data
    if (httpStatus === 503) {
      modalError.value =
        payload?.message ||
        'Layanan Simpan Pinjam (KD2) atau Tagihan (KD5) sedang tidak tersedia. Coba lagi beberapa saat lagi.'
    } else {
      modalError.value =
        payload?.message ||
        err?.appError?.pesan ||
        'Permintaan belum dapat diproses. Periksa kembali syarat status anggota.'
    }
    modalDetails.value = extractFailureDetails(payload)
  } finally {
    actionLoading.value = false
  }
}

watch(anggotaId, () => {
  run()
})

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && showModal.value && !actionLoading.value) {
    closeModal()
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <div class="anggota-detail-page">
    <!-- Page Header -->
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <RouterLink
          v-if="!isOwn"
          :to="{ name: 'anggota-list' }"
          class="ds-icon-btn"
          aria-label="Kembali ke Daftar Anggota"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div v-else class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
        </div>

        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li v-if="!isOwn"><RouterLink :to="{ name: 'anggota-list' }">Anggota</RouterLink></li>
            <li aria-current="page">{{ isOwn ? 'Keanggotaan Saya' : anggota?.id || anggotaId }}</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">
              {{ isOwn ? 'Keanggotaan Saya' : anggota?.nama || 'Detail Anggota' }}
            </h1>
            <StatusBadge v-if="anggota" :code="anggota.statusKeanggotaan" />
          </div>
          <p v-if="anggota" class="ds-page-header__desc ds-code">
            <template v-if="isOwn">{{ anggota.nama }} · </template>
            {{ anggota.id }} · {{ anggota.nomorAnggota }}
          </p>
        </div>
      </div>

      <!-- Tombol Aksi (Hanya Admin & Pengurus via canWrite) -->
      <div v-if="canWrite && anggota" class="ds-page-header__actions">
        <RouterLink
          v-if="canEditAnggota"
          :to="{ name: 'anggota-update', params: { id: anggota.id } }"
          class="ds-btn ds-btn--secondary"
        >
          <AppIcon name="pencil-simple" :size="16" />
          <span>Ubah Data</span>
        </RouterLink>

        <!-- MENUNGGU_VERIFIKASI -->
        <template v-if="anggota.statusKeanggotaan === 'MENUNGGU_VERIFIKASI'">
          <button type="button" class="ds-btn ds-btn--primary" @click="openModal('VERIFIKASI')">
            <AppIcon name="check" :size="16" />
            <span>Verifikasi</span>
          </button>
          <button type="button" class="ds-btn ds-btn--danger" @click="openModal('TOLAK')">
            <span>Tolak</span>
          </button>
        </template>

        <!-- MENUNGGU_SETORAN_POKOK -->
        <template v-else-if="anggota.statusKeanggotaan === 'MENUNGGU_SETORAN_POKOK'">
          <RouterLink
            :to="{ name: 'simpanan-pokok-create', query: { anggotaId: anggota.id } }"
            class="ds-btn ds-btn--primary"
          >
            <AppIcon name="wallet" :size="16" />
            <span>Catat Simpanan Pokok</span>
          </RouterLink>
        </template>

        <!-- AKTIF -->
        <template v-else-if="anggota.statusKeanggotaan === 'AKTIF'">
          <RouterLink
            :to="{ name: 'simpanan-create', query: { anggotaId: anggota.id } }"
            class="ds-btn ds-btn--primary"
          >
            <AppIcon name="plus" :size="16" />
            <span>Catat Simpanan</span>
          </RouterLink>
          <button type="button" class="ds-btn ds-btn--secondary" @click="openModal('BEKUKAN')">
            <span>Bekukan</span>
          </button>
          <button type="button" class="ds-btn ds-btn--danger" @click="openModal('KELUAR')">
            <span>Keluarkan</span>
          </button>
        </template>

        <!-- NONAKTIF -->
        <template v-else-if="anggota.statusKeanggotaan === 'NONAKTIF'">
          <RouterLink
            :to="{ name: 'simpanan-create', query: { anggotaId: anggota.id, jenis: 'WAJIB' } }"
            class="ds-btn ds-btn--secondary"
          >
            <AppIcon name="plus" :size="16" />
            <span>Catat Simpanan Wajib</span>
          </RouterLink>
          <button type="button" class="ds-btn ds-btn--primary" @click="openModal('AKTIFKAN')">
            <AppIcon name="check" :size="16" />
            <span>Aktifkan Kembali</span>
          </button>
          <button type="button" class="ds-btn ds-btn--danger" @click="openModal('KELUAR')">
            <span>Keluarkan</span>
          </button>
        </template>

        <!-- DIBEKUKAN -->
        <template v-else-if="anggota.statusKeanggotaan === 'DIBEKUKAN'">
          <button type="button" class="ds-btn ds-btn--primary" @click="openModal('AKTIFKAN')">
            <AppIcon name="check" :size="16" />
            <span>Aktifkan Kembali</span>
          </button>
          <button type="button" class="ds-btn ds-btn--danger" @click="openModal('KELUAR')">
            <span>Keluarkan</span>
          </button>
        </template>
      </div>
    </header>

    <!-- Loading -->
    <div v-if="state === 'loading'" class="detail-stack">
      <div class="stat-grid-4">
        <div v-for="n in 4" :key="n" class="ds-stat">
          <span class="ds-skeleton" style="width: 55%; height: 14px" />
          <span class="ds-skeleton" style="width: 75%; height: 28px" />
        </div>
      </div>
      <section class="ds-card">
        <div class="ds-card__body detail-skeleton">
          <span v-for="n in 6" :key="n" class="ds-skeleton" style="width: 70%; height: 16px" />
        </div>
      </section>
    </div>

    <!-- Error -->
    <section v-else-if="state === 'error'" class="ds-card">
      <div class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat detail anggota</h2>
        <p class="ds-body">Data keanggotaan tidak dapat dimuat saat ini. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>
    </section>

    <!-- Success -->
    <div v-else-if="anggota" class="detail-stack">
      <!-- Ringkasan 4 Kartu Simpanan -->
      <div class="stat-grid-4">
        <div class="ds-stat">
          <span class="ds-stat__label">Simpanan Pokok</span>
          <div class="ds-stat__value ds-num">{{ rupiah(anggota.totalSimpananPokok) }}</div>
        </div>
        <div class="ds-stat">
          <span class="ds-stat__label">Simpanan Wajib</span>
          <div class="ds-stat__value ds-num">{{ rupiah(anggota.totalSimpananWajib) }}</div>
        </div>
        <div class="ds-stat">
          <span class="ds-stat__label">Simpanan Sukarela</span>
          <div class="ds-stat__value ds-num">{{ rupiah(anggota.totalSimpananSukarela) }}</div>
        </div>
        <div class="ds-stat ds-mod ds-mod--kd1">
          <span class="ds-stat__label">Total Simpanan Aktif</span>
          <div class="ds-stat__value ds-num">{{ rupiah(anggota.totalSimpanan) }}</div>
        </div>
      </div>

      <!-- Identitas & Saldo Sukarela -->
      <div class="info-grid">
        <section class="ds-card">
          <div class="ds-card__head">
            <h2 class="ds-h3">Identitas Anggota</h2>
          </div>
          <div class="ds-card__body">
            <dl class="ds-dl">
              <div>
                <dt>ID Anggota</dt>
                <dd class="ds-code">{{ anggota.id }}</dd>
              </div>
              <div>
                <dt>Nomor Anggota</dt>
                <dd class="ds-code">{{ anggota.nomorAnggota }}</dd>
              </div>
              <div>
                <dt>Nama Lengkap</dt>
                <dd>{{ anggota.nama }}</dd>
              </div>
              <div>
                <dt>NIK</dt>
                <dd class="ds-code">{{ anggota.nik }}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{{ anggota.email }}</dd>
              </div>
              <div>
                <dt>Telepon</dt>
                <dd class="ds-code">{{ anggota.telepon }}</dd>
              </div>
              <div>
                <dt>Alamat</dt>
                <dd class="alamat-val">{{ anggota.alamat }}</dd>
              </div>
              <div>
                <dt>Tanggal Daftar</dt>
                <dd>{{ tanggal(anggota.tanggalDaftar) }}</dd>
              </div>
              <div>
                <dt>Tanggal Aktivasi</dt>
                <dd>
                  {{
                    anggota.tanggalAktivasi
                      ? tanggalWaktu(anggota.tanggalAktivasi)
                      : 'Belum pernah diaktifkan'
                  }}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <!-- Saldo Simpanan Sukarela & Tautan SHU -->
        <section class="ds-card">
          <div class="ds-card__head">
            <h2 class="ds-h3">Saldo Sukarela &amp; SHU</h2>
            <RouterLink :to="shuRoute">Lihat Riwayat SHU</RouterLink>
          </div>
          <div class="ds-card__body">
            <dl v-if="saldoSukarela" class="ds-dl ds-dl--total">
              <div>
                <dt>Total Sukarela Disetor</dt>
                <dd class="ds-num">{{ rupiah(saldoSukarela.totalSukarela) }}</dd>
              </div>
              <div>
                <dt>Total Penarikan &amp; Debit</dt>
                <dd class="ds-num">{{ rupiah(saldoSukarela.totalPenarikan) }}</dd>
              </div>
              <div>
                <dt>Saldo Sukarela Tersedia</dt>
                <dd class="ds-num">{{ rupiah(saldoSukarela.saldo) }}</dd>
              </div>
            </dl>

            <div v-else class="ds-alert ds-alert--info">
              <AppIcon name="wallet" />
              <div>Informasi saldo simpanan sukarela belum tersedia untuk status ini.</div>
            </div>

            <div class="saldo-links">
              <RouterLink :to="{ name: 'penarikan-list' }">Lihat Riwayat Penarikan</RouterLink>
              <RouterLink
                :to="{ name: 'riwayat-status-list', query: { search: anggota.nomorAnggota } }"
              >
                Lihat Semua Riwayat Status
              </RouterLink>
            </div>
          </div>
        </section>
      </div>

      <!-- Tabbed Riwayat Simpanan & Riwayat Status -->
      <section class="ds-table-card">
        <div class="tab-header">
          <div class="ds-tabs" role="tablist" aria-label="Riwayat Anggota">
            <button
              type="button"
              role="tab"
              class="ds-tab"
              :aria-selected="activeTab === 'simpanan'"
              @click="setTab('simpanan')"
            >
              Riwayat Simpanan
              <span class="ds-tab__count">{{ anggota.listSimpanan.length }}</span>
            </button>
            <button
              type="button"
              role="tab"
              class="ds-tab"
              :aria-selected="activeTab === 'riwayat'"
              @click="setTab('riwayat')"
            >
              Riwayat Status Keanggotaan
              <span class="ds-tab__count">{{ anggota.listRiwayatStatus.length }}</span>
            </button>
          </div>
        </div>

        <!-- Tab: Riwayat Simpanan -->
        <template v-if="activeTab === 'simpanan'">
          <div v-if="anggota.listSimpanan.length === 0" class="ds-empty">
            <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
              <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-wallet" /></svg>
            </div>
            <h3 class="ds-h3">Belum ada transaksi simpanan</h3>
            <p class="ds-body">Riwayat simpanan pokok, wajib, dan sukarela akan muncul di sini.</p>
          </div>
          <div v-else class="ds-table-wrap">
            <table class="ds-table">
              <thead>
                <tr>
                  <th>ID Simpanan</th>
                  <th>Jenis</th>
                  <th class="is-num">Nominal</th>
                  <th>Periode</th>
                  <th>Tanggal Setor</th>
                  <th>Status</th>
                  <th class="is-action">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="s in anggota.listSimpanan" :key="s.id">
                  <td>
                    <RouterLink :to="{ name: 'simpanan-detail', params: { id: s.id } }" class="ds-code">
                      {{ s.id }}
                    </RouterLink>
                  </td>
                  <td class="ds-cell-main">{{ JENIS_LABEL[s.jenisSimpanan] ?? s.jenisSimpanan }}</td>
                  <td class="is-num ds-cell-main">{{ rupiah(s.nominal) }}</td>
                  <td class="is-sub">{{ s.periode ? periode(s.periode) : '-' }}</td>
                  <td class="is-sub">{{ tanggalPendek(s.tanggalSetor) }}</td>
                  <td><StatusBadge :code="s.status || 'AKTIF'" /></td>
                  <td class="is-action">
                    <RouterLink :to="{ name: 'simpanan-detail', params: { id: s.id } }">
                      Detail
                    </RouterLink>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- Tab: Riwayat Status Keanggotaan -->
        <template v-else>
          <div v-if="anggota.listRiwayatStatus.length === 0" class="ds-empty">
            <div class="ds-empty__icon" aria-hidden="true">
              <AppIcon name="clock" :size="34" />
            </div>
            <h3 class="ds-h3">Belum ada riwayat status</h3>
            <p class="ds-body">Setiap perubahan status keanggotaan akan tercatat otomatis di sini.</p>
          </div>
          <div v-else class="ds-table-wrap">
            <table class="ds-table">
              <thead>
                <tr>
                  <th>ID Riwayat</th>
                  <th>Status Sebelumnya</th>
                  <th>Status Baru</th>
                  <th>Alasan</th>
                  <th>Waktu</th>
                  <th>Diubah Oleh</th>
                  <th class="is-action">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in anggota.listRiwayatStatus" :key="r.id">
                  <td>
                    <RouterLink
                      :to="{ name: 'riwayat-status-detail', params: { id: r.id } }"
                      class="ds-code"
                    >
                      {{ r.id }}
                    </RouterLink>
                  </td>
                  <td>
                    <StatusBadge v-if="r.statusSebelumnya" :code="r.statusSebelumnya" />
                    <span v-else class="is-sub">-</span>
                  </td>
                  <td><StatusBadge :code="r.statusBaru" /></td>
                  <td class="alasan-cell is-sub" :title="r.alasan || '-'">{{ r.alasan || '-' }}</td>
                  <td class="is-sub">{{ tanggalWaktu(r.tanggalPerubahan) }}</td>
                  <td>{{ r.diubahOleh === 'SISTEM' ? 'Sistem' : 'Pengurus' }}</td>
                  <td class="is-action">
                    <RouterLink :to="{ name: 'riwayat-status-detail', params: { id: r.id } }">
                      Detail
                    </RouterLink>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>
    </div>

    <!-- Modal 5 Aksi Keanggotaan (PBI-FE-KD1-12) -->
    <div
      v-if="canWrite && showModal"
      class="ds-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="aksi-anggota-title"
      @click.self="closeModal"
    >
      <div class="ds-modal">
        <div class="ds-modal__head">
          <h3 id="aksi-anggota-title" class="ds-h3">{{ modalTitle }}</h3>
          <button
            type="button"
            class="ds-icon-btn ds-icon-btn--plain"
            aria-label="Tutup dialog"
            :disabled="actionLoading"
            @click="closeModal"
          >
            <AppIcon name="x" :size="16" />
          </button>
        </div>

        <div class="ds-modal__body">
          <div v-if="modalError" class="ds-alert ds-alert--danger" role="alert">
            <AppIcon name="warning" />
            <div>
              <div class="ds-alert__title">{{ modalError }}</div>
              <ul v-if="modalDetails.length > 0" class="modal-error-list">
                <li v-for="(item, idx) in modalDetails" :key="idx">{{ item }}</li>
              </ul>
            </div>
          </div>

          <p class="ds-body">
            <template v-if="modalType === 'VERIFIKASI'">
              Verifikasi pendaftaran calon anggota <strong>{{ anggota?.nama }}</strong>. Status akan
              berubah menjadi <strong>Menunggu Setoran Pokok</strong>.
            </template>
            <template v-else-if="modalType === 'TOLAK'">
              Tolak pendaftaran <strong>{{ anggota?.nama }}</strong>. Tindakan ini bersifat final
              dan alasan penolakan wajib diisi.
            </template>
            <template v-else-if="modalType === 'BEKUKAN'">
              Bekukan keanggotaan <strong>{{ anggota?.nama }}</strong>. Plafon pinjaman dan belanja
              tempo akan ikut dibekukan.
            </template>
            <template v-else-if="modalType === 'AKTIFKAN'">
              Aktifkan kembali keanggotaan <strong>{{ anggota?.nama }}</strong>. Bila berstatus
              Nonaktif, sistem akan memeriksa pelunasan simpanan wajib 3 periode terakhir.
            </template>
            <template v-else-if="modalType === 'KELUAR'">
              Keluarkan <strong>{{ anggota?.nama }}</strong> dari koperasi. Sistem akan memeriksa
              bebas pinjaman (KD2) dan tagihan (KD5), menonaktifkan akun anggota, serta menutup
              plafon.
            </template>
          </p>

          <div class="ds-field" :class="{ 'is-invalid': isReasonRequired && modalError && !modalReason.trim() }">
            <label for="modalReason" class="ds-field__label">
              Alasan / Catatan
              <span v-if="isReasonRequired" class="ds-field__req">*</span>
              <span v-else class="ds-field__opt">(opsional)</span>
            </label>
            <textarea
              id="modalReason"
              v-model="modalReason"
              class="ds-textarea"
              placeholder="Tuliskan alasan atau catatan perubahan status..."
              :disabled="actionLoading"
            />
          </div>
        </div>

        <div class="ds-modal__foot">
          <button
            type="button"
            class="ds-btn ds-btn--secondary"
            :disabled="actionLoading"
            @click="closeModal"
          >
            Batal
          </button>
          <button
            type="button"
            class="ds-btn"
            :class="isDangerModal ? 'ds-btn--danger' : 'ds-btn--primary'"
            :disabled="actionLoading"
            :aria-busy="actionLoading"
            @click="handleModalSubmit"
          >
            Konfirmasi
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-stack {
  display: grid;
  gap: var(--mb-space-6);
}

.stat-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mb-space-4);
}

@media (max-width: 1023px) {
  .stat-grid-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .stat-grid-4 {
    grid-template-columns: 1fr;
  }
}

.info-grid {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--mb-space-6);
  align-items: start;
}

@media (max-width: 1023px) {
  .info-grid {
    grid-template-columns: 1fr;
  }
}

.detail-skeleton {
  display: grid;
  gap: var(--mb-space-4);
}

.alamat-val {
  max-width: 32ch;
}

.saldo-links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mb-space-4);
  margin-top: var(--mb-space-5);
  padding-top: var(--mb-space-4);
  border-top: 1px solid var(--mb-border);
}

.tab-header {
  padding: 0 var(--mb-space-5);
}

.alasan-cell {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.modal-error-list {
  margin: var(--mb-space-2) 0 0;
  padding-left: var(--mb-space-5);
}
</style>
