<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import { rupiah, tanggalWaktu } from '@/utils/format'
import { getDaftarPembayaran, type Pembayaran } from '../api'
import { METODE_PEMBAYARAN, useAsync, useDebouncedWatch, labelKode } from '../composables'

/** PBI-FE-KD2-11 Riwayat Pembayaran. */
const search = ref('')
const jenis = ref('')
const metode = ref('')
const tanggalDari = ref('')
const tanggalSampai = ref('')

const { data, loading, load } = useAsync<Pembayaran[]>(
  () => getDaftarPembayaran({ search: search.value, jenis: jenis.value, metode: metode.value,
    tanggalDari: tanggalDari.value, tanggalSampai: tanggalSampai.value }),
  [],
)
useDebouncedWatch([search, jenis, metode, tanggalDari, tanggalSampai], load)
onMounted(load)

const columns: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'tanggalPembayaran', label: 'Tanggal', format: (v) => tanggalWaktu(v as string) },
  { key: 'pinjamanId', label: 'Pinjaman' },
  { key: 'anggota', label: 'Anggota' },
  { key: 'jenis', label: 'Jenis', format: (v) => labelKode(v as string) },
  { key: 'nominal', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'metode', label: 'Metode' },
  { key: 'aksi', label: 'Aksi' },
]
</script>

<template>
  <PageHeader title="Riwayat Pembayaran" />
  <div class="ds-card ds-card__body">
    <div class="kd2-filters">
      <label class="ds-field grow"><span class="ds-field__label">Cari</span>
        <input v-model="search" class="ds-input" placeholder="Nama anggota, ID pembayaran, atau ID pinjaman" /></label>
      <label class="ds-field"><span class="ds-field__label">Jenis</span>
        <select v-model="jenis" class="ds-select">
          <option value="">Semua</option>
          <option value="ANGSURAN">Angsuran</option>
          <option value="PELUNASAN">Pelunasan</option>
        </select></label>
      <label class="ds-field"><span class="ds-field__label">Metode</span>
        <select v-model="metode" class="ds-select">
          <option value="">Semua</option>
          <option v-for="m in METODE_PEMBAYARAN" :key="m" :value="m">{{ m }}</option>
        </select></label>
      <label class="ds-field"><span class="ds-field__label">Dari Tanggal</span><input v-model="tanggalDari" type="date" class="ds-input" /></label>
      <label class="ds-field"><span class="ds-field__label">Sampai Tanggal</span><input v-model="tanggalSampai" type="date" class="ds-input" /></label>
    </div>
    <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" empty-text="Tidak ada pembayaran yang sesuai.">
      <template #cell-pinjamanId="{ row }"><RouterLink :to="`/pinjaman/${row.pinjamanId}`">{{ row.pinjamanId }}</RouterLink></template>
      <template #cell-anggota="{ row }">{{ row.anggota?.nama ?? row.anggota?.id ?? '-' }}</template>
      <template #cell-aksi="{ row }"><RouterLink :to="`/pembayaran/${row.id}`" class="ds-btn ds-btn--secondary ds-btn--sm">Detail</RouterLink></template>
    </DataTable>
  </div>
</template>
