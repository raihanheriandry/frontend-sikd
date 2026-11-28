<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import ChipFilter from '../components/ChipFilter.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { useAccess } from '@/composables/useAccess'
import { rupiah } from '@/utils/format'
import { getDaftarSkema, nonaktifkanSkema, type SkemaJasa } from '../api'
import { berhasil, useAsync, useQueryRef } from '../composables'

// PBI-FE-KD2-14 Daftar Skema Jasa (template: halaman daftar). Jasa ditampilkan sebagai persen per bulan
const { canWrite } = useAccess()
const { data, loading, error, load } = useAsync<SkemaJasa[]>(() => getDaftarSkema(), [])
onMounted(load)

const status = useQueryRef('status')
const rows = computed(() => data.value.filter((s) =>
  status.value === '' || (status.value === 'AKTIF' ? s.aktif : !s.aktif)))
const statusOptions = computed(() => [
  { value: '', label: 'Semua', count: data.value.length },
  { value: 'AKTIF', label: 'Aktif', count: data.value.filter((s) => s.aktif).length },
  { value: 'NONAKTIF', label: 'Nonaktif', count: data.value.filter((s) => !s.aktif).length },
])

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
    berhasil('Skema dinonaktifkan', `${target.value.nama} (${target.value.rentangTenor}).`)
    bukaNonaktif.value = false
    await load()
  } catch {
    // pop-up error sudah tampil oleh services/http.ts
  } finally {
    memproses.value = false
  }
}

const columns = computed<Column[]>(() => [
  { key: 'nama', label: 'Skema' },
  { key: 'rentangTenor', label: 'Rentang Tenor' },
  { key: 'jasaPersen', label: 'Jasa per Bulan', align: 'right', format: (v) => `${v}%` },
  { key: 'dendaPerHari', label: 'Denda per Hari', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'aktif', label: 'Status' },
  ...(canWrite.value ? [{ key: 'aksi', label: 'Aksi' }] : []),
])
</script>

<template>
  <PageHeader title="Skema Jasa" subtitle="Tarif jasa pinjaman dan denda keterlambatan berdasarkan rentang tenor." icon="cash"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Skema Jasa' }]">
    <template v-if="canWrite" #actions>
      <RouterLink to="/skema-jasa/create" class="ds-btn ds-btn--primary"><AppIcon name="plus" :size="16" />Tambah Skema</RouterLink>
    </template>
  </PageHeader>

  <div class="ds-alert ds-alert--info" style="margin-bottom: var(--mb-space-4)">
    <AppIcon name="info" />
    <div>Rentang tenor antar skema aktif tidak boleh tumpang tindih. Perubahan skema hanya berlaku untuk pinjaman yang disetujui setelahnya.</div>
  </div>

  <DataTable :columns="columns" :rows="rows" row-key="id" :loading="loading" :error="error" item-label="skema" empty-icon="cash"
             :empty-title="status ? 'Tidak ada skema dengan status ini' : 'Belum ada skema jasa'"
             :empty-text="status ? 'Pilih status lain.' : 'Pengajuan pinjaman baru bisa disetujui setelah ada skema aktif untuk tenornya.'"
             @retry="load">
    <template #chips><ChipFilter v-model="status" :options="statusOptions" /></template>
    <template v-if="canWrite && !status" #empty-action>
      <RouterLink to="/skema-jasa/create" class="ds-btn ds-btn--primary ds-btn--sm">Tambah Skema</RouterLink>
    </template>

    <template #cell-nama="{ row }">
      <span class="ds-cell-main">{{ row.nama }}</span>
      <span class="ds-cell-sub ds-code">{{ row.id }}</span>
    </template>
    <template #cell-rentangTenor="{ row }">{{ row.tenorMin }}–{{ row.tenorMax }} bulan</template>
    <template #cell-aktif="{ row }"><StatusBadge :code="row.aktif ? 'AKTIF' : 'NONAKTIF'" /></template>
    <template #cell-aksi="{ row }">
      <RouterLink :to="`/skema-jasa/${row.id}/update`" class="ds-btn ds-btn--ghost ds-btn--sm"><AppIcon name="pencil-simple" :size="16" />Ubah</RouterLink>
      <button v-if="row.aktif" type="button" class="ds-btn ds-btn--ghost ds-btn--sm kd2-btn-danger-text" @click="konfirmasi(row)">Nonaktifkan</button>
    </template>
  </DataTable>

  <ConfirmDialog v-model:open="bukaNonaktif" title="Nonaktifkan skema jasa?" danger confirm-label="Nonaktifkan Skema"
                 :loading="memproses" @confirm="nonaktifkan"
                 :message="target ? `Skema ${target.nama} (${target.tenorMin}–${target.tenorMax} bulan) dinonaktifkan. Pengajuan dengan tenor ini tidak dapat disetujui sampai ada skema aktif lain.` : ''" />
</template>
