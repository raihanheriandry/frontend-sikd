<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { rupiah } from '@/utils/format'
import { getDaftarPlafon, type Plafon } from '../api'
import { toNumberOrNull, useAsync, useDebouncedWatch } from '../composables'

// PBI-FE-KD2-03 Daftar Plafon Pinjaman. ANGGOTA otomatis hanya melihat plafonnya
const route = useRoute()
const auth = useAuthStore()
const search = ref('')
const status = ref(typeof route.query.status === 'string' ? route.query.status : '')
const limitMin = ref<number | ''>('')
const limitMax = ref<number | ''>('')

const { data, loading, load } = useAsync<Plafon[]>(
  () => getDaftarPlafon({ search: search.value, status: status.value,
    limitMin: toNumberOrNull(limitMin.value), limitMax: toNumberOrNull(limitMax.value) }),
  [],
)
useDebouncedWatch([search, status, limitMin, limitMax], load)
onMounted(load)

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
  <PageHeader title="Daftar Plafon Pinjaman" subtitle="Batas maksimum pinjaman yang diberikan kepada anggota.">
    <template #actions>
      <RouterLink v-if="auth.hasRole(['ADMIN', 'PENGURUS'])" to="/plafon-pinjaman/create" class="ds-btn ds-btn--primary">Berikan Plafon</RouterLink>
    </template>
  </PageHeader>
  <div class="ds-card ds-card__body">
    <div class="kd2-filters">
      <label class="ds-field grow"><span class="ds-field__label">Cari</span>
        <input v-model="search" class="ds-input" placeholder="Nama, nomor anggota, atau ID plafon" /></label>
      <label class="ds-field"><span class="ds-field__label">Status</span>
        <select v-model="status" class="ds-select">
          <option value="">Semua Status</option>
          <option value="AKTIF">Aktif</option>
          <option value="DIBEKUKAN">Dibekukan</option>
          <option value="DITUTUP">Ditutup</option>
        </select></label>
      <label class="ds-field"><span class="ds-field__label">Limit Minimum</span>
        <input v-model="limitMin" type="number" min="0" class="ds-input" placeholder="Rp" /></label>
      <label class="ds-field"><span class="ds-field__label">Limit Maksimum</span>
        <input v-model="limitMax" type="number" min="0" class="ds-input" placeholder="Rp" /></label>
    </div>
    <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" empty-text="Tidak ada plafon yang sesuai.">
      <template #cell-no="{ row }">{{ data.indexOf(row) + 1 }}</template>
      <template #cell-anggota="{ row }">{{ row.anggota.nama ?? row.anggota.id }}<span class="kd2-sub">{{ row.anggota.nomorAnggota ?? row.anggota.id }}</span></template>
      <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
      <template #cell-aksi="{ row }"><RouterLink :to="`/plafon-pinjaman/${row.id}`" class="ds-btn ds-btn--secondary ds-btn--sm">Detail</RouterLink></template>
    </DataTable>
  </div>
</template>
