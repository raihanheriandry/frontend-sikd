<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import DetailSkeleton from '../components/DetailSkeleton.vue'
import { rupiah, tanggal, tanggalWaktu } from '@/utils/format'
import { getDetailPembayaran, type PembayaranDetail } from '../api'
import { useAsync, labelKode, labelMetode } from '../composables'
import { unduhBuktiPembayaran } from '../bukti-pdf'
import logoKopdes from '@/assets/logo-kopdes.png'

/** PBI-FE-KD2-11 Detail Pembayaran dan PBI-FE-KD2-12 Unduh Bukti (template: dokumen PDF). */
const route = useRoute()
const id = String(route.params.id)
const { data, loading, error, load } = useAsync<PembayaranDetail | null>(() => getDetailPembayaran(id), null)
onMounted(load)

const b = computed(() => data.value?.pembayaran ?? null)
const anggota = computed(() => data.value?.pinjaman.anggota ?? null)
const uraian = computed(() => {
  if (!b.value) return ''
  return b.value.jenis === 'PELUNASAN' ? 'Pelunasan pinjaman' : `Angsuran ke-${b.value.nomorAngsuran ?? '-'}`
})
</script>

<template>
  <PageHeader :title="id" back="/pembayaran"
              :subtitle="data && b ? `${anggota?.nama ?? anggota?.id} · ${labelKode(b.jenis)} · ${tanggalWaktu(b.tanggalPembayaran)}` : undefined"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pembayaran', to: '/pembayaran' }, { label: id }]">
    <template v-if="data" #actions>
      <RouterLink :to="`/pinjaman/${data.pinjaman.id}`" class="ds-btn ds-btn--secondary">Lihat Pinjaman</RouterLink>
      <button type="button" class="ds-btn ds-btn--primary" @click="unduhBuktiPembayaran(data)"><AppIcon name="download-simple" :size="16" />Unduh Bukti PDF</button>
    </template>
  </PageHeader>

  <DetailSkeleton v-if="loading && !data" />
  <div v-else-if="error && !data" class="ds-card"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="load" /></div>

  <div v-else-if="data && b" class="ds-doc-viewer">
    <article class="ds-doc" aria-label="Pratinjau bukti pembayaran">
      <header class="ds-doc__kop">
        <div class="ds-doc__org">
          <img :src="logoKopdes" alt="" width="75" height="56" style="display: block; height: 56px; width: auto" />
          <div>
            <div class="ds-doc__org-name">Koperasi Desa Merah Putih</div>
            <div style="font-size: 8.5pt; color: var(--mb-text-secondary)">SIKopDes · Simpan Pinjam</div>
          </div>
        </div>
        <div class="ds-doc__title"><h2>BUKTI PEMBAYARAN</h2><div class="ds-code">{{ b.id }}</div></div>
      </header>

      <div class="ds-doc__meta">
        <dl>
          <dt>Diterima dari</dt><dd>{{ anggota?.nama ?? '-' }}</dd>
          <dt>No. Anggota</dt><dd>{{ anggota?.nomorAnggota ?? anggota?.id }}</dd>
          <dt>Pinjaman</dt><dd>{{ data.pinjaman.id }} · {{ rupiah(data.pinjaman.nominalDisetujui) }}</dd>
          <dt>Status pinjaman</dt><dd><StatusBadge :code="data.pinjaman.status" /></dd>
        </dl>
        <dl>
          <dt>Tanggal bayar</dt><dd>{{ tanggalWaktu(b.tanggalPembayaran) }}</dd>
          <dt>Jenis</dt><dd>{{ labelKode(b.jenis) }}</dd>
          <dt>Metode</dt><dd>{{ labelMetode(b.metode) }}<template v-if="b.referensi"> · {{ b.referensi }}</template></dd>
          <template v-if="data.jadwal"><dt>Jatuh tempo</dt><dd>{{ tanggal(data.jadwal.tanggalJatuhTempo) }}</dd></template>
        </dl>
      </div>

      <table>
        <thead><tr><th>Uraian</th><th>Pos</th><th class="is-num">Jumlah</th></tr></thead>
        <tbody>
          <tr><td>{{ uraian }}</td><td>Denda keterlambatan</td><td class="is-num">{{ rupiah(b.porsiDenda) }}</td></tr>
          <tr><td>{{ uraian }}</td><td>Jasa pinjaman</td><td class="is-num">{{ rupiah(b.porsiJasa) }}</td></tr>
          <tr><td>{{ uraian }}</td><td>Pokok pinjaman</td><td class="is-num">{{ rupiah(b.porsiPokok) }}</td></tr>
        </tbody>
        <tfoot><tr><td colspan="2">Total dibayar</td><td class="is-num">{{ rupiah(b.nominal) }}</td></tr></tfoot>
      </table>
      <p style="margin: 10px 0 0; font-size: 9pt; color: var(--mb-text-secondary)">
        Sisa pokok pinjaman setelah pembayaran ini: <b>{{ rupiah(data.sisaPokokSetelahPembayaran) }}</b>.
        Pembayaran dibagi berurutan ke denda, jasa, lalu pokok.
      </p>

      <div class="ds-doc__sign">
        <div>Anggota<div class="ds-doc__sign-space" /><b>{{ anggota?.nama ?? '-' }}</b></div>
        <div>Petugas<div class="ds-doc__sign-space" /><b>{{ b.dicatatOleh ?? '-' }}</b></div>
      </div>
      <footer class="ds-doc__foot"><span>Dicatat di SIKopDes Merah Putih · {{ tanggalWaktu(b.createdAt) }}</span><span>Halaman 1 dari 1</span></footer>
    </article>
  </div>
</template>
