<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type Anggota } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { tanggalPendek } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const route = useRoute()
const router = useRouter()
const { canWrite } = useAccess()

const search = ref((route.query.search as string) ?? '')
const status = ref((route.query.status as string) ?? 'ALL')
const page = ref(Math.max(1, Number(route.query.page ?? 1) || 1))
const perPage = 10

const statusOptions = [
  { value: 'ALL', label: 'Semua Status' },
  { value: 'MENUNGGU_VERIFIKASI', label: 'Menunggu Verifikasi' },
  { value: 'MENUNGGU_SETORAN_POKOK', label: 'Menunggu Setoran Pokok' },
  { value: 'AKTIF', label: 'Aktif' },
  { value: 'DIBEKUKAN', label: 'Dibekukan' },
  { value: 'NONAKTIF', label: 'Nonaktif' },
  { value: 'DITOLAK', label: 'Ditolak' },
  { value: 'KELUAR', label: 'Keluar' },
]

const {
  data: anggotaList,
  state,
  run,
  retry,
} = useAsync<Anggota[]>(
  async () => {
    const res = await apiService.getAllAnggota(
      search.value.trim() || undefined,
      status.value === 'ALL' ? undefined : status.value,
    )
    return res.data.data ?? []
  },
  { immediate: true },
)

const totalItems = computed(() => anggotaList.value?.length ?? 0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage)))
const paginatedList = computed(() => {
  const list = anggotaList.value ?? []
  const safePage = Math.min(page.value, totalPages.value)
  const start = (safePage - 1) * perPage
  return list.slice(start, start + perPage)
})

const hasActiveFilter = computed(() => search.value.trim() !== '' || status.value !== 'ALL')

const syncQuery = () => {
  const query: Record<string, string> = {}
  if (search.value.trim()) query.search = search.value.trim()
  if (status.value && status.value !== 'ALL') query.status = status.value
  if (page.value > 1) query.page = String(page.value)
  router.replace({ query })
}

const applyFilter = () => {
  page.value = 1
  syncQuery()
  run()
}

const resetFilter = () => {
  search.value = ''
  status.value = 'ALL'
  page.value = 1
  syncQuery()
  run()
}

watch(page, () => syncQuery())

watch(
  () => route.query.status,
  (val) => {
    const next = (val as string) || 'ALL'
    if (next !== status.value) {
      status.value = next
      page.value = 1
      run()
    }
  },
)
</script>

<template>
  <div class="anggota-list-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li aria-current="page">Anggota</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Daftar Anggota</h1>
          </div>
          <p class="ds-page-header__desc">
            Kelola pendaftaran, verifikasi, dan status keanggotaan warga desa.
          </p>
        </div>
      </div>

      <div class="ds-page-header__actions">
        <RouterLink v-if="canWrite" :to="{ name: 'anggota-create' }" class="ds-btn ds-btn--primary">
          <AppIcon name="plus" :size="16" />
          <span>Tambah Anggota Baru</span>
        </RouterLink>
      </div>
    </header>

    <section class="ds-table-card">
      <div class="ds-toolbar">
        <form class="ds-search ds-toolbar__search" @submit.prevent="applyFilter">
          <AppIcon name="magnifying-glass" :size="16" />
          <input
            v-model="search"
            type="search"
            class="ds-input"
            placeholder="Cari no. anggota, nama, NIK, atau email..."
            aria-label="Cari anggota"
          />
        </form>

        <div class="ds-toolbar__filters">
          <select
            v-model="status"
            class="ds-select"
            aria-label="Filter status keanggotaan"
            @change="applyFilter"
          >
            <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="applyFilter">
            Cari
          </button>
        </div>

        <div v-if="hasActiveFilter" class="ds-toolbar__end">
          <button type="button" class="ds-btn ds-btn--ghost ds-btn--sm" @click="resetFilter">
            Reset Filter
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="state === 'loading'" class="ds-table-wrap">
        <table class="ds-table">
          <thead>
            <tr>
              <th>No</th>
              <th>ID</th>
              <th>No. Anggota</th>
              <th>Nama</th>
              <th>NIK</th>
              <th>Email</th>
              <th>Telepon</th>
              <th>Status</th>
              <th>Tgl Daftar</th>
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
        <h2 class="ds-h3">Gagal memuat daftar anggota</h2>
        <p class="ds-body">Data anggota belum dapat diambil saat ini. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>

      <!-- Empty -->
      <div v-else-if="totalItems === 0" class="ds-empty">
        <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
        </div>
        <h2 class="ds-h3">
          {{ hasActiveFilter ? 'Tidak ada anggota yang cocok' : 'Belum ada anggota terdaftar' }}
        </h2>
        <p class="ds-body">
          {{
            hasActiveFilter
              ? 'Coba ubah kata kunci pencarian atau pilih status keanggotaan lain.'
              : 'Daftarkan calon anggota pertama untuk mulai mencatat keanggotaan koperasi.'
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
        <RouterLink
          v-else-if="canWrite"
          :to="{ name: 'anggota-create' }"
          class="ds-btn ds-btn--primary"
        >
          <AppIcon name="plus" :size="16" />
          <span>Tambah Anggota Baru</span>
        </RouterLink>
      </div>

      <!-- Table -->
      <template v-else>
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>No</th>
                <th>ID</th>
                <th>No. Anggota</th>
                <th>Nama</th>
                <th>NIK</th>
                <th>Email</th>
                <th>Telepon</th>
                <th>Status</th>
                <th>Tgl Daftar</th>
                <th class="is-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(anggota, index) in paginatedList" :key="anggota.id">
                <td class="is-sub">{{ (page - 1) * perPage + index + 1 }}</td>
                <td>
                  <RouterLink
                    :to="{ name: 'anggota-detail', params: { id: anggota.id } }"
                    class="ds-code"
                  >
                    {{ anggota.id }}
                  </RouterLink>
                </td>
                <td class="ds-code">{{ anggota.nomorAnggota }}</td>
                <td class="ds-cell-main">{{ anggota.nama }}</td>
                <td class="ds-code is-sub">{{ anggota.nik }}</td>
                <td class="is-sub">{{ anggota.email }}</td>
                <td class="ds-code is-sub">{{ anggota.telepon }}</td>
                <td><StatusBadge :code="anggota.statusKeanggotaan" /></td>
                <td class="is-sub">{{ tanggalPendek(anggota.tanggalDaftar) }}</td>
                <td class="is-action">
                  <RouterLink :to="{ name: 'anggota-detail', params: { id: anggota.id } }">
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
            dari {{ totalItems }} anggota
          </span>

          <div v-if="totalPages > 1" class="ds-pagination__pages">
            <button
              type="button"
              class="ds-page-btn"
              :disabled="page <= 1"
              @click="page--"
            >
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
            <button
              type="button"
              class="ds-page-btn"
              :disabled="page >= totalPages"
              @click="page++"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </template>
    </section>
  </div>
</template>
