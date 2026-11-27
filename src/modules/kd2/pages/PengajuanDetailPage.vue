<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { rupiah, tanggalWaktu } from '@/utils/format'
import NominalDialog from '../components/NominalDialog.vue'
import { batalkanPengajuan, getDetailPengajuan, setujuiPengajuan, tolakPengajuan, type PengajuanDetail } from '../api'
import { berhasil, useAsync } from '../composables'

// PBI-FE-KD2-06 Detail Pengajuan
const route = useRoute()
const id = String(route.params.id)
const { data, loading, load } = useAsync<PengajuanDetail | null>(() => getDetailPengajuan(id), null)
onMounted(load)

const bukaSetujui = ref(false)
const bukaTolak = ref(false)
const bukaBatal = ref(false)
const memproses = ref(false)

async function jalankan(aksi: () => Promise<unknown>, pesan: string): Promise<void> {
  memproses.value = true
  try {
    await aksi()
    berhasil(pesan)
    await load()
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  } finally {
    memproses.value = false
    bukaSetujui.value = false
    bukaTolak.value = false
    bukaBatal.value = false
  }
}
</script>

<template>
  <PageHeader title="Detail Pengajuan" :subtitle="id" back="/pengajuan">
    <template v-if="data" #actions>
      <button v-if="data.aksiTersedia.setujui" type="button" class="ds-btn ds-btn--primary" @click="bukaSetujui = true">Setujui</button>
      <button v-if="data.aksiTersedia.tolak" type="button" class="ds-btn ds-btn--danger" @click="bukaTolak = true">Tolak</button>
      <button v-if="data.aksiTersedia.batalkan" type="button" class="ds-btn ds-btn--secondary" @click="bukaBatal = true">Batalkan</button>
      <RouterLink v-if="data.aksiTersedia.lihatPinjaman" :to="`/pinjaman/${id}`" class="ds-btn ds-btn--secondary">Lihat Pinjaman</RouterLink>
    </template>
  </PageHeader>

  <p v-if="loading && !data">Memuat data...</p>
  <div v-if="data" class="kd2-grid">
    <div class="ds-card ds-card__body">
      <h2 class="kd2-card-title">Pengajuan</h2>
      <dl class="kd2-dl">
        <dt>Anggota</dt><dd>{{ data.pengajuan.anggota.nama ?? '-' }} ({{ data.pengajuan.anggota.nomorAnggota ?? data.pengajuan.anggota.id }})</dd>
        <dt>Tanggal Pengajuan</dt><dd>{{ tanggalWaktu(data.pengajuan.tanggalPengajuan) }}</dd>
        <dt>Nominal Diajukan</dt><dd>{{ rupiah(data.pengajuan.nominalDiajukan) }}</dd>
        <dt>Tenor</dt><dd>{{ data.pengajuan.tenorBulan }} bulan</dd>
        <dt>Tujuan</dt><dd>{{ data.pengajuan.tujuan }}</dd>
        <dt>Status</dt><dd><StatusBadge :code="data.pengajuan.status" /></dd>
        <template v-if="data.pengajuan.nominalDisetujui !== null"><dt>Nominal Disetujui</dt><dd>{{ rupiah(data.pengajuan.nominalDisetujui) }}</dd></template>
        <template v-if="data.pengajuan.tanggalPersetujuan"><dt>Tanggal Persetujuan</dt><dd>{{ tanggalWaktu(data.pengajuan.tanggalPersetujuan) }}</dd></template>
        <template v-if="data.pengajuan.diputuskanOleh"><dt>Diputuskan Oleh</dt><dd>{{ data.pengajuan.diputuskanOleh }}</dd></template>
        <template v-if="data.pengajuan.alasanPenolakan"><dt>Alasan Penolakan</dt><dd>{{ data.pengajuan.alasanPenolakan }}</dd></template>
        <template v-if="data.pengajuan.alasanPembatalan"><dt>Alasan Pembatalan</dt><dd>{{ data.pengajuan.alasanPembatalan }}</dd></template>
      </dl>
    </div>
    <div class="ds-card ds-card__body">
      <h2 class="kd2-card-title">Plafon Saat Ini</h2>
      <dl class="kd2-dl">
        <dt>ID Plafon</dt><dd><RouterLink :to="`/plafon-pinjaman/${data.pengajuan.plafon.id}`">{{ data.pengajuan.plafon.id }}</RouterLink></dd>
        <dt>Limit</dt><dd>{{ rupiah(data.pengajuan.plafon.limitPlafon) }}</dd>
        <dt>Terpakai</dt><dd>{{ rupiah(data.pengajuan.plafon.plafonTerpakai) }}</dd>
        <dt>Sisa Plafon</dt><dd><strong>{{ rupiah(data.pengajuan.plafon.sisaPlafon) }}</strong></dd>
        <dt>Status Plafon</dt><dd><StatusBadge :code="data.pengajuan.plafon.status" /></dd>
      </dl>
    </div>
  </div>

  <NominalDialog v-if="data" v-model:open="bukaSetujui" title="Setujui Pengajuan" label="Nominal Disetujui (Rp)"
                 :initial="data.pengajuan.nominalDiajukan" :max="data.pengajuan.nominalDiajukan" confirm-label="Setujui"
                 :loading="memproses" @confirm="(n) => jalankan(() => setujuiPengajuan(id, n), 'Pengajuan disetujui dan jadwal angsuran dibuat.')" />
  <ConfirmDialog v-model:open="bukaTolak" title="Tolak Pengajuan" require-reason reason-label="Alasan penolakan"
                 confirm-label="Tolak" danger :loading="memproses"
                 @confirm="(alasan) => jalankan(() => tolakPengajuan(id, alasan), 'Pengajuan ditolak.')" />
  <ConfirmDialog v-model:open="bukaBatal" title="Batalkan Pengajuan" require-reason reason-label="Alasan pembatalan"
                 confirm-label="Batalkan Pengajuan" danger :loading="memproses"
                 @confirm="(alasan) => jalankan(() => batalkanPengajuan(id, alasan), 'Pengajuan dibatalkan.')" />
</template>
