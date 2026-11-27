<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type DetailPeriodeResponse } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { useToast } from '@/composables/useToast'
import { angkaId, rupiah, tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

type ConfirmAction = 'HITUNG' | 'TETAPKAN' | 'BAGIKAN' | 'HAPUS'

const route = useRoute()
const router = useRouter()
const { canWrite } = useAccess()
const toast = useToast()

const periodeId = computed(() => route.params.id as string)
const searchQuery = ref('')
const sortBy = ref('totalSHU')
const sortDir = ref('desc')

const actionLoading = ref(false)
const confirmAction = ref<ConfirmAction | null>(null)

const {
  data: periode,
  state,
  run,
  retry,
} = useAsync<DetailPeriodeResponse>(
  async () => {
    const res = await apiService.getPeriodeTutupBukuById(periodeId.value, {
      search: searchQuery.value.trim() || undefined,
      sortBy: sortBy.value,
      sortDir: sortDir.value,
    })
    return res.data.data
  },
  { immediate: true, isEmpty: (d) => !d },
)

const alokasiList = computed(() => periode.value?.alokasi ?? [])

const openConfirm = (action: ConfirmAction) => {
  confirmAction.value = action
}

const closeConfirm = () => {
  if (actionLoading.value) return
  confirmAction.value = null
}

const confirmMeta = computed(() => {
  const tahun = periode.value?.tahun ?? ''
  switch (confirmAction.value) {
    case 'HITUNG':
      return {
        title: periode.value?.status === 'DIHITUNG' ? 'Hitung Ulang SHU' : 'Hitung SHU Periode',
        body: `Sistem akan mengambil data simpanan serta kontribusi transaksi dari Simpan Pinjam (KD2), Gerai (KD3), dan Tagihan (KD5) untuk menghitung alokasi SHU tahun ${tahun}.`,
        button: periode.value?.status === 'DIHITUNG' ? 'Ya, Hitung Ulang' : 'Ya, Hitung SHU',
        danger: false,
      }
    case 'TETAPKAN':
      return {
        title: 'Tetapkan Hasil Perhitungan SHU',
        body: `Tetapkan hasil perhitungan SHU tahun ${tahun} untuk ${angkaId(periode.value?.jumlahPenerima ?? 0)} anggota penerima dengan total ${rupiah(periode.value?.totalSHU)}. Setelah ditetapkan, hasil perhitungan terkunci.`,
        button: 'Ya, Tetapkan SHU',
        danger: false,
      }
    case 'BAGIKAN':
      return {
        title: 'Bagikan SHU ke Simpanan Sukarela',
        body: `Distribusikan total ${rupiah(periode.value?.totalSHUDibagikan ?? periode.value?.totalSHU)} ke simpanan sukarela ${angkaId(periode.value?.jumlahPenerima ?? 0)} anggota penerima. Tindakan ini permanen dan tidak dapat dibatalkan.`,
        button: 'Ya, Bagikan SHU',
        danger: false,
      }
    case 'HAPUS':
      return {
        title: 'Hapus Periode Tutup Buku',
        body: `Hapus periode tutup buku tahun ${tahun} beserta seluruh draf atau hasil perhitungan alokasi SHU di dalamnya?`,
        button: 'Ya, Hapus Periode',
        danger: true,
      }
    default:
      return null
  }
})

const executeConfirmAction = async () => {
  if (!confirmAction.value) return
  actionLoading.value = true
  try {
    if (confirmAction.value === 'HITUNG') {
      await apiService.hitungSHU(periodeId.value)
      toast.success('Perhitungan SHU selesai', `Alokasi SHU tahun ${periode.value?.tahun} berhasil dihitung.`)
      confirmAction.value = null
      await run()
    } else if (confirmAction.value === 'TETAPKAN') {
      await apiService.tetapkanSHU(periodeId.value)
      toast.success('SHU ditetapkan', `Hasil SHU tahun ${periode.value?.tahun} telah dikunci.`)
      confirmAction.value = null
      await run()
    } else if (confirmAction.value === 'BAGIKAN') {
      await apiService.bagikanSHU(periodeId.value)
      toast.success('SHU dibagikan', 'Simpanan sukarela anggota telah otomatis ditambahkan.')
      confirmAction.value = null
      await run()
    } else if (confirmAction.value === 'HAPUS') {
      await apiService.deletePeriodeTutupBuku(periodeId.value)
      toast.success('Periode dihapus', `Periode tahun ${periode.value?.tahun} telah dihapus.`)
      confirmAction.value = null
      router.push({ name: 'tutup-buku-list' })
    }
  } catch {
    // ErrorDialog otomatis menampilkan pesan API termasuk 503 bila KD2/KD3/KD5 tidak tersedia
    confirmAction.value = null
  } finally {
    actionLoading.value = false
  }
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && confirmAction.value && !actionLoading.value) {
    closeConfirm()
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <div class="tutup-buku-detail-page">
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
            <li aria-current="page">Tahun {{ periode?.tahun || '...' }}</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Tutup Buku Tahun {{ periode?.tahun || '' }}</h1>
            <StatusBadge v-if="periode" :code="periode.status" />
          </div>
          <p v-if="periode" class="ds-page-header__desc ds-code">
            {{ periode.id }} · Jasa Modal {{ periode.persenJasaModal }}% · Jasa Usaha
            {{ periode.persenJasaUsaha }}%
          </p>
        </div>
      </div>

      <!-- Tombol Aksi Sesuai Status (maks 1 tombol primary) -->
      <div v-if="canWrite && periode" class="ds-page-header__actions">
        <template v-if="periode.status === 'DRAF'">
          <button
            type="button"
            class="ds-btn ds-btn--primary"
            :disabled="actionLoading"
            @click="openConfirm('HITUNG')"
          >
            <AppIcon name="chart-bar" :size="16" />
            <span>Hitung SHU</span>
          </button>
          <button
            type="button"
            class="ds-btn ds-btn--danger"
            :disabled="actionLoading"
            @click="openConfirm('HAPUS')"
          >
            <span>Hapus Periode</span>
          </button>
        </template>

        <template v-else-if="periode.status === 'DIHITUNG'">
          <button
            type="button"
            class="ds-btn ds-btn--secondary"
            :disabled="actionLoading"
            @click="openConfirm('HITUNG')"
          >
            <span>Hitung Ulang</span>
          </button>
          <button
            type="button"
            class="ds-btn ds-btn--primary"
            :disabled="actionLoading"
            @click="openConfirm('TETAPKAN')"
          >
            <AppIcon name="check" :size="16" />
            <span>Tetapkan SHU</span>
          </button>
          <button
            type="button"
            class="ds-btn ds-btn--danger"
            :disabled="actionLoading"
            @click="openConfirm('HAPUS')"
          >
            <span>Hapus Periode</span>
          </button>
        </template>

        <template v-else-if="periode.status === 'DITETAPKAN'">
          <button
            type="button"
            class="ds-btn ds-btn--primary"
            :disabled="actionLoading"
            @click="openConfirm('BAGIKAN')"
          >
            <AppIcon name="hand-coins" :size="16" />
            <span>Bagikan SHU</span>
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
    </div>

    <!-- Error -->
    <section v-else-if="state === 'error'" class="ds-card">
      <div class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat detail periode tutup buku</h2>
        <p class="ds-body">Data periode tutup buku belum dapat diambil saat ini. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>
    </section>

    <!-- Success -->
    <div v-else-if="periode" class="detail-stack">
      <!-- 4 Kartu Ringkasan -->
      <div class="stat-grid-4">
        <div class="ds-stat ds-mod ds-mod--kd1">
          <span class="ds-stat__label">Total SHU</span>
          <div class="ds-stat__value ds-num">{{ rupiah(periode.totalSHU) }}</div>
          <div class="ds-stat__foot">
            Modal {{ periode.persenJasaModal }}% · Usaha {{ periode.persenJasaUsaha }}%
          </div>
        </div>

        <div class="ds-stat">
          <span class="ds-stat__label">Total Jasa Modal</span>
          <div class="ds-stat__value ds-num">{{ rupiah(periode.totalJasaModalDibagikan ?? 0) }}</div>
          <div class="ds-stat__foot">Kontribusi saldo simpanan</div>
        </div>

        <div class="ds-stat">
          <span class="ds-stat__label">Total Jasa Usaha</span>
          <div class="ds-stat__value ds-num">{{ rupiah(periode.totalJasaUsahaDibagikan ?? 0) }}</div>
          <div class="ds-stat__foot">Kontribusi pinjaman &amp; belanja</div>
        </div>

        <div class="ds-stat">
          <span class="ds-stat__label">Sisa Pembulatan</span>
          <div class="ds-stat__value ds-num">{{ rupiah(periode.sisaPembulatan ?? 0) }}</div>
          <div class="ds-stat__foot">{{ angkaId(periode.jumlahPenerima ?? 0) }} anggota penerima</div>
        </div>
      </div>

      <!-- Status Guidance Banner -->
      <div v-if="periode.status === 'DRAF'" class="ds-alert ds-alert--info" role="status">
        <AppIcon name="calendar-blank" />
        <div>
          Periode masih berstatus <strong>Draf</strong>. Klik <strong>Hitung SHU</strong> untuk
          mengalkulasi alokasi SHU seluruh anggota yang memenuhi syarat.
        </div>
      </div>
      <div v-else-if="periode.status === 'DIHITUNG'" class="ds-alert ds-alert--warning" role="status">
        <AppIcon name="warning" />
        <div>
          Perhitungan selesai namun belum dikunci. Periksa rincian alokasi di bawah, lalu klik
          <strong>Tetapkan SHU</strong> jika sudah sesuai.
        </div>
      </div>
      <div v-else-if="periode.status === 'DITETAPKAN'" class="ds-alert ds-alert--info" role="status">
        <AppIcon name="check" />
        <div>
          Hasil perhitungan ditetapkan pada {{ tanggalWaktu(periode.tanggalDitetapkan) }}. Klik
          <strong>Bagikan SHU</strong> untuk menerbitkan simpanan sukarela anggota.
        </div>
      </div>
      <div v-else class="ds-alert ds-alert--success" role="status">
        <AppIcon name="check" />
        <div>
          SHU tahun {{ periode.tahun }} telah selesai dibagikan ke simpanan sukarela masing-masing
          anggota penerima.
        </div>
      </div>

      <!-- Tabel Alokasi Anggota -->
      <section class="ds-table-card">
        <form class="ds-toolbar" @submit.prevent="run">
          <div class="ds-search ds-toolbar__search">
            <AppIcon name="magnifying-glass" :size="16" />
            <input
              v-model="searchQuery"
              type="search"
              class="ds-input"
              placeholder="Cari nomor atau nama anggota..."
              aria-label="Cari alokasi SHU anggota"
            />
          </div>

          <div class="ds-toolbar__filters">
            <button type="submit" class="ds-btn ds-btn--secondary ds-btn--sm">Cari</button>
          </div>

          <div class="ds-toolbar__end">
            <span class="ds-caption">{{ alokasiList.length }} anggota terdaftar</span>
          </div>
        </form>

        <div v-if="alokasiList.length === 0" class="ds-empty">
          <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
            <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
          </div>
          <h2 class="ds-h3">Belum ada rincian alokasi SHU</h2>
          <p class="ds-body">
            {{
              periode.status === 'DRAF'
                ? 'Jalankan perhitungan SHU terlebih dahulu untuk menampilkan alokasi per anggota.'
                : 'Tidak ada anggota yang cocok dengan kata kunci pencarian.'
            }}
          </p>
        </div>

        <div v-else class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>No. Anggota</th>
                <th>Nama Anggota</th>
                <th>Status</th>
                <th class="is-num">Basis Simpanan</th>
                <th class="is-num">Basis Transaksi</th>
                <th class="is-num">Jasa Modal</th>
                <th class="is-num">Jasa Usaha</th>
                <th class="is-num">Total SHU</th>
                <th class="is-action">Mutasi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in alokasiList" :key="item.id">
                <td>
                  <RouterLink
                    :to="{ name: 'anggota-detail', params: { id: item.anggotaId } }"
                    class="ds-code"
                  >
                    {{ item.nomorAnggota }}
                  </RouterLink>
                </td>
                <td class="ds-cell-main">{{ item.namaAnggota }}</td>
                <td><StatusBadge :code="item.statusAnggota" /></td>
                <td class="is-num is-sub">{{ rupiah(item.totalSimpanan) }}</td>
                <td class="is-num is-sub">{{ rupiah(item.totalTransaksi) }}</td>
                <td class="is-num">{{ rupiah(item.shuJasaModal) }}</td>
                <td class="is-num">{{ rupiah(item.shuJasaUsaha) }}</td>
                <td class="is-num ds-cell-main">{{ rupiah(item.totalSHU) }}</td>
                <td class="is-action">
                  <RouterLink
                    v-if="item.simpananId"
                    :to="{ name: 'simpanan-detail', params: { id: item.simpananId } }"
                  >
                    Simpanan
                  </RouterLink>
                  <span v-else class="is-sub">-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <!-- Modal Konfirmasi Aksi (Hitung / Tetapkan / Bagikan / Hapus) -->
    <div
      v-if="confirmAction && confirmMeta"
      class="ds-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutup-buku-modal-title"
      @click.self="closeConfirm"
    >
      <div class="ds-modal">
        <div class="ds-modal__head">
          <h3 id="tutup-buku-modal-title" class="ds-h3">{{ confirmMeta.title }}</h3>
          <button
            type="button"
            class="ds-icon-btn ds-icon-btn--plain"
            aria-label="Tutup dialog"
            :disabled="actionLoading"
            @click="closeConfirm"
          >
            <AppIcon name="x" :size="16" />
          </button>
        </div>

        <div class="ds-modal__body">
          <p class="ds-body">{{ confirmMeta.body }}</p>
        </div>

        <div class="ds-modal__foot">
          <button
            type="button"
            class="ds-btn ds-btn--secondary"
            :disabled="actionLoading"
            @click="closeConfirm"
          >
            Batal
          </button>
          <button
            type="button"
            class="ds-btn"
            :class="confirmMeta.danger ? 'ds-btn--danger' : 'ds-btn--primary'"
            :disabled="actionLoading"
            :aria-busy="actionLoading"
            @click="executeConfirmAction"
          >
            {{ confirmMeta.button }}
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
</style>
