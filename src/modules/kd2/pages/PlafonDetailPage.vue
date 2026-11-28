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
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { rupiah, tanggal, tanggalWaktu } from '@/utils/format'
import { aktifkanPlafon, bekukanPlafon, getDetailPlafon, tutupPlafon, type PlafonDetail } from '../api'
import { berhasil, useAsync } from '../composables'

// PBI-FE-KD2-04 Detail Plafon (template: halaman detail). Tombol aksi mengikuti `aksiTersedia` dari back end
const route = useRoute()
const auth = useAuthStore()
const pengelola = auth.hasRole(['ADMIN', 'PENGURUS'])
const id = String(route.params.id)
const { data, loading, error, load } = useAsync<PlafonDetail | null>(() => getDetailPlafon(id), null)
onMounted(load)

const tab = ref('pengajuan')
const tabs = computed(() => [
  { key: 'pengajuan', label: 'Pengajuan Menunggu', count: data.value?.pengajuanDiajukan.length ?? 0 },
  { key: 'pinjaman', label: 'Pinjaman Berjalan', count: data.value?.pinjamanBerjalan.length ?? 0 },
])
const namaAnggota = computed(() => data.value?.plafon.anggota.nama ?? data.value?.plafon.anggota.id ?? '')
const persenTerpakai = computed(() => {
  const p = data.value?.plafon
  return p && p.limitPlafon > 0 ? Math.min(100, Math.round((p.plafonTerpakai * 100) / p.limitPlafon)) : 0
})

const bukaBekukan = ref(false)
const bukaTutup = ref(false)
const bukaAktifkan = ref(false)
const memproses = ref(false)

async function jalankan(aksi: () => Promise<unknown>, pesan: string): Promise<void> {
  memproses.value = true
  try {
    await aksi()
    bukaBekukan.value = false
    bukaTutup.value = false
    bukaAktifkan.value = false
    berhasil(pesan)
    await load()
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts; dialog tetap terbuka supaya alasan tidak hilang
  } finally {
    memproses.value = false
  }
}

const pengajuanCols: Column[] = [
  { key: 'id', label: 'ID Pengajuan' },
  { key: 'tanggalPengajuan', label: 'Tanggal', format: (v) => tanggal(v as string) },
  { key: 'nominalDiajukan', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor', align: 'center', format: (v) => `${v} bln` },
]
const pinjamanCols: Column[] = [
  { key: 'id', label: 'ID Pinjaman' },
  { key: 'nominalDisetujui', label: 'Disetujui', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'sisaPokok', label: 'Sisa Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor', align: 'center', format: (v) => `${v} bln` },
]
</script>

<template>
  <PageHeader :title="data ? namaAnggota : 'Detail Plafon'" back="/plafon-pinjaman"
              :subtitle="data ? `${id} · ${data.plafon.anggota.nomorAnggota ?? data.plafon.anggota.id} · dibuat ${tanggal(data.plafon.createdAt)}` : id"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Plafon Pinjaman', to: '/plafon-pinjaman' }, { label: id }]">
    <template v-if="data" #badge><StatusBadge :code="data.plafon.status" /></template>
    <template v-if="data" #actions>
      <template v-if="pengelola">
        <RouterLink v-if="data.aksiTersedia.ubah && data.plafon.status === 'AKTIF'" :to="`/plafon-pinjaman/${id}/update`" class="ds-btn ds-btn--secondary">
          <AppIcon name="pencil-simple" :size="16" />Ubah Limit
        </RouterLink>
        <button v-if="data.aksiTersedia.bekukan" type="button" class="ds-btn ds-btn--secondary" @click="bukaBekukan = true">Bekukan</button>
        <button v-if="data.plafon.status !== 'DITUTUP'" type="button" class="ds-btn ds-btn--danger" :disabled="!data.aksiTersedia.tutup"
                :title="data.aksiTersedia.alasanTidakDapatDitutup ?? ''" @click="bukaTutup = true">Tutup Plafon</button>
        <button v-if="data.aksiTersedia.aktifkan" type="button" class="ds-btn ds-btn--primary" @click="bukaAktifkan = true">Aktifkan Kembali</button>
      </template>
      <RouterLink v-if="data.plafon.status === 'AKTIF'" :to="`/pengajuan/create?plafonId=${id}`" class="ds-btn ds-btn--primary">
        Ajukan Pinjaman
      </RouterLink>
    </template>
    <template v-if="data" #tabs><TabBar v-model="tab" :tabs="tabs" label="Data terkait plafon" /></template>
  </PageHeader>

  <DetailSkeleton v-if="loading && !data" />
  <div v-else-if="error && !data" class="ds-card"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="load" /></div>

  <div v-else-if="data" class="kd2-g kd2-g-main">
    <div class="ds-card">
      <div class="ds-card__head"><h3>{{ tab === 'pengajuan' ? 'Pengajuan menunggu keputusan' : 'Pinjaman berjalan' }}</h3></div>
      <DataTable v-if="tab === 'pengajuan'" bare :per-page="0" :columns="pengajuanCols" :rows="data.pengajuanDiajukan" row-key="id"
                 empty-title="Tidak ada pengajuan menunggu" empty-text="Pengajuan berstatus Diajukan yang memakai plafon ini akan muncul di sini.">
        <template #cell-id="{ row }"><RouterLink :to="`/pengajuan/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
      </DataTable>
      <DataTable v-else bare :per-page="0" :columns="pinjamanCols" :rows="data.pinjamanBerjalan" row-key="id"
                 empty-title="Tidak ada pinjaman berjalan" empty-text="Pinjaman yang sedang diangsur dari plafon ini akan muncul di sini.">
        <template #cell-id="{ row }"><RouterLink :to="`/pinjaman/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
      </DataTable>
    </div>

    <div class="kd2-g">
      <div class="ds-card">
        <div class="ds-card__head"><h3>Ringkasan plafon</h3></div>
        <div class="ds-card__body kd2-dl-body">
          <dl class="ds-dl ds-dl--total">
            <div><dt>Limit</dt><dd>{{ rupiah(data.plafon.limitPlafon) }}</dd></div>
            <div><dt>Terpakai</dt><dd>{{ rupiah(data.plafon.plafonTerpakai) }}</dd></div>
            <div><dt>Sisa plafon</dt><dd>{{ rupiah(data.plafon.sisaPlafon) }}</dd></div>
          </dl>
          <div class="ds-progress-row" style="padding: 4px 0 14px">
            <div class="ds-progress" role="progressbar" :aria-valuenow="persenTerpakai" aria-valuemin="0" aria-valuemax="100"
                 :aria-label="`Terpakai ${persenTerpakai}%`"><span :style="{ width: `${persenTerpakai}%` }" /></div>
            <span class="ds-progress-row__val">{{ persenTerpakai }}%</span>
          </div>
        </div>
      </div>

      <div class="ds-card">
        <div class="ds-card__head"><h3>Informasi</h3></div>
        <div class="ds-card__body kd2-dl-body">
          <dl class="ds-dl">
            <div><dt>Anggota</dt><dd>{{ namaAnggota }}</dd></div>
            <div><dt>Nomor anggota</dt><dd class="ds-code">{{ data.plafon.anggota.nomorAnggota ?? data.plafon.anggota.id }}</dd></div>
            <div v-if="data.plafon.alasanPembekuan"><dt>Alasan pembekuan</dt><dd>{{ data.plafon.alasanPembekuan }}</dd></div>
            <div><dt>Dibuat</dt><dd>{{ tanggalWaktu(data.plafon.createdAt) }}</dd></div>
            <div><dt>Diperbarui</dt><dd>{{ tanggalWaktu(data.plafon.updatedAt) }}</dd></div>
          </dl>
        </div>
      </div>

      <div v-if="pengelola && data.plafon.status !== 'DITUTUP' && !data.aksiTersedia.tutup" class="ds-alert ds-alert--info">
        <AppIcon name="info" />
        <div><div class="ds-alert__title">Plafon belum bisa ditutup</div>{{ data.aksiTersedia.alasanTidakDapatDitutup }}</div>
      </div>
    </div>
  </div>

  <ConfirmDialog v-model:open="bukaBekukan" title="Bekukan plafon"
                 :message="`Plafon ${id} milik ${namaAnggota} tidak dapat dipakai untuk pengajuan baru selama dibekukan.`"
                 require-reason reason-label="Alasan pembekuan" confirm-label="Bekukan" :loading="memproses"
                 @confirm="(alasan) => jalankan(() => bekukanPlafon(id, alasan), 'Plafon berhasil dibekukan.')" />
  <ConfirmDialog v-model:open="bukaAktifkan" title="Aktifkan kembali plafon?"
                 :message="`Plafon ${id} milik ${namaAnggota} aktif kembali bila anggota berstatus Aktif di layanan Keanggotaan.`"
                 confirm-label="Aktifkan" :loading="memproses"
                 @confirm="jalankan(() => aktifkanPlafon(id), 'Plafon berhasil diaktifkan kembali.')" />
  <ConfirmDialog v-model:open="bukaTutup" title="Tutup plafon ini?" danger
                 :message="`Plafon ${id} milik ${namaAnggota} tidak dapat dipakai atau diubah lagi. Tindakan ini tidak bisa dibatalkan.`"
                 confirm-label="Ya, tutup plafon" :loading="memproses"
                 @confirm="jalankan(() => tutupPlafon(id), 'Plafon berhasil ditutup.')" />
</template>
