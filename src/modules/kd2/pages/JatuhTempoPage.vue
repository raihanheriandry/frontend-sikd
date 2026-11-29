<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import { rupiah, tanggal } from '@/utils/format'
import { getJatuhTempo, type AngsuranJatuhTempo } from '../api'
import { useAsync } from '../composables'

// PBI-FE-KD2-09 Angsuran Jatuh Tempo (Admin/Pengurus) (template: halaman daftar + ringkasan umur tunggakan)
const { data, loading, error, load } = useAsync<AngsuranJatuhTempo[]>(getJatuhTempo, [])
onMounted(load)

const search = ref('')
// Paling lama terlambat di atas; pencarian dilakukan di browser karena API tidak menyediakan filter
const tersaring = computed(() => {
  const q = search.value.trim().toLowerCase()
  return [...data.value]
    .filter((r) => !q || [r.namaAnggota, r.nomorAnggota, r.pinjamanId].some((v) => v?.toLowerCase().includes(q)))
    .sort((a, b) => (b.hariKeterlambatan ?? 0) - (a.hariKeterlambatan ?? 0))
})

const columns: Column[] = [
  { key: 'pinjamanId', label: 'Pinjaman' },
  { key: 'anggota', label: 'Anggota' },
  { key: 'nomorAngsuran', label: 'Angsuran Ke', align: 'center' },
  { key: 'tanggalJatuhTempo', label: 'Jatuh Tempo', format: (v) => tanggal(v as string) },
  { key: 'hariKeterlambatan', label: 'Terlambat', align: 'right' },
  { key: 'sisaPokok', label: 'Sisa Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'status', label: 'Status' },
  { key: 'aksi', label: 'Aksi' },
]

// Rentang umur tunggakan, gaya laporan aging piutang
const buckets = [
  { cls: 'kd2-b1', label: '1–30 hari', max: 30 },
  { cls: 'kd2-b2', label: '31–60 hari', max: 60 },
  { cls: 'kd2-b3', label: '61–90 hari', max: 90 },
  { cls: 'kd2-b4', label: '> 90 hari', max: Infinity },
]
const bucketOf = (hari: number) => buckets.findIndex((b) => hari <= b.max)
const bucketCls = (hari: number) => buckets[bucketOf(hari)]?.cls ?? 'kd2-b4'

const aging = computed(() => {
  const counts = buckets.map(() => 0)
  for (const r of data.value) {
    const i = bucketOf(r.hariKeterlambatan ?? 0)
    counts[i] = (counts[i] ?? 0) + 1
  }
  return buckets.map((b, i) => ({ ...b, count: counts[i] }))
})
const totalSisa = computed(() => data.value.reduce((s, r) => s + (r.sisaPokok ?? 0), 0))
</script>

<template>
  <PageHeader title="Angsuran Jatuh Tempo" subtitle="Jadwal yang sudah lewat tanggal jatuh tempo dan belum lunas." icon="clock"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Angsuran Jatuh Tempo' }]" />

  <div class="ds-table-card">
    <section v-if="!loading && !error" class="kd2-aging" :class="{ 'kd2-aging--clear': data.length === 0 }">
      <div>
        <p class="kd2-aging__eyebrow">Lewat jatuh tempo</p>
        <p class="kd2-aging__count"><strong>{{ data.length }}</strong><span>angsuran</span></p>
        <p v-if="data.length" class="kd2-aging__total">Sisa pokok tertahan <b>{{ rupiah(totalSisa) }}</b></p>
      </div>
      <div v-if="data.length">
        <div class="kd2-aging__bar" role="img" :aria-label="aging.map((b) => `${b.label}: ${b.count}`).join(', ')">
          <template v-for="b in aging" :key="b.cls">
            <span v-if="b.count" :class="b.cls" :style="{ flexGrow: b.count }" />
          </template>
        </div>
        <ul class="kd2-aging__legend">
          <li v-for="b in aging" :key="b.cls" :class="[b.cls, { 'is-empty': !b.count }]">
            <span><i />{{ b.label }}</span><b>{{ b.count }}</b>
          </li>
        </ul>
      </div>
    </section>

    <DataTable bare :columns="columns" :rows="tersaring" row-key="jadwalId" :loading="loading" :error="error" item-label="angsuran"
               empty-icon="clock"
               :empty-title="data.length === 0 ? 'Tidak ada tunggakan' : 'Tidak ada yang cocok'"
               :empty-text="data.length === 0 ? 'Semua anggota membayar tepat waktu.' : 'Coba kata kunci lain.'"
               @retry="load">
      <template v-if="data.length" #toolbar>
        <label class="ds-search ds-toolbar__search">
          <AppIcon name="magnifying-glass" :size="16" />
          <input v-model="search" class="ds-input" type="search" placeholder="Cari nama, nomor anggota, atau ID pinjaman" aria-label="Cari angsuran" />
        </label>
        <span class="ds-caption ds-toolbar__end">Diurutkan dari yang paling lama terlambat</span>
      </template>

      <template #cell-pinjamanId="{ row }"><RouterLink :to="`/pinjaman/${row.pinjamanId}`" class="ds-code">{{ row.pinjamanId }}</RouterLink></template>
      <template #cell-anggota="{ row }">
        <span class="ds-cell-main">{{ row.namaAnggota ?? '-' }}</span>
        <span class="ds-cell-sub">{{ row.nomorAnggota ?? '' }}</span>
      </template>
      <template #cell-hariKeterlambatan="{ row }">
        <span class="kd2-late" :class="bucketCls(row.hariKeterlambatan ?? 0)">{{ row.hariKeterlambatan }}<small>hari</small></span>
      </template>
      <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
      <template #cell-aksi="{ row }">
        <RouterLink :to="`/pembayaran/angsuran/create?pinjamanId=${row.pinjamanId}&jadwalId=${row.jadwalId}`" class="ds-btn ds-btn--ghost ds-btn--sm">Bayar</RouterLink>
      </template>
    </DataTable>
  </div>
</template>
