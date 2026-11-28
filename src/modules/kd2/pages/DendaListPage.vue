<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import ChipFilter from '../components/ChipFilter.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { useAccess } from '@/composables/useAccess'
import { rupiah, tanggal } from '@/utils/format'
import { getDaftarDenda, hapusDenda, type Denda } from '../api'
import { berhasil, useAsync, useDebouncedWatch, useQueryRef } from '../composables'

/**
 * PBI-FE-KD2-15 Denda Angsuran (template: halaman daftar).
 * Hapus hanya untuk role berhak tulis, pada denda Berjalan yang belum dibayar, lewat dialog berisiko + alasan.
 */
const { canWrite } = useAccess()
const search = useQueryRef('q')
const status = useQueryRef('status')
const { data, loading, error, load } = useAsync<Denda[]>(() => getDaftarDenda({ search: search.value, status: status.value }), [])
useDebouncedWatch([search, status], load)
onMounted(load)

const adaFilter = computed(() => !!(search.value || status.value))
function reset(): void {
  search.value = ''
  status.value = ''
}

const target = ref<Denda | null>(null)
const bukaHapus = ref(false)
const memproses = ref(false)
const bisaDihapus = (d: Denda) => canWrite.value && d.status === 'BERJALAN' && d.terbayar === 0

function konfirmasi(d: Denda): void {
  target.value = d
  bukaHapus.value = true
}

async function hapus(alasan: string): Promise<void> {
  if (!target.value) return
  memproses.value = true
  try {
    await hapusDenda(target.value.id, alasan)
    berhasil('Denda dihapus', `${target.value.id} · alasan tercatat.`)
    bukaHapus.value = false
    await load()
  } catch {
    // pop-up error sudah tampil oleh services/http.ts; dialog tetap terbuka supaya alasan tidak hilang
  } finally {
    memproses.value = false
  }
}

const statusOptions = [
  { value: '', label: 'Semua' },
  { value: 'BERJALAN', label: 'Berjalan' },
  { value: 'LUNAS', label: 'Lunas' },
  { value: 'DIHAPUS', label: 'Dihapus' },
]
const columns = computed<Column[]>(() => [
  { key: 'id', label: 'ID Denda' },
  { key: 'anggota', label: 'Anggota' },
  { key: 'jadwal', label: 'Angsuran' },
  { key: 'hariTerlambat', label: 'Terlambat', align: 'right', format: (v) => `${v} hari` },
  { key: 'nominal', label: 'Denda', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'sisa', label: 'Sisa', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'status', label: 'Status' },
  ...(canWrite.value ? [{ key: 'aksi', label: 'Aksi' }] : []),
])
</script>

<template>
  <PageHeader title="Denda Angsuran" subtitle="Denda keterlambatan yang dihitung per jadwal angsuran." icon="clock"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Denda Angsuran' }]" />

  <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" :error="error" item-label="denda" empty-icon="clock"
             :empty-title="adaFilter ? 'Tidak ada denda yang sesuai' : 'Belum ada denda'"
             :empty-text="adaFilter ? 'Coba ubah kata kunci atau filter.' : 'Denda muncul otomatis saat angsuran lewat jatuh tempo dan belum lunas.'"
             @retry="load">
    <template #toolbar>
      <label class="ds-search ds-toolbar__search">
        <AppIcon name="magnifying-glass" :size="16" />
        <input v-model="search" class="ds-input" type="search" placeholder="Cari nama, nomor anggota, ID denda, atau ID pinjaman" aria-label="Cari denda" />
      </label>
      <div class="ds-toolbar__end"><button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="reset">Reset</button></div>
    </template>
    <template #chips><ChipFilter v-model="status" :options="statusOptions" /></template>

    <template #cell-id="{ row }"><span class="ds-code">{{ row.id }}</span></template>
    <template #cell-anggota="{ row }">
      <span class="ds-cell-main">{{ row.anggota.nama ?? row.anggota.id }}</span>
      <span class="ds-cell-sub">{{ row.anggota.nomorAnggota ?? row.anggota.id }}</span>
    </template>
    <template #cell-jadwal="{ row }">
      <RouterLink :to="`/jadwal/${row.jadwalAngsuranId}`">Ke-{{ row.nomorAngsuran }} · {{ row.pinjamanId }}</RouterLink>
      <span class="ds-cell-sub">jatuh tempo {{ tanggal(row.tanggalJatuhTempo) }}</span>
    </template>
    <template #cell-status="{ row }">
      <StatusBadge :code="row.status" />
      <span v-if="row.alasanPenghapusan" class="ds-cell-sub" :title="row.alasanPenghapusan"
            style="max-width: 220px; overflow: hidden; text-overflow: ellipsis">{{ row.alasanPenghapusan }}</span>
    </template>
    <template #cell-aksi="{ row }">
      <button v-if="bisaDihapus(row)" type="button" class="ds-icon-btn ds-icon-btn--plain kd2-btn-danger-text"
              :aria-label="`Hapus denda ${row.id}`" title="Hapus denda" @click="konfirmasi(row)"><AppIcon name="trash" /></button>
    </template>
  </DataTable>

  <ConfirmDialog v-model:open="bukaHapus" title="Hapus denda?" danger require-reason reason-label="Alasan penghapusan"
                 confirm-label="Hapus Denda" :loading="memproses" @confirm="hapus"
                 :message="target ? `Denda ${target.id} sebesar ${rupiah(target.nominal)} untuk ${target.anggota.nama ?? target.anggota.id} dihapus dan tidak bisa dikembalikan.` : ''" />
</template>
