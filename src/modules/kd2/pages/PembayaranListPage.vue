<script setup lang="ts">
import { computed, onMounted } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import ChipFilter from '../components/ChipFilter.vue'
import { rupiah, tanggalWaktu } from '@/utils/format'
import { getDaftarPembayaran, type Pembayaran } from '../api'
import { METODE_PEMBAYARAN, useAsync, useDebouncedWatch, useQueryRef, labelKode, labelMetode } from '../composables'

/** PBI-FE-KD2-11 Riwayat Pembayaran (template: halaman daftar). Filter tersimpan di URL query. */
const search = useQueryRef('q')
const jenis = useQueryRef('jenis')
const metode = useQueryRef('metode')
const tanggalDari = useQueryRef('dari')
const tanggalSampai = useQueryRef('sampai')

const { data, loading, error, load } = useAsync<Pembayaran[]>(
  () => getDaftarPembayaran({ search: search.value, jenis: jenis.value, metode: metode.value,
    tanggalDari: tanggalDari.value, tanggalSampai: tanggalSampai.value }),
  [],
)
useDebouncedWatch([search, jenis, metode, tanggalDari, tanggalSampai], load)
onMounted(load)

const adaFilter = computed(() => !!(search.value || jenis.value || metode.value || tanggalDari.value || tanggalSampai.value))
function reset(): void {
  search.value = ''
  jenis.value = ''
  metode.value = ''
  tanggalDari.value = ''
  tanggalSampai.value = ''
}

const jenisOptions = [
  { value: '', label: 'Semua' },
  { value: 'ANGSURAN', label: 'Angsuran' },
  { value: 'PELUNASAN', label: 'Pelunasan' },
]
const columns: Column[] = [
  { key: 'id', label: 'ID Pembayaran' },
  { key: 'tanggalPembayaran', label: 'Tanggal', format: (v) => tanggalWaktu(v as string) },
  { key: 'anggota', label: 'Anggota' },
  { key: 'pinjamanId', label: 'Pinjaman' },
  { key: 'jenis', label: 'Jenis' },
  { key: 'metode', label: 'Metode', format: (v) => labelMetode(v as string) },
  { key: 'nominal', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
]
</script>

<template>
  <PageHeader title="Riwayat Pembayaran" subtitle="Pembayaran angsuran dan pelunasan yang sudah tercatat." icon="cash"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pembayaran' }]" />

  <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" :error="error" item-label="pembayaran" empty-icon="cash"
             :empty-title="adaFilter ? 'Tidak ada pembayaran yang sesuai' : 'Belum ada pembayaran'"
             :empty-text="adaFilter ? 'Coba ubah kata kunci atau filter.' : 'Pembayaran dicatat dari halaman detail pinjaman.'"
             @retry="load">
    <template #toolbar>
      <label class="ds-search ds-toolbar__search">
        <AppIcon name="magnifying-glass" :size="16" />
        <input v-model="search" class="ds-input" type="search" placeholder="Cari nama, ID pembayaran, atau ID pinjaman" aria-label="Cari pembayaran" />
      </label>
      <div class="ds-toolbar__filters">
        <select v-model="metode" class="ds-select" aria-label="Metode pembayaran">
          <option value="">Semua metode</option>
          <option v-for="m in METODE_PEMBAYARAN" :key="m" :value="m">{{ m }}</option>
        </select>
        <input v-model="tanggalDari" class="ds-input" type="date" aria-label="Dari tanggal" :max="tanggalSampai || undefined" />
        <input v-model="tanggalSampai" class="ds-input" type="date" aria-label="Sampai tanggal" :min="tanggalDari || undefined" />
      </div>
      <div class="ds-toolbar__end"><button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="reset">Reset</button></div>
    </template>
    <template #chips><ChipFilter v-model="jenis" :options="jenisOptions" /></template>

    <template #cell-id="{ row }"><RouterLink :to="`/pembayaran/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
    <template #cell-anggota="{ row }">
      <span class="ds-cell-main">{{ row.anggota?.nama ?? row.anggota?.id ?? '-' }}</span>
      <span v-if="row.anggota" class="ds-cell-sub">{{ row.anggota.nomorAnggota ?? row.anggota.id }}</span>
    </template>
    <template #cell-pinjamanId="{ row }"><RouterLink :to="`/pinjaman/${row.pinjamanId}`" class="ds-code">{{ row.pinjamanId }}</RouterLink></template>
    <template #cell-jenis="{ row }">
      {{ labelKode(row.jenis) }}
      <span v-if="row.nomorAngsuran" class="ds-cell-sub">angsuran ke-{{ row.nomorAngsuran }}</span>
    </template>
  </DataTable>
</template>
