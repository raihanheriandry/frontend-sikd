<script setup lang="ts">
import { computed, ref } from 'vue'
import { apiService, type Simpanan } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { periode as formatPeriode, rupiah, tanggalPendek } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const authStore = useAuthStore()
const { canWrite, isOwn } = useAccess()

const isAnggota = computed(() => isOwn.value || authStore.isAnggota)
const canManage = computed(() => !isAnggota.value && (canWrite.value || authStore.canManageSimpanan))

const search = ref('')
const jenis = ref('ALL')
const status = ref('ALL')
const periode = ref('')
const nominalMin = ref<number | undefined>(undefined)
const nominalMax = ref<number | undefined>(undefined)
const page = ref(1)
const perPage = 10

const JENIS_LABEL: Record<string, string> = {
  POKOK: 'Pokok',
  WAJIB: 'Wajib',
  SUKARELA: 'Sukarela',
}

const {
  data: simpananList,
  state,
  run,
  retry,
} = useAsync<Simpanan[]>(
  async () => {
    const res = await apiService.getAllSimpanan(
      search.value.trim() || undefined,
      jenis.value,
      periode.value.trim() || undefined,
      nominalMin.value,
      nominalMax.value,
      status.value,
    )
    return res.data.data ?? []
  },
  { immediate: true },
)

const totalItems = computed(() => simpananList.value?.length ?? 0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage)))
const paginatedList = computed(() => {
  const list = simpananList.value ?? []
  const safePage = Math.min(page.value, totalPages.value)
  const start = (safePage - 1) * perPage
  return list.slice(start, start + perPage)
})

const hasActiveFilter = computed(
  () =>
    search.value.trim() !== '' ||
    jenis.value !== 'ALL' ||
    status.value !== 'ALL' ||
    periode.value.trim() !== '' ||
    (nominalMin.value !== undefined && nominalMin.value !== null && String(nominalMin.value) !== '') ||
    (nominalMax.value !== undefined && nominalMax.value !== null && String(nominalMax.value) !== ''),
)

const applyFilter = () => {
  page.value = 1
  run()
}

const resetFilter = () => {
  search.value = ''
  jenis.value = 'ALL'
  status.value = 'ALL'
  periode.value = ''
  nominalMin.value = undefined
  nominalMax.value = undefined
  page.value = 1
  run()
}

const isCancelled = (s: Simpanan) => s.status === 'DIBATALKAN' || s.status === 'BATAL'
</script>

<template>
  <div class="simpanan-list-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-wallet" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li aria-current="page">{{ isAnggota ? 'Simpanan Saya' : 'Simpanan' }}</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">
              {{ isAnggota ? 'Daftar Simpanan Saya' : 'Daftar Transaksi Simpanan' }}
            </h1>
          </div>
          <p class="ds-page-header__desc">
            {{
              isAnggota
                ? 'Catatan mutasi setoran simpanan pokok, wajib, dan sukarela milik kamu.'
                : 'Kelola catatan setoran simpanan pokok, wajib, dan sukarela seluruh anggota.'
            }}
          </p>
        </div>
      </div>

      <div v-if="canManage" class="ds-page-header__actions">
        <RouterLink :to="{ name: 'simpanan-kepatuhan' }" class="ds-btn ds-btn--secondary">
          <AppIcon name="check" :size="16" />
          <span>Kepatuhan Simpanan</span>
        </RouterLink>
        <RouterLink :to="{ name: 'simpanan-pokok-create' }" class="ds-btn ds-btn--secondary">
          <AppIcon name="wallet" :size="16" />
          <span>Catat Simpanan Pokok</span>
        </RouterLink>
        <RouterLink :to="{ name: 'simpanan-create' }" class="ds-btn ds-btn--primary">
          <AppIcon name="plus" :size="16" />
          <span>Catat Simpanan Baru</span>
        </RouterLink>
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
            placeholder="Cari ID simpanan, no. anggota, atau nama..."
            aria-label="Cari transaksi simpanan"
          />
        </div>

        <div class="ds-toolbar__filters">
          <select v-model="jenis" class="ds-select" aria-label="Filter jenis simpanan" @change="applyFilter">
            <option value="ALL">Semua Jenis</option>
            <option value="POKOK">Pokok</option>
            <option value="WAJIB">Wajib</option>
            <option value="SUKARELA">Sukarela</option>
          </select>

          <select v-model="status" class="ds-select" aria-label="Filter status simpanan" @change="applyFilter">
            <option value="ALL">Semua Status</option>
            <option value="AKTIF">Aktif</option>
            <option value="DIBATALKAN">Dibatalkan</option>
          </select>

          <input
            v-model="periode"
            type="month"
            class="ds-input"
            aria-label="Filter periode simpanan wajib"
            @change="applyFilter"
          />

          <input
            v-model.number="nominalMin"
            type="number"
            min="0"
            class="ds-input filter-num"
            placeholder="Nominal Min"
            aria-label="Nominal minimum"
          />

          <input
            v-model.number="nominalMax"
            type="number"
            min="0"
            class="ds-input filter-num"
            placeholder="Nominal Maks"
            aria-label="Nominal maksimum"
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
              <th>ID Simpanan</th>
              <th>No. Anggota</th>
              <th>Nama Anggota</th>
              <th>Jenis</th>
              <th class="is-num">Nominal</th>
              <th>Periode</th>
              <th>Tanggal Setor</th>
              <th>Status</th>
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
        <h2 class="ds-h3">Gagal memuat daftar simpanan</h2>
        <p class="ds-body">Transaksi simpanan belum dapat diambil saat ini. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>

      <!-- Empty -->
      <div v-else-if="totalItems === 0" class="ds-empty">
        <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-wallet" /></svg>
        </div>
        <h2 class="ds-h3">
          {{ hasActiveFilter ? 'Tidak ada transaksi yang cocok' : 'Belum ada transaksi simpanan' }}
        </h2>
        <p class="ds-body">
          {{
            hasActiveFilter
              ? 'Coba ubah filter jenis, periode, status, atau rentang nominal.'
              : 'Setoran simpanan pokok, wajib, dan sukarela yang tercatat akan tampil di sini.'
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
          :to="{ name: 'simpanan-create' }"
          class="ds-btn ds-btn--primary"
        >
          <AppIcon name="plus" :size="16" />
          <span>Catat Simpanan Baru</span>
        </RouterLink>
      </div>

      <!-- Data Table -->
      <template v-else>
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>No</th>
                <th>ID Simpanan</th>
                <th>No. Anggota</th>
                <th>Nama Anggota</th>
                <th>Jenis</th>
                <th class="is-num">Nominal</th>
                <th>Periode</th>
                <th>Tanggal Setor</th>
                <th>Status</th>
                <th class="is-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(s, index) in paginatedList" :key="s.id">
                <td class="is-sub">{{ (page - 1) * perPage + index + 1 }}</td>
                <td>
                  <RouterLink :to="{ name: 'simpanan-detail', params: { id: s.id } }" class="ds-code">
                    {{ s.id }}
                  </RouterLink>
                </td>
                <td>
                  <RouterLink
                    :to="{ name: 'anggota-detail', params: { id: s.anggotaId } }"
                    class="ds-code"
                  >
                    {{ s.nomorAnggota || s.anggotaId }}
                  </RouterLink>
                </td>
                <td class="ds-cell-main">{{ s.namaAnggota || '-' }}</td>
                <td>{{ JENIS_LABEL[s.jenisSimpanan] ?? s.jenisSimpanan }}</td>
                <td class="is-num ds-cell-main" :class="{ 'nominal-cancelled': isCancelled(s) }">
                  {{ rupiah(s.nominal) }}
                </td>
                <td class="is-sub">{{ s.periode ? formatPeriode(s.periode) : '-' }}</td>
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
.filter-num {
  width: 130px;
}

.nominal-cancelled {
  text-decoration: line-through;
  color: var(--mb-text-muted);
}
</style>
