<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAsync } from '@/composables/useAsync'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { getDaftarAnggotaKD3, type AnggotaKD3 } from '@/modules/kd3/api'

const searchInput = ref('')
const search = ref('')
const aktifFilter = ref('ALL')
const page = ref(1)
const perPage = 10

const {
  data: anggotaList,
  state,
  run,
  retry,
} = useAsync<AnggotaKD3[]>(
  async () => getDaftarAnggotaKD3({
    search: search.value || undefined,
    aktif: aktifFilter.value === 'ALL'
      ? undefined
      : aktifFilter.value === 'AKTIF',
  }),
  { immediate: true },
)

const filteredList = computed(() => anggotaList.value ?? [])
const totalItems = computed(() => filteredList.value.length)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage)))

const paginatedList = computed(() => {
  const start = (page.value - 1) * perPage
  return filteredList.value.slice(start, start + perPage)
})

const applyFilter = () => {
  search.value = searchInput.value.trim()
  page.value = 1
  run()
}

const resetFilter = () => {
  searchInput.value = ''
  search.value = ''
  aktifFilter.value = 'ALL'
  page.value = 1
  run()
}

const formatStatus = (anggota: AnggotaKD3) => {
  if (anggota.statusKeanggotaan) return anggota.statusKeanggotaan
  return anggota.aktif ? 'AKTIF' : 'NONAKTIF'
}
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64">
            <use href="#x3d-kd3" />
          </svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Gerai &amp; Persediaan</li>
            <li aria-current="page">Anggota</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Daftar Anggota</h1>
          </div>
          <p class="ds-page-header__desc">
            Lihat data anggota koperasi yang terdaftar pada modul Keanggotaan.
          </p>
        </div>
      </div>
    </header>

    <section class="ds-table-card">
      <div class="ds-toolbar">
        <form class="ds-search ds-toolbar__search" @submit.prevent="applyFilter">
          <AppIcon name="magnifying-glass" :size="16" />
          <input
            v-model="searchInput"
            type="search"
            class="ds-input"
            placeholder="Cari nomor anggota, nama, email, atau telepon..."
            aria-label="Cari anggota"
          />
        </form>

        <div class="ds-toolbar__filters">
          <select
            v-model="aktifFilter"
            class="ds-select"
            aria-label="Filter status aktif"
            @change="applyFilter"
          >
            <option value="ALL">Semua Status</option>
            <option value="AKTIF">Aktif</option>
            <option value="NONAKTIF">Nonaktif</option>
          </select>

          <button
            type="button"
            class="ds-btn ds-btn--secondary ds-btn--sm"
            @click="applyFilter"
          >
            Cari
          </button>
        </div>

        <div v-if="search || aktifFilter !== 'ALL'" class="ds-toolbar__end">
          <button
            type="button"
            class="ds-btn ds-btn--ghost ds-btn--sm"
            @click="resetFilter"
          >
            Reset Filter
          </button>
        </div>
      </div>

      <div v-if="state === 'loading'" class="ds-table-wrap">
        <table class="ds-table">
          <thead>
            <tr>
              <th>No</th>
              <th>No. Anggota</th>
              <th>Nama</th>
              <th>Email</th>
              <th>Telepon</th>
              <th>Status Keanggotaan</th>
              <th>Status Aktif</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in 5" :key="n">
              <td v-for="c in 7" :key="c">
                <span class="ds-skeleton" style="width: 75%" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else-if="state === 'error'" class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat daftar anggota</h2>
        <p class="ds-body">
          Data anggota dari KD1 belum dapat diambil. Silakan coba lagi.
        </p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">
          Coba Lagi
        </button>
      </div>

      <div v-else-if="totalItems === 0" class="ds-empty">
        <h2 class="ds-h3">
          {{ search || aktifFilter !== 'ALL'
            ? 'Tidak ada anggota yang cocok'
            : 'Belum ada data anggota' }}
        </h2>
        <p class="ds-body">
          {{
            search || aktifFilter !== 'ALL'
              ? 'Coba ubah kata kunci pencarian atau filter status.'
              : 'Data anggota belum tersedia dari modul Keanggotaan.'
          }}
        </p>
        <button
          v-if="search || aktifFilter !== 'ALL'"
          type="button"
          class="ds-btn ds-btn--secondary"
          @click="resetFilter"
        >
          Reset Filter
        </button>
      </div>

      <template v-else>
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>No</th>
                <th>No. Anggota</th>
                <th>Nama</th>
                <th>Email</th>
                <th>Telepon</th>
                <th>Status Keanggotaan</th>
                <th>Status Aktif</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(anggota, index) in paginatedList"
                :key="anggota.nomorAnggota || index"
              >
                <td class="is-sub">
                  {{ (page - 1) * perPage + index + 1 }}
                </td>
                <td class="ds-code">
                  {{ anggota.nomorAnggota || '-' }}
                </td>
                <td class="ds-cell-main">
                  {{ anggota.nama || '-' }}
                </td>
                <td class="is-sub">{{ anggota.email || '-' }}</td>
                <td class="ds-code is-sub">{{ anggota.telepon || '-' }}</td>
                <td>
                  <StatusBadge :code="formatStatus(anggota)" />
                </td>
                <td>
                  <StatusBadge :code="anggota.aktif ? 'AKTIF' : 'NONAKTIF'" />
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