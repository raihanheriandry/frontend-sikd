<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type AkunResponse, type Role } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const route = useRoute()
const router = useRouter()
const { canWrite } = useAccess()

const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Admin',
  PENGURUS: 'Pengurus',
  KASIR: 'Kasir',
  PETUGAS_GUDANG: 'Petugas Gudang',
  ANGGOTA: 'Anggota',
}

const roleOptions = [
  { value: 'ALL', label: 'Semua Role' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'PENGURUS', label: 'Pengurus' },
  { value: 'KASIR', label: 'Kasir' },
  { value: 'PETUGAS_GUDANG', label: 'Petugas Gudang' },
  { value: 'ANGGOTA', label: 'Anggota' },
]

const statusOptions = [
  { value: 'ALL', label: 'Semua Status' },
  { value: 'true', label: 'Aktif' },
  { value: 'false', label: 'Nonaktif' },
]

const search = ref((route.query.search as string) ?? '')
const selectedRole = ref((route.query.role as string) ?? 'ALL')
const selectedStatus = ref((route.query.status as string) ?? 'ALL')
const page = ref(Math.max(1, Number(route.query.page ?? 1) || 1))
const perPage = 10

const {
  data: akunList,
  state,
  run,
  retry,
} = useAsync<AkunResponse[]>(
  async () => {
    const isAktifParam =
      selectedStatus.value === 'ALL' ? undefined : selectedStatus.value === 'true'
    const res = await apiService.getAllAkun(
      selectedRole.value === 'ALL' ? undefined : selectedRole.value,
      isAktifParam,
    )
    return res.data.data ?? []
  },
  { immediate: true },
)

const filteredAkunList = computed(() => {
  const list = akunList.value ?? []
  if (!search.value.trim()) return list
  const q = search.value.toLowerCase().trim()
  return list.filter(
    (a) =>
      a.username.toLowerCase().includes(q) ||
      a.nama.toLowerCase().includes(q) ||
      a.id.toLowerCase().includes(q),
  )
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredAkunList.value.length / perPage)))

const paginatedAkunList = computed(() => {
  const safePage = Math.min(page.value, totalPages.value)
  const start = (safePage - 1) * perPage
  return filteredAkunList.value.slice(start, start + perPage)
})

const hasActiveFilter = computed(
  () => search.value.trim() !== '' || selectedRole.value !== 'ALL' || selectedStatus.value !== 'ALL',
)

const syncQuery = () => {
  const query: Record<string, string> = {}
  if (search.value.trim()) query.search = search.value.trim()
  if (selectedRole.value !== 'ALL') query.role = selectedRole.value
  if (selectedStatus.value !== 'ALL') query.status = selectedStatus.value
  if (page.value > 1) query.page = String(page.value)
  router.replace({ query })
}

watch([selectedRole, selectedStatus], () => {
  page.value = 1
  syncQuery()
  run()
})

watch(search, () => {
  page.value = 1
  syncQuery()
})

watch(page, () => {
  syncQuery()
})

const resetFilter = () => {
  search.value = ''
  selectedRole.value = 'ALL'
  selectedStatus.value = 'ALL'
  page.value = 1
  syncQuery()
  run()
}

const assignmentText = (akun: AkunResponse): string => {
  if (akun.role === 'ANGGOTA' && akun.anggotaId) return `Anggota ${akun.anggotaId}`
  if (akun.role === 'KASIR' && akun.geraiId) return `Gerai ${akun.geraiId}`
  if (akun.role === 'PETUGAS_GUDANG' && akun.gudangId) return `Gudang ${akun.gudangId}`
  return '-'
}
</script>

<template>
  <div class="akun-list-page">
    <header class="ds-page-header ds-page-header--mod ds-mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-umum" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Umum</li>
            <li aria-current="page">Akun Pengguna</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Daftar Akun Pengguna</h1>
          </div>
          <p class="ds-page-header__desc">
            Kelola kredensial akun, penugasan entitas, dan status akses seluruh pengguna SIKopDes.
          </p>
        </div>
      </div>

      <div class="ds-page-header__actions">
        <RouterLink v-if="canWrite" :to="{ name: 'akun-create' }" class="ds-btn ds-btn--primary">
          <AppIcon name="plus" :size="16" />
          <span>Tambah Akun</span>
        </RouterLink>
      </div>
    </header>

    <section class="ds-table-card">
      <!-- Toolbar Pencarian & Filter -->
      <div class="ds-toolbar">
        <div class="ds-search ds-toolbar__search">
          <AppIcon name="magnifying-glass" :size="16" />
          <input
            v-model="search"
            type="search"
            class="ds-input"
            placeholder="Cari ID akun, username, atau nama..."
            aria-label="Cari akun"
          />
        </div>

        <div class="ds-toolbar__filters">
          <select v-model="selectedRole" class="ds-select" aria-label="Filter role">
            <option v-for="opt in roleOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <select v-model="selectedStatus" class="ds-select" aria-label="Filter status aktif">
            <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div v-if="hasActiveFilter" class="ds-toolbar__end">
          <button type="button" class="ds-btn ds-btn--ghost ds-btn--sm" @click="resetFilter">
            Reset Filter
          </button>
        </div>
      </div>

      <!-- Loading Skeleton -->
      <div v-if="state === 'loading'" class="ds-table-wrap">
        <table class="ds-table">
          <thead>
            <tr>
              <th>No</th>
              <th>ID Akun</th>
              <th>Username</th>
              <th>Nama Lengkap</th>
              <th>Role</th>
              <th>Penugasan</th>
              <th>Status</th>
              <th class="is-action">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in 5" :key="n">
              <td v-for="c in 8" :key="c">
                <span class="ds-skeleton" style="width: 75%" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Error State -->
      <div v-else-if="state === 'error'" class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat daftar akun</h2>
        <p class="ds-body">
          Data akun belum bisa diambil saat ini. Periksa koneksi atau coba muat ulang.
        </p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredAkunList.length === 0" class="ds-empty">
        <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-umum" /></svg>
        </div>
        <h2 class="ds-h3">
          {{ hasActiveFilter ? 'Tidak ada akun yang cocok' : 'Belum ada akun terdaftar' }}
        </h2>
        <p class="ds-body">
          {{
            hasActiveFilter
              ? 'Coba ubah kata kunci pencarian atau reset filter role dan status.'
              : 'Tambahkan akun baru untuk pengurus, kasir, petugas gudang, atau anggota.'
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
          :to="{ name: 'akun-create' }"
          class="ds-btn ds-btn--primary"
        >
          <AppIcon name="plus" :size="16" />
          <span>Tambah Akun</span>
        </RouterLink>
      </div>

      <!-- Data Table -->
      <template v-else>
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>No</th>
                <th>ID Akun</th>
                <th>Username</th>
                <th>Nama Lengkap</th>
                <th>Role</th>
                <th>Penugasan</th>
                <th>Status</th>
                <th class="is-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(akun, index) in paginatedAkunList" :key="akun.id">
                <td class="is-sub">{{ (page - 1) * perPage + index + 1 }}</td>
                <td>
                  <RouterLink
                    :to="{ name: 'akun-detail', params: { id: akun.id } }"
                    class="ds-code"
                  >
                    {{ akun.id }}
                  </RouterLink>
                </td>
                <td class="ds-code ds-cell-main">{{ akun.username }}</td>
                <td class="ds-cell-main">{{ akun.nama }}</td>
                <td>{{ ROLE_LABEL[akun.role] ?? akun.role }}</td>
                <td class="ds-code is-sub">{{ assignmentText(akun) }}</td>
                <td>
                  <StatusBadge :code="akun.isAktif ? 'AKTIF' : 'NONAKTIF'" />
                </td>
                <td class="is-action">
                  <RouterLink :to="{ name: 'akun-detail', params: { id: akun.id } }">
                    Detail
                  </RouterLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="ds-pagination">
          <span>
            Menampilkan {{ (page - 1) * perPage + 1 }}–{{
              Math.min(page * perPage, filteredAkunList.length)
            }}
            dari {{ filteredAkunList.length }} akun
          </span>

          <div v-if="totalPages > 1" class="ds-pagination__pages">
            <button
              type="button"
              class="ds-page-btn"
              :disabled="page <= 1"
              aria-label="Halaman sebelumnya"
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
              aria-label="Halaman berikutnya"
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
