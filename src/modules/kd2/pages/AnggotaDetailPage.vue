<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import TabBar from '../components/TabBar.vue'
import EmptyState from '../components/EmptyState.vue'
import DetailSkeleton from '../components/DetailSkeleton.vue'
import { useAuthStore } from '@/stores/auth'
import { rupiah, tanggal } from '@/utils/format'
import { getDetailAnggota, type AnggotaDetail } from '../api'
import { useAsync } from '../composables'

// PBI-FE-KD2-02 Detail Anggota (template: halaman detail): identitas, plafon, pengajuan, pinjaman.
// ANGGOTA membuka halaman ini sebagai "Ringkasan Pinjaman Saya", jadi tanpa tombol kembali ke daftar.
const route = useRoute()
const auth = useAuthStore()
const pengelola = auth.hasRole(['ADMIN', 'PENGURUS'])
const id = String(route.params.id)
const { data, loading, error, load } = useAsync<AnggotaDetail | null>(() => getDetailAnggota(id), null)
onMounted(load)

const anggota = computed(() => data.value?.anggota ?? null)
const plafonAktif = computed(() => anggota.value?.plafon ?? null)
const bolehBerikanPlafon = computed(() => pengelola && anggota.value?.statusKeanggotaan === 'AKTIF' && !plafonAktif.value)
const persenTerpakai = computed(() => {
  const p = plafonAktif.value
  return p && p.limitPlafon > 0 ? Math.min(100, Math.round((p.plafonTerpakai * 100) / p.limitPlafon)) : 0
})

const tab = ref('pinjaman')
const tabs = computed(() => [
  { key: 'pinjaman', label: 'Pinjaman', count: data.value?.pinjaman.length ?? 0 },
  { key: 'pengajuan', label: 'Pengajuan', count: data.value?.pengajuan.length ?? 0 },
])

const pengajuanCols: Column[] = [
  { key: 'id', label: 'ID Pengajuan' },
  { key: 'tanggalPengajuan', label: 'Tanggal', format: (v) => tanggal(v as string) },
  { key: 'nominalDiajukan', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor', align: 'center', format: (v) => `${v} bln` },
  { key: 'status', label: 'Status' },
]
const pinjamanCols: Column[] = [
  { key: 'id', label: 'ID Pinjaman' },
  { key: 'nominalDisetujui', label: 'Disetujui', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'sisaPokok', label: 'Sisa Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'status', label: 'Status' },
]
</script>

<template>
  <PageHeader :title="anggota?.nama ?? (pengelola ? 'Detail Anggota' : 'Ringkasan Pinjaman Saya')"
              :back="pengelola ? '/simpan-pinjam/anggota' : undefined"
              :subtitle="anggota ? [anggota.nomorAnggota ?? anggota.id, anggota.email].filter(Boolean).join(' · ') : undefined"
              :crumbs="pengelola
                ? [{ label: 'Simpan Pinjam' }, { label: 'Anggota & Plafon', to: '/simpan-pinjam/anggota' }, { label: anggota?.nomorAnggota ?? id }]
                : [{ label: 'Simpan Pinjam' }, { label: 'Ringkasan Pinjaman Saya' }]">
    <template v-if="anggota" #badge><StatusBadge :code="anggota.statusKeanggotaan" /></template>
    <template v-if="bolehBerikanPlafon || (!pengelola && plafonAktif?.status === 'AKTIF')" #actions>
      <RouterLink v-if="bolehBerikanPlafon" :to="`/plafon-pinjaman/create?anggotaId=${id}`" class="ds-btn ds-btn--primary">
        <AppIcon name="plus" :size="16" />Berikan Plafon
      </RouterLink>
      <RouterLink v-else-if="plafonAktif" :to="`/pengajuan/create?plafonId=${plafonAktif.id}`" class="ds-btn ds-btn--primary">
        <AppIcon name="plus" :size="16" />Ajukan Pinjaman
      </RouterLink>
    </template>
    <template v-if="data" #tabs><TabBar v-model="tab" :tabs="tabs" label="Data terkait anggota" /></template>
  </PageHeader>

  <DetailSkeleton v-if="loading && !data" />
  <div v-else-if="error && !data" class="ds-card"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="load" /></div>

  <div v-else-if="data && anggota" class="kd2-g kd2-g-main">
    <div class="ds-card">
      <div class="ds-card__head"><h3>{{ tab === 'pinjaman' ? 'Pinjaman' : 'Pengajuan' }}</h3></div>
      <DataTable v-if="tab === 'pinjaman'" bare :per-page="0" :columns="pinjamanCols" :rows="data.pinjaman" row-key="id"
                 empty-title="Belum ada pinjaman" empty-text="Pinjaman dibuat saat pengajuan disetujui pengurus.">
        <template #cell-id="{ row }"><RouterLink :to="`/pinjaman/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
        <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
      </DataTable>
      <DataTable v-else bare :per-page="0" :columns="pengajuanCols" :rows="data.pengajuan" row-key="id"
                 empty-title="Belum ada pengajuan" empty-text="Pengajuan pinjaman memakai plafon aktif anggota.">
        <template #cell-id="{ row }"><RouterLink :to="`/pengajuan/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
        <template #cell-status="{ row }"><StatusBadge :code="row.status" /></template>
      </DataTable>
    </div>

    <div class="kd2-g">
      <div class="ds-card">
        <div class="ds-card__head">
          <h3>Plafon pinjaman</h3>
          <StatusBadge v-if="plafonAktif" :code="plafonAktif.status" />
        </div>
        <div v-if="plafonAktif" class="ds-card__body kd2-dl-body">
          <dl class="ds-dl ds-dl--total">
            <div><dt>ID plafon</dt><dd><RouterLink :to="`/plafon-pinjaman/${plafonAktif.id}`" class="ds-code">{{ plafonAktif.id }}</RouterLink></dd></div>
            <div><dt>Limit</dt><dd>{{ rupiah(plafonAktif.limitPlafon) }}</dd></div>
            <div><dt>Terpakai</dt><dd>{{ rupiah(plafonAktif.plafonTerpakai) }}</dd></div>
            <div><dt>Sisa plafon</dt><dd>{{ rupiah(plafonAktif.sisaPlafon) }}</dd></div>
          </dl>
          <div class="ds-progress-row" style="padding: 4px 0 14px">
            <div class="ds-progress" role="progressbar" :aria-valuenow="persenTerpakai" aria-valuemin="0" aria-valuemax="100"
                 :aria-label="`Terpakai ${persenTerpakai}%`"><span :style="{ width: `${persenTerpakai}%` }" /></div>
            <span class="ds-progress-row__val">{{ persenTerpakai }}%</span>
          </div>
        </div>
        <EmptyState v-else icon="wallet" title="Belum punya plafon"
                    :desc="anggota.statusKeanggotaan === 'AKTIF' ? 'Plafon diberikan oleh pengurus sebelum anggota bisa mengajukan pinjaman.' : 'Plafon hanya bisa diberikan kepada anggota berstatus Aktif.'">
          <RouterLink v-if="bolehBerikanPlafon" :to="`/plafon-pinjaman/create?anggotaId=${id}`" class="ds-btn ds-btn--primary ds-btn--sm">Berikan Plafon</RouterLink>
        </EmptyState>
      </div>

      <div class="ds-card">
        <div class="ds-card__head"><h3>Informasi anggota</h3></div>
        <div class="ds-card__body kd2-dl-body">
          <dl class="ds-dl">
            <div><dt>Nomor anggota</dt><dd class="ds-code">{{ anggota.nomorAnggota ?? '-' }}</dd></div>
            <div><dt>Nama</dt><dd>{{ anggota.nama ?? '-' }}</dd></div>
            <div><dt>Email</dt><dd>{{ anggota.email ?? '-' }}</dd></div>
            <div><dt>Telepon</dt><dd>{{ anggota.telepon ?? '-' }}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  </div>
</template>
