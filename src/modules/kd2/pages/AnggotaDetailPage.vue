<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { rupiah, tanggal } from '@/utils/format'
import { getDetailAnggota, type AnggotaDetail } from '../api'
import { useAsync } from '../composables'

// PBI-FE-KD2-02 Detail Anggota: identitas, plafon, pengajuan, pinjaman
const route = useRoute()
const auth = useAuthStore()
const id = String(route.params.id)
const { data, loading, error, load } = useAsync<AnggotaDetail | null>(() => getDetailAnggota(id), null)
onMounted(load)

const plafonAktif = computed(() => data.value?.anggota.plafon ?? null)
const bolehBerikanPlafon = computed(() =>
  auth.hasRole(['ADMIN', 'PENGURUS']) && data.value?.anggota.statusKeanggotaan === 'AKTIF' && !plafonAktif.value)

const pengajuanCols: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'tanggalPengajuan', label: 'Tanggal', format: (v) => tanggal(v as string) },
  { key: 'nominalDiajukan', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor', align: 'center' },
  { key: 'status', label: 'Status' },
]
const pinjamanCols: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'nominalDisetujui', label: 'Disetujui', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'sisaPokok', label: 'Sisa Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'status', label: 'Status' },
]
</script>

<template>
  <PageHeader title="Detail Anggota" :subtitle="id" back="/simpan-pinjam/anggota">
    <template #actions>
      <RouterLink v-if="bolehBerikanPlafon" :to="`/plafon-pinjaman/create?anggotaId=${id}`" class="ds-btn ds-btn--primary">Berikan Plafon</RouterLink>
    </template>
  </PageHeader>

  <p v-if="error" class="ds-alert ds-alert--danger">{{ error }}</p>
  <p v-else-if="loading && !data">Memuat data...</p>

  <template v-if="data">
    <div class="kd2-grid">
      <div class="ds-card ds-card__body">
        <h2 class="kd2-card-title">Identitas</h2>
        <dl class="kd2-dl">
          <dt>Nomor Anggota</dt><dd>{{ data.anggota.nomorAnggota ?? '-' }}</dd>
          <dt>Nama</dt><dd>{{ data.anggota.nama ?? '-' }}</dd>
          <dt>Email</dt><dd>{{ data.anggota.email ?? '-' }}</dd>
          <dt>Telepon</dt><dd>{{ data.anggota.telepon ?? '-' }}</dd>
          <dt>Status</dt><dd><StatusBadge :code="data.anggota.statusKeanggotaan" /></dd>
        </dl>
      </div>
      <div class="ds-card ds-card__body">
        <h2 class="kd2-card-title">Plafon Pinjaman</h2>
        <dl v-if="plafonAktif" class="kd2-dl">
          <dt>ID</dt><dd><RouterLink :to="`/plafon-pinjaman/${plafonAktif.id}`">{{ plafonAktif.id }}</RouterLink></dd>
          <dt>Limit</dt><dd>{{ rupiah(plafonAktif.limitPlafon) }}</dd>
          <dt>Terpakai</dt><dd>{{ rupiah(plafonAktif.plafonTerpakai) }}</dd>
          <dt>Sisa</dt><dd>{{ rupiah(plafonAktif.sisaPlafon) }}</dd>
          <dt>Status</dt><dd><StatusBadge :code="plafonAktif.status" /></dd>
        </dl>
        <p v-else class="kd2-muted">Anggota belum memiliki plafon aktif.</p>
      </div>
    </div>

    <h2 class="kd2-section-title">Pengajuan</h2>
    <DataTable :columns="pengajuanCols" :rows="data.pengajuan" row-key="id" empty-text="Belum ada pengajuan.">
      <template #cell-id="{ row }"><RouterLink :to="`/pengajuan/${row.id}`">{{ row.id }}</RouterLink></template>
      <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
    </DataTable>

    <h2 class="kd2-section-title">Pinjaman</h2>
    <DataTable :columns="pinjamanCols" :rows="data.pinjaman" row-key="id" empty-text="Belum ada pinjaman.">
      <template #cell-id="{ row }"><RouterLink :to="`/pinjaman/${row.id}`">{{ row.id }}</RouterLink></template>
      <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
    </DataTable>
  </template>
</template>
