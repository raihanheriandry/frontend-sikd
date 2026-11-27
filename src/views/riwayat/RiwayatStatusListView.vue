<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { apiService, type RiwayatStatusAnggota } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const route = useRoute()

const search = ref((route.query.search as string) || '')
const statusBaru = ref('ALL')
const startDate = ref('')
const endDate = ref('')
const page = ref(1)
const perPage = 10

const statusOptions = [
  { value: 'ALL', label: 'Semua Status Baru' },
  { value: 'MENUNGGU_VERIFIKASI', label: 'Menunggu Verifikasi' },
  { value: 'MENUNGGU_SETORAN_POKOK', label: 'Menunggu Setoran Pokok' },
  { value: 'AKTIF', label: 'Aktif' },
  { value: 'DIBEKUKAN', label: 'Dibekukan' },
  { value: 'NONAKTIF', label: 'Nonaktif' },
  { value: 'DITOLAK', label: 'Ditolak' },
  { value: 'KELUAR', label: 'Keluar' },
]

const {
  data: riwayatList,
  state,
  run,
  retry,
} = useAsync<RiwayatStatusAnggota[]>(
  async () => {
    const res = await apiService.getAllRiwayat(
      search.value.trim() || undefined,
      statusBaru.value,
      startDate.value || undefined,
      endDate.value || undefined,
    )
    return res.data.data ?? []
  },
  { immediate: true },
)

const totalItems = computed(() => riwayatList.value?.length ?? 0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage)))
const paginatedList = computed(() => {
  const list = riwayatList.value ?? []
  const safePage = Math.min(page.value, totalPages.value)
  const start = (safePage - 1) * perPage
  return list.slice(start, start + perPage)
})

const hasActiveFilter = computed(
  () =>
    search.value.trim() !== '' ||
    statusBaru.value !== 'ALL' ||
    startDate.value !== '' ||
    endDate.value !== '',
)

const applyFilter = () => {
  page.value = 1
  run()
}

const resetFilter = () => {
  search.value = ''
  statusBaru.value = 'ALL'
  startDate.value = ''
  endDate.value = ''
  page.value = 1
  run()
}
</script>

<template>
  <div class="riwayat-list-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li aria-current="page">Riwayat Status</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Riwayat Status Keanggotaan</h1>
          </div>
          <p class="ds-page-header__desc">
            Audit kronologis perubahan status keanggotaan oleh pengurus maupun pemeriksaan otomatis
            sistem.
          </p>
        </div>
      </div>
    </header>

    <section class="ds-table-card">
      <form class="ds-toolbar" @submit.prevent="applyFilter">
        <div class="ds-search ds-toolbar__search">
          <AppIcon name="magnifying-glass" :size="16" />
          <input
            v-model="search"
            type="search"
            class="ds-input"
            placeholder="Cari no. anggota atau nama..."
            aria-label="Cari riwayat status"
          />
        </div>

        <div class="ds-toolbar__filters">
          <select
            v-model="statusBaru"
            class="ds-select"
            aria-label="Filter status baru"
            @change="applyFilter"
          >
            <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <input
            v-model="startDate"
            type="date"
            class="ds-input"
            aria-label="Dari tanggal"
            @change="applyFilter"
          />

          <input
            v-model="endDate"
            type="date"
            class="ds-input"
            aria-label="Sampai tanggal"
            @change="applyFilter"
          />

          <button type="submit" class="ds-btn ds-btn--secondary ds-btn--sm">Terapkan</button>
        </div>

        <div v-if="hasActiveFilter" class="ds-toolbar__end">
          <button type="button" class="ds-btn ds-btn--ghost ds-btn--sm" @click="resetFilter">
            Reset Filter
          </button>
        </div>
      </form>

      <!-- Loading -->
      <div v-if="state === 'loading'" class="ds-table-wrap">
        <table class="ds-table">
          <thead>
            <tr>
              <th>No</th>
              <th>ID Riwayat</th>
              <th>No. Anggota</th>
              <th>Nama Anggota</th>
              <th>Status Sebelumnya</th>
              <th>Status Baru</th>
              <th>Alasan</th>
              <th>Waktu</th>
              <th>Diubah Oleh</th>
              <th class="is-action">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in 5" :key="n">
              <td v-for="c in 10" :key="c">
                <span class="ds-skeleton" style="width: 75%" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Error -->
      <div v-else-if="state === 'error'" class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat riwayat status</h2>
        <p class="ds-body">Catatan riwayat belum dapat diambil saat ini. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>

      <!-- Empty -->
      <div v-else-if="totalItems === 0" class="ds-empty">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="clock" :size="34" />
        </div>
        <h2 class="ds-h3">
          {{ hasActiveFilter ? 'Tidak ada riwayat yang cocok' : 'Belum ada riwayat status' }}
        </h2>
        <p class="ds-body">
          {{
            hasActiveFilter
              ? 'Coba ubah filter status baru atau rentang tanggal yang dipilih.'
              : 'Setiap perubahan status keanggotaan akan tercatat otomatis di sini.'
          }}
        </p>
        <button
          v-if="hasActiveFilter"
          type="button"
          class="ds-btn ds-btn--secondary"
          @click="resetFilter"
        >
          Reset Filter
        </button>
      </div>

      <!-- Table -->
      <template v-else>
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>No</th>
                <th>ID Riwayat</th>
                <th>No. Anggota</th>
                <th>Nama Anggota</th>
                <th>Status Sebelumnya</th>
                <th>Status Baru</th>
                <th>Alasan</th>
                <th>Waktu Perubahan</th>
                <th>Diubah Oleh</th>
                <th class="is-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, index) in paginatedList" :key="r.id">
                <td class="is-sub">{{ (page - 1) * perPage + index + 1 }}</td>
                <td>
                  <RouterLink
                    :to="{ name: 'riwayat-status-detail', params: { id: r.id } }"
                    class="ds-code"
                  >
                    {{ r.id }}
                  </RouterLink>
                </td>
                <td>
                  <RouterLink
                    :to="{ name: 'anggota-detail', params: { id: r.anggotaId } }"
                    class="ds-code"
                  >
                    {{ r.nomorAnggota || r.anggotaId }}
                  </RouterLink>
                </td>
                <td class="ds-cell-main">{{ r.namaAnggota || '-' }}</td>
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

        <div class="ds-pagination">
          <span>
            Menampilkan {{ (page - 1) * perPage + 1 }}–{{ Math.min(page * perPage, totalItems) }}
            dari {{ totalItems }} riwayat
          </span>

          <div v-if="totalPages > 1" class="ds-pagination__pages">
            <button type="button" class="ds-page-btn" :disabled="page <= 1" @click="page--">
              Sebelumnya
            </button>
            <button
              v-for="p in totalPages"
              :key="p"
              type="button"
              class="ds-page-btn"
              :aria-current="p === page ? 'page' : undefined"
              @click="page = p"
            >
              {{ p }}
            </button>
            <button type="button" class="ds-page-btn" :disabled="page >= totalPages" @click="page++">
              Berikutnya
            </button>
          </div>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.alasan-cell {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
