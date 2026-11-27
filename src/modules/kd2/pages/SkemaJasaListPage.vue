<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { rupiah } from '@/utils/format'
import { getDaftarSkema, nonaktifkanSkema, type SkemaJasa } from '../api'
import { berhasil, useAsync } from '../composables'

// PBI-FE-KD2-14 Daftar Skema Jasa. Jasa ditampilkan sebagai persen per bulan
const { data, loading, load } = useAsync<SkemaJasa[]>(() => getDaftarSkema(), [])
onMounted(load)

const target = ref<SkemaJasa | null>(null)
const bukaNonaktif = ref(false)
const memproses = ref(false)

function konfirmasi(s: SkemaJasa): void {
  target.value = s
  bukaNonaktif.value = true
}

async function nonaktifkan(): Promise<void> {
  if (!target.value) return
  memproses.value = true
  try {
    await nonaktifkanSkema(target.value.id)
    berhasil(`Skema ${target.value.nama} dinonaktifkan.`)
    await load()
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  } finally {
    memproses.value = false
    bukaNonaktif.value = false
  }
}

const columns: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'nama', label: 'Nama' },
  { key: 'rentangTenor', label: 'Rentang Tenor' },
  { key: 'jasaPersen', label: 'Jasa per Bulan', align: 'right', format: (v) => `${v}%` },
  { key: 'dendaPerHari', label: 'Denda per Hari', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'aktif', label: 'Status' },
  { key: 'aksi', label: 'Aksi' },
]
</script>

<template>
  <PageHeader title="Skema Jasa" subtitle="Tarif jasa pinjaman dan denda keterlambatan berdasarkan rentang tenor.">
    <template #actions><RouterLink to="/skema-jasa/create" class="ds-btn ds-btn--primary">Tambah Skema</RouterLink></template>
  </PageHeader>
  <div class="ds-card ds-card__body">
    <p class="kd2-info">Rentang tenor antar skema aktif tidak boleh tumpang tindih. Perubahan skema hanya berlaku untuk pinjaman yang disetujui setelahnya.</p>
    <DataTable :columns="columns" :rows="data" row-key="id" :loading="loading" empty-text="Belum ada skema jasa.">
      <template #cell-aktif="{ row }"><StatusBadge :code="row.aktif ? 'AKTIF' : 'NONAKTIF'" /></template>
      <template #cell-aksi="{ row }">
        <div class="kd2-row-actions">
          <RouterLink :to="`/skema-jasa/${row.id}/update`" class="ds-btn ds-btn--secondary ds-btn--sm">Ubah</RouterLink>
          <button v-if="row.aktif" type="button" class="ds-btn ds-btn--sm ds-btn--danger" @click="konfirmasi(row)">Nonaktifkan</button>
        </div>
      </template>
    </DataTable>
  </div>
  <ConfirmDialog v-model:open="bukaNonaktif" title="Nonaktifkan Skema Jasa"
                 :message="target ? `Nonaktifkan skema ${target.nama} (${target.rentangTenor})? Pengajuan dengan tenor ini tidak dapat disetujui sampai ada skema aktif lain.` : ''"
                 confirm-label="Nonaktifkan" danger :loading="memproses" @confirm="nonaktifkan" />
</template>
