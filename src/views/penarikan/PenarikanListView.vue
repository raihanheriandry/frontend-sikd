<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { apiService, type Penarikan } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { rupiah, tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const authStore = useAuthStore()
const { canWrite, isOwn } = useAccess()

const isAnggota = computed(() => isOwn.value || authStore.isAnggota)
const canManage = computed(() => !isAnggota.value && (canWrite.value || authStore.canManageSimpanan))

const filterSumber = ref('ALL')
const filterStatus = ref('ALL')
const filterTanggalMulai = ref('')
const filterTanggalSelesai = ref('')
const searchQuery = ref('')
const page = ref(1)
const perPage = 10

const {
  data: penarikanList,
  state,
  run,
  retry,
} = useAsync<Penarikan[]>(
  async () => {
    const res = await apiService.getAllPenarikan({
      sumber: filterSumber.value,
      status: filterStatus.value,
      tanggalMulai: filterTanggalMulai.value || undefined,
      tanggalSelesai: filterTanggalSelesai.value || undefined,
      search: searchQuery.value.trim() || undefined,
    })
    return res.data.data ?? []
  },
  { immediate: true },
)

const totalItems = computed(() => penarikanList.value?.length ?? 0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage)))
const paginatedList = computed(() => {
  const list = penarikanList.value ?? []
  const safePage = Math.min(page.value, totalPages.value)
  const start = (safePage - 1) * perPage
  return list.slice(start, start + perPage)
})

const hasActiveFilter = computed(
  () =>
    searchQuery.value.trim() !== '' ||
    filterSumber.value !== 'ALL' ||
    filterStatus.value !== 'ALL' ||
    filterTanggalMulai.value !== '' ||
    filterTanggalSelesai.value !== '',
)

const applyFilter = () => {
  page.value = 1
  run()
}

const resetFilter = () => {
  filterSumber.value = 'ALL'
  filterStatus.value = 'ALL'
  filterTanggalMulai.value = ''
  filterTanggalSelesai.value = ''
  searchQuery.value = ''
  page.value = 1
  run()
}
</script>

<template>
  <div class="penarikan-list-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-wallet" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li aria-current="page">Penarikan Simpanan</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">
              {{ isAnggota ? 'Riwayat Penarikan Saya' : 'Penarikan Simpanan Sukarela' }}
            </h1>
          </div>
          <p class="ds-page-header__desc">
            {{
              isAnggota
                ? 'Daftar transaksi penarikan tunai maupun debit layanan dari saldo sukarela kamu.'
                : 'Pantau dan catat transaksi penarikan simpanan sukarela anggota secara manual maupun via layanan.'
            }}
          </p>
        </div>
      </div>

      <div v-if="canManage" class="ds-page-header__actions">
        <RouterLink :to="{ name: 'penarikan-create' }" class="ds-btn ds-btn--primary">
          <AppIcon name="plus" :size="16" />
          <span>Catat Penarikan</span>
        </RouterLink>
      </div>
    </header>

    <section class="ds-table-card">
      <form class="ds-toolbar" @submit.prevent="applyFilter">
        <div class="ds-search ds-toolbar__search">
          <AppIcon name="magnifying-glass" :size="16" />
          <input
            v-model="searchQuery"
            type="search"
            class="ds-input"
            placeholder="Cari ID penarikan atau anggota..."
            aria-label="Cari penarikan"
          />
        </div>

        <div class="ds-toolbar__filters">
          <select
            v-model="filterSumber"
            class="ds-select"
            aria-label="Filter sumber penarikan"
            @change="applyFilter"
          >
            <option value="ALL">Semua Sumber</option>
            <option value="MANUAL">Manual (Pengurus)</option>
            <option value="LAYANAN">Layanan (Integrasi)</option>
          </select>

          <select
            v-model="filterStatus"
            class="ds-select"
            aria-label="Filter status penarikan"
            @change="applyFilter"
          >
            <option value="ALL">Semua Status</option>
            <option value="BERHASIL">Berhasil</option>
            <option value="DIBATALKAN">Dibatalkan</option>
          </select>

          <input
            v-model="filterTanggalMulai"
            type="date"
            class="ds-input"
            aria-label="Tanggal mulai"
            @change="applyFilter"
          />

          <input
            v-model="filterTanggalSelesai"
            type="date"
            class="ds-input"
            aria-label="Tanggal selesai"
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
              <th>ID Penarikan</th>
              <th>Waktu</th>
              <th v-if="!isAnggota">Anggota</th>
              <th class="is-num">Nominal</th>
              <th>Sumber</th>
              <th>Status</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in 5" :key="n">
              <td v-for="c in isAnggota ? 6 : 7" :key="c">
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
        <h2 class="ds-h3">Gagal memuat data penarikan</h2>
        <p class="ds-body">Riwayat penarikan simpanan belum dapat dimuat saat ini. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>

      <!-- Empty -->
      <div v-else-if="totalItems === 0" class="ds-empty">
        <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-wallet" /></svg>
        </div>
        <h2 class="ds-h3">
          {{ hasActiveFilter ? 'Tidak ada penarikan yang cocok' : 'Belum ada transaksi penarikan' }}
        </h2>
        <p class="ds-body">
          {{
            hasActiveFilter
              ? 'Coba ubah filter sumber, status, atau rentang tanggal.'
              : 'Penarikan saldo simpanan sukarela manual maupun via pembayaran tagihan akan tampil di sini.'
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
          v-else-if="canManage"
          :to="{ name: 'penarikan-create' }"
          class="ds-btn ds-btn--primary"
        >
          <AppIcon name="plus" :size="16" />
          <span>Catat Penarikan</span>
        </RouterLink>
      </div>

      <!-- Table -->
      <template v-else>
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>ID Penarikan</th>
                <th>Waktu Transaksi</th>
                <th v-if="!isAnggota">Anggota</th>
                <th class="is-num">Nominal</th>
                <th>Sumber</th>
                <th>Status</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in paginatedList" :key="item.id">
                <td class="ds-code ds-cell-main">{{ item.id }}</td>
                <td class="is-sub">{{ tanggalWaktu(item.tanggal) }}</td>
                <td v-if="!isAnggota">
                  <RouterLink
                    :to="{ name: 'anggota-detail', params: { id: item.anggotaId } }"
                    class="ds-cell-main"
                  >
                    {{ item.namaAnggota || item.anggotaId }}
                  </RouterLink>
                  <span v-if="item.nomorAnggota" class="ds-cell-sub ds-code">
                    {{ item.nomorAnggota }}
                  </span>
                </td>
                <td class="is-num ds-cell-main">-{{ rupiah(item.nominal) }}</td>
                <td>
                  <span class="sumber-pill" :class="`sumber-pill--${item.sumber.toLowerCase()}`">
                    {{ item.sumber === 'MANUAL' ? 'Manual' : 'Layanan' }}
                  </span>
                  <span v-if="item.referensiId" class="ds-cell-sub ds-code">
                    Ref: {{ item.referensiId }}
                  </span>
                </td>
                <td><StatusBadge :code="item.status" /></td>
                <td class="is-sub">
                  <div>{{ item.keterangan || '-' }}</div>
                  <div v-if="item.alasanBatal" class="ds-caption ds-text-accent">
                    Alasan batal: {{ item.alasanBatal }}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="ds-pagination">
          <span>
            Menampilkan {{ (page - 1) * perPage + 1 }}–{{ Math.min(page * perPage, totalItems) }}
            dari {{ totalItems }} transaksi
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
.sumber-pill {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 var(--mb-space-3);
  border-radius: var(--mb-radius-full);
  font-size: var(--mb-caption-size);
  font-weight: 600;
}

.sumber-pill--manual {
  background: var(--mb-tone-info-bg);
  color: var(--mb-tone-info-fg);
}

.sumber-pill--layanan {
  background: var(--mb-tone-frozen-bg);
  color: var(--mb-tone-frozen-fg);
}
</style>
