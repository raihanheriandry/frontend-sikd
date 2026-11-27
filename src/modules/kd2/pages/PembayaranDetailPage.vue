<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { rupiah, tanggal, tanggalWaktu } from '@/utils/format'
import { getDetailPembayaran, type PembayaranDetail } from '../api'
import { useAsync, labelKode } from '../composables'
import { unduhBuktiPembayaran } from '../bukti-pdf'

/** PBI-FE-KD2-11 Detail Pembayaran dan PBI-FE-KD2-12 Unduh Bukti (PDF). */
const route = useRoute()
const id = String(route.params.id)
const { data, loading, load } = useAsync<PembayaranDetail | null>(() => getDetailPembayaran(id), null)
onMounted(load)
</script>

<template>
  <PageHeader title="Detail Pembayaran" :subtitle="id" back="/pembayaran">
    <template v-if="data" #actions>
      <button type="button" class="ds-btn ds-btn--primary" @click="unduhBuktiPembayaran(data)">Unduh Bukti</button>
    </template>
  </PageHeader>
  <p v-if="loading && !data">Memuat data...</p>
  <div v-if="data" class="kd2-grid">
    <div class="ds-card ds-card__body">
      <h2 class="kd2-card-title">Pembayaran</h2>
      <dl class="kd2-dl">
        <dt>Tanggal</dt><dd>{{ tanggalWaktu(data.pembayaran.tanggalPembayaran) }}</dd>
        <dt>Jenis</dt><dd>{{ labelKode(data.pembayaran.jenis) }}</dd>
        <dt>Nominal</dt><dd><strong>{{ rupiah(data.pembayaran.nominal) }}</strong></dd>
        <dt>Porsi Denda</dt><dd>{{ rupiah(data.pembayaran.porsiDenda) }}</dd>
        <dt>Porsi Jasa</dt><dd>{{ rupiah(data.pembayaran.porsiJasa) }}</dd>
        <dt>Porsi Pokok</dt><dd>{{ rupiah(data.pembayaran.porsiPokok) }}</dd>
        <dt>Metode</dt><dd>{{ data.pembayaran.metode }}</dd>
        <dt>Referensi</dt><dd>{{ data.pembayaran.referensi ?? '-' }}</dd>
        <dt>Dicatat Oleh</dt><dd>{{ data.pembayaran.dicatatOleh ?? '-' }}</dd>
        <dt>Sisa Pokok Setelahnya</dt><dd>{{ rupiah(data.sisaPokokSetelahPembayaran) }}</dd>
      </dl>
    </div>
    <div class="ds-card ds-card__body">
      <h2 class="kd2-card-title">Pinjaman</h2>
      <dl class="kd2-dl">
        <dt>ID Pinjaman</dt><dd><RouterLink :to="`/pinjaman/${data.pinjaman.id}`">{{ data.pinjaman.id }}</RouterLink></dd>
        <dt>Anggota</dt><dd>{{ data.pinjaman.anggota.nama ?? '-' }} ({{ data.pinjaman.anggota.nomorAnggota ?? data.pinjaman.anggota.id }})</dd>
        <dt>Nominal Disetujui</dt><dd>{{ rupiah(data.pinjaman.nominalDisetujui) }}</dd>
        <dt>Status</dt><dd><StatusBadge :code="data.pinjaman.status" /></dd>
        <template v-if="data.jadwal">
          <dt>Angsuran Ke</dt><dd><RouterLink :to="`/jadwal/${data.jadwal.id}`">{{ data.jadwal.nomorAngsuran }}</RouterLink></dd>
          <dt>Jatuh Tempo</dt><dd>{{ tanggal(data.jadwal.tanggalJatuhTempo) }}</dd>
          <dt>Status Jadwal</dt><dd><StatusBadge :code="data.jadwal.status" /></dd>
        </template>
      </dl>
    </div>
  </div>
</template>
