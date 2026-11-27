<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { rupiah, tanggal, tanggalWaktu } from '@/utils/format'
import { aktifkanPlafon, bekukanPlafon, getDetailPlafon, tutupPlafon, type PlafonDetail } from '../api'
import { berhasil, useAsync } from '../composables'

// PBI-FE-KD2-04 Detail Plafon. Tombol aksi mengikuti `aksiTersedia` dari back end
const route = useRoute()
const auth = useAuthStore()
const id = String(route.params.id)
const { data, loading, load } = useAsync<PlafonDetail | null>(() => getDetailPlafon(id), null)
onMounted(load)

const bukaBekukan = ref(false)
const bukaTutup = ref(false)
const bukaAktifkan = ref(false)
const memproses = ref(false)

function tutupSemuaModal(): void {
  bukaBekukan.value = false
  bukaTutup.value = false
  bukaAktifkan.value = false
}

async function jalankan(aksi: () => Promise<unknown>, pesan: string): Promise<void> {
  memproses.value = true
  try {
    await aksi()
    tutupSemuaModal()
    berhasil(pesan)
    await load()
  } catch {
    tutupSemuaModal()
  } finally {
    memproses.value = false
  }
}

const pengajuanCols: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'tanggalPengajuan', label: 'Tanggal', format: (v) => tanggal(v as string) },
  { key: 'nominalDiajukan', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor', align: 'center' },
]
const pinjamanCols: Column[] = [
  { key: 'id', label: 'ID' },
  { key: 'nominalDisetujui', label: 'Disetujui', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'sisaPokok', label: 'Sisa Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'tenorBulan', label: 'Tenor', align: 'center' },
]
</script>

<template>
  <PageHeader title="Detail Plafon Pinjaman" :subtitle="id" back="/plafon-pinjaman">
    <template v-if="data" #actions>
      <template v-if="auth.hasRole(['ADMIN', 'PENGURUS'])">
        <RouterLink v-if="data.aksiTersedia.ubah && data.plafon.status === 'AKTIF'" :to="`/plafon-pinjaman/${id}/update`" class="ds-btn ds-btn--secondary">Ubah</RouterLink>
        <button v-if="data.aksiTersedia.bekukan" type="button" class="ds-btn ds-btn--secondary" @click="bukaBekukan = true">Bekukan</button>
        <button v-if="data.aksiTersedia.aktifkan" type="button" class="ds-btn ds-btn--secondary" @click="bukaAktifkan = true">Aktifkan Kembali</button>
        <button v-if="data.plafon.status !== 'DITUTUP'" type="button" class="ds-btn ds-btn--danger" :disabled="!data.aksiTersedia.tutup"
                :title="data.aksiTersedia.alasanTidakDapatDitutup ?? ''" @click="bukaTutup = true">Tutup</button>
      </template>
      <RouterLink v-if="auth.hasRole('ANGGOTA') && data.plafon.status === 'AKTIF'" :to="`/pengajuan/create?plafonId=${id}`" class="ds-btn ds-btn--primary">Ajukan Pinjaman</RouterLink>
    </template>
  </PageHeader>

  <p v-if="loading && !data">Memuat data...</p>
  <template v-if="data">
    <div class="ds-card ds-card__body">
      <dl class="kd2-dl">
        <dt>Anggota</dt><dd>{{ data.plafon.anggota.nama ?? '-' }} ({{ data.plafon.anggota.nomorAnggota ?? data.plafon.anggota.id }})</dd>
        <dt>Limit Plafon</dt><dd>{{ rupiah(data.plafon.limitPlafon) }}</dd>
        <dt>Plafon Terpakai</dt><dd>{{ rupiah(data.plafon.plafonTerpakai) }}</dd>
        <dt>Sisa Plafon</dt><dd>{{ rupiah(data.plafon.sisaPlafon) }}</dd>
        <dt>Status</dt><dd><StatusBadge :code="data.plafon.status" /></dd>
        <template v-if="data.plafon.alasanPembekuan"><dt>Alasan Pembekuan</dt><dd>{{ data.plafon.alasanPembekuan }}</dd></template>
        <dt>Dibuat</dt><dd>{{ tanggalWaktu(data.plafon.createdAt) }}</dd>
      </dl>
      <p v-if="auth.hasRole(['ADMIN', 'PENGURUS']) && data.plafon.status !== 'DITUTUP' && !data.aksiTersedia.tutup" class="ds-field__hint">
        Tidak dapat ditutup: {{ data.aksiTersedia.alasanTidakDapatDitutup }}</p>
    </div>

    <h2 class="kd2-section-title">Pengajuan Menunggu Keputusan</h2>
    <DataTable :columns="pengajuanCols" :rows="data.pengajuanDiajukan" row-key="id" empty-text="Tidak ada pengajuan DIAJUKAN.">
      <template #cell-id="{ row }"><RouterLink :to="`/pengajuan/${row.id}`">{{ row.id }}</RouterLink></template>
    </DataTable>
    <h2 class="kd2-section-title">Pinjaman Berjalan</h2>
    <DataTable :columns="pinjamanCols" :rows="data.pinjamanBerjalan" row-key="id" empty-text="Tidak ada pinjaman BERJALAN.">
      <template #cell-id="{ row }"><RouterLink :to="`/pinjaman/${row.id}`">{{ row.id }}</RouterLink></template>
    </DataTable>
  </template>

  <ConfirmDialog v-model:open="bukaBekukan" title="Bekukan Plafon" message="Plafon yang dibekukan tidak dapat dipakai untuk pengajuan baru."
                 require-reason reason-label="Alasan pembekuan" confirm-label="Bekukan" danger :loading="memproses"
                 @confirm="(alasan) => jalankan(() => bekukanPlafon(id, alasan), 'Plafon berhasil dibekukan.')" />
  <ConfirmDialog v-model:open="bukaAktifkan" title="Aktifkan Kembali Plafon" message="Plafon akan aktif kembali bila anggota berstatus AKTIF di layanan Keanggotaan."
                 confirm-label="Aktifkan" :loading="memproses"
                 @confirm="jalankan(() => aktifkanPlafon(id), 'Plafon berhasil diaktifkan kembali.')" />
  <ConfirmDialog v-model:open="bukaTutup" title="Tutup Plafon" message="Plafon yang ditutup tidak dapat dipakai atau diubah lagi. Lanjutkan?"
                 confirm-label="Tutup Plafon" danger :loading="memproses"
                 @confirm="jalankan(() => tutupPlafon(id), 'Plafon berhasil ditutup.')" />
</template>
