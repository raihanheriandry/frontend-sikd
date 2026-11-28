<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import ChipFilter from '../components/ChipFilter.vue'
import { useAuthStore } from '@/stores/auth'
import { rupiah } from '@/utils/format'
import { getDaftarPlafon, type Plafon } from '../api'
import { toNumberOrNull, useAsync, useDebouncedWatch, useQueryRef } from '../composables'

// PBI-FE-KD2-03 Daftar Plafon Pinjaman (template: halaman daftar). ANGGOTA otomatis hanya melihat plafonnya
const auth = useAuthStore()
const pengelola = auth.hasRole(['ADMIN', 'PENGURUS'])
const search = useQueryRef('q')
const status = useQueryRef('status')
const limitMin = ref<number | ''>('')
const limitMax = ref<number | ''>('')

const { data, loading, error, load } = useAsync<Plafon[]>(
  () => getDaftarPlafon({ search: search.value, status: status.value,
    limitMin: toNumberOrNull(limitMin.value), limitMax: toNumberOrNull(limitMax.value) }),
  [],
)
useDebouncedWatch([search, status, limitMin, limitMax], load)
onMounted(load)

const adaFilter = computed(() => !!(search.value || status.value || limitMin.value !== '' || limitMax.value !== ''))
function reset(): void {
  search.value = ''
  status.value = ''
  limitMin.value = ''
  limitMax.value = ''
}

const statusOptions = [
  { value: '', label: 'Semua' },
  { value: 'AKTIF', label: 'Aktif' },
  { value: 'DIBEKUKAN', label: 'Dibekukan' },
  { value: 'DITUTUP', label: 'Ditutup' },
]
const columns: Column[] = [
  { key: 'no', label: 'No' },
  { key: 'id', label: 'ID Plafon' },
  { key: 'anggota', label: 'Anggota' },
  { key: 'limitPlafon', label: 'Limit', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'plafonTerpakai', label: 'Terpakai', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'sisaPlafon', label: 'Sisa', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'status', label: 'Status' },
  { key: 'aksi', label: 'Aksi' },
]
</script>

<template>
  <PageHeader title="Plafon Pinjaman" subtitle="Batas maksimum pinjaman yang diberikan kepada anggota."
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Plafon Pinjaman' }]">
    <template v-if="pengelola" #actions>
      <RouterLink to="/plafon-pinjaman/create" class="ds-btn ds-btn--primary"><AppIcon name="plus" :size="16" />Berikan Plafon</RouterLink>
    </template>
  </PageHeader>

  <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" :error="error" item-label="plafon"
             :empty-title="adaFilter ? 'Tidak ada plafon yang sesuai' : 'Belum ada plafon'"
             :empty-text="adaFilter ? 'Coba ubah kata kunci atau filter.' : 'Plafon yang diberikan kepada anggota akan muncul di sini.'"
             @retry="load">
    <template #toolbar>
      <label class="ds-search ds-toolbar__search">
        <AppIcon name="magnifying-glass" :size="16" />
        <input v-model="search" class="ds-input" type="search" placeholder="Cari nama, nomor anggota, atau ID plafon" aria-label="Cari plafon" />
      </label>
      <div class="ds-toolbar__filters">
        <input v-model="limitMin" class="ds-input" type="number" min="0" placeholder="Limit min. (Rp)" aria-label="Limit minimum" style="width: 150px" />
        <input v-model="limitMax" class="ds-input" type="number" min="0" placeholder="Limit maks. (Rp)" aria-label="Limit maksimum" style="width: 150px" />
      </div>
      <div class="ds-toolbar__end"><button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="reset">Reset</button></div>
    </template>
    <template #chips><ChipFilter v-model="status" :options="statusOptions" /></template>
    <template v-if="pengelola && !adaFilter" #empty-action>
      <RouterLink to="/plafon-pinjaman/create" class="ds-btn ds-btn--primary ds-btn--sm">Berikan Plafon</RouterLink>
    </template>

    <template #cell-no="{ row }">{{ data.indexOf(row) + 1 }}</template>
    <template #cell-id="{ row }"><RouterLink :to="`/plafon-pinjaman/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
    <template #cell-anggota="{ row }">
      <span class="ds-cell-main">{{ row.anggota.nama ?? row.anggota.id }}</span>
      <span class="ds-cell-sub">{{ row.anggota.nomorAnggota ?? row.anggota.id }}</span>
    </template>
    <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
    <template #cell-aksi="{ row }">
      <RouterLink :to="`/plafon-pinjaman/${row.id}`" class="ds-btn ds-btn--ghost ds-btn--sm">Detail</RouterLink>
    </template>
  </DataTable>
</template>
