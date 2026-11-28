<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import DetailSkeleton from '../components/DetailSkeleton.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import NominalDialog from '../components/NominalDialog.vue'
import { rupiah, tanggalWaktu } from '@/utils/format'
import { batalkanPengajuan, getDetailPengajuan, setujuiPengajuan, tolakPengajuan, type PengajuanDetail } from '../api'
import { berhasil, useAsync } from '../composables'

// PBI-FE-KD2-06 Detail Pengajuan (template: halaman detail + modal alasan & konfirmasi)
const route = useRoute()
const id = String(route.params.id)
const { data, loading, error, load } = useAsync<PengajuanDetail | null>(() => getDetailPengajuan(id), null)
onMounted(load)

const p = computed(() => data.value?.pengajuan ?? null)
const namaAnggota = computed(() => p.value?.anggota.nama ?? p.value?.anggota.id ?? '')
const sisaSetelahDisetujui = computed(() => (p.value ? p.value.plafon.sisaPlafon - p.value.nominalDiajukan : 0))

const bukaSetujui = ref(false)
const bukaTolak = ref(false)
const bukaBatal = ref(false)
const memproses = ref(false)

async function jalankan(aksi: () => Promise<unknown>, pesan: string): Promise<void> {
  memproses.value = true
  try {
    await aksi()
    bukaSetujui.value = false
    bukaTolak.value = false
    bukaBatal.value = false
    berhasil(pesan)
    await load()
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts; dialog tetap terbuka supaya isian tidak hilang
  } finally {
    memproses.value = false
  }
}
</script>

<template>
  <PageHeader :title="id" back="/pengajuan"
              :subtitle="p ? `${namaAnggota} · ${rupiah(p.nominalDiajukan)} · ${p.tenorBulan} bulan` : undefined"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pengajuan', to: '/pengajuan' }, { label: id }]">
    <template v-if="p" #badge><StatusBadge :code="p.status" /></template>
    <template v-if="data" #actions>
      <button v-if="data.aksiTersedia.batalkan" type="button" class="ds-btn ds-btn--secondary" @click="bukaBatal = true">Batalkan</button>
      <button v-if="data.aksiTersedia.tolak" type="button" class="ds-btn ds-btn--secondary" @click="bukaTolak = true">Tolak</button>
      <button v-if="data.aksiTersedia.setujui" type="button" class="ds-btn ds-btn--primary" @click="bukaSetujui = true">Setujui</button>
      <RouterLink v-if="data.aksiTersedia.lihatPinjaman" :to="`/pinjaman/${id}`" class="ds-btn ds-btn--secondary">Lihat Pinjaman</RouterLink>
    </template>
  </PageHeader>

  <DetailSkeleton v-if="loading && !data" />
  <div v-else-if="error && !data" class="ds-card"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="load" /></div>

  <div v-else-if="p" class="kd2-g kd2-g-main">
    <div class="kd2-g">
      <div v-if="p.alasanPenolakan" class="ds-alert ds-alert--danger">
        <AppIcon name="warning" />
        <div><div class="ds-alert__title">Pengajuan ditolak</div>{{ p.alasanPenolakan }}</div>
      </div>
      <div v-if="p.alasanPembatalan" class="ds-alert ds-alert--warning">
        <AppIcon name="info" />
        <div><div class="ds-alert__title">Pengajuan dibatalkan</div>{{ p.alasanPembatalan }}</div>
      </div>
      <div class="ds-card">
        <div class="ds-card__head"><h3>Rincian pengajuan</h3></div>
        <div class="ds-card__body kd2-dl-body">
          <dl class="ds-dl">
            <div><dt>Anggota</dt><dd>{{ namaAnggota }}<small>{{ p.anggota.nomorAnggota ?? p.anggota.id }}</small></dd></div>
            <div><dt>Tanggal pengajuan</dt><dd>{{ tanggalWaktu(p.tanggalPengajuan) }}</dd></div>
            <div><dt>Nominal diajukan</dt><dd>{{ rupiah(p.nominalDiajukan) }}</dd></div>
            <div><dt>Tenor</dt><dd>{{ p.tenorBulan }} bulan</dd></div>
            <div><dt>Tujuan</dt><dd>{{ p.tujuan }}</dd></div>
            <div v-if="p.nominalDisetujui !== null"><dt>Nominal disetujui</dt><dd>{{ rupiah(p.nominalDisetujui) }}</dd></div>
            <div v-if="p.tanggalPersetujuan"><dt>Tanggal keputusan</dt><dd>{{ tanggalWaktu(p.tanggalPersetujuan) }}</dd></div>
            <div v-if="p.diputuskanOleh"><dt>Diputuskan oleh</dt><dd>{{ p.diputuskanOleh }}</dd></div>
          </dl>
        </div>
      </div>
    </div>

    <div class="ds-card">
      <div class="ds-card__head">
        <h3>Plafon saat ini</h3>
        <StatusBadge :code="p.plafon.status" />
      </div>
      <div class="ds-card__body kd2-dl-body">
        <dl class="ds-dl ds-dl--total">
          <div><dt>ID plafon</dt><dd><RouterLink :to="`/plafon-pinjaman/${p.plafon.id}`" class="ds-code">{{ p.plafon.id }}</RouterLink></dd></div>
          <div><dt>Limit</dt><dd>{{ rupiah(p.plafon.limitPlafon) }}</dd></div>
          <div><dt>Terpakai</dt><dd>{{ rupiah(p.plafon.plafonTerpakai) }}</dd></div>
          <div><dt>Sisa plafon</dt><dd>{{ rupiah(p.plafon.sisaPlafon) }}</dd></div>
        </dl>
        <div v-if="p.status === 'DIAJUKAN'" class="ds-rule" style="margin-bottom: 14px">
          <span>Sisa bila disetujui penuh</span><b>{{ rupiah(sisaSetelahDisetujui) }}</b>
        </div>
      </div>
    </div>
  </div>

  <NominalDialog v-if="p" v-model:open="bukaSetujui" title="Setujui pengajuan?" label="Nominal disetujui"
                 :message="`Pinjaman untuk ${namaAnggota} dibuat dengan tenor ${p.tenorBulan} bulan beserta jadwal angsurannya.`"
                 :initial="p.nominalDiajukan" :max="p.nominalDiajukan" confirm-label="Ya, setujui" :loading="memproses"
                 @confirm="(n) => jalankan(() => setujuiPengajuan(id, n), 'Pengajuan disetujui dan jadwal angsuran dibuat.')" />
  <ConfirmDialog v-model:open="bukaTolak" title="Tolak pengajuan" message="Alasan dikirim ke anggota dan tercatat di riwayat pengajuan."
                 require-reason reason-label="Alasan penolakan" confirm-label="Tolak" :loading="memproses"
                 @confirm="(alasan) => jalankan(() => tolakPengajuan(id, alasan), 'Pengajuan ditolak.')" />
  <ConfirmDialog v-model:open="bukaBatal" title="Batalkan pengajuan" message="Pengajuan yang dibatalkan tidak dapat diproses lagi."
                 require-reason reason-label="Alasan pembatalan" confirm-label="Batalkan Pengajuan" :loading="memproses"
                 @confirm="(alasan) => jalankan(() => batalkanPengajuan(id, alasan), 'Pengajuan dibatalkan.')" />
</template>
