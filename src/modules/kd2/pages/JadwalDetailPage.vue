<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import DataTable, { type Column } from '../components/DataTable.vue'
import EmptyState from '../components/EmptyState.vue'
import DetailSkeleton from '../components/DetailSkeleton.vue'
import { rupiah, tanggal, tanggalWaktu } from '@/utils/format'
import { getDetailJadwal, type JadwalDetail } from '../api'
import { useAsync, labelMetode } from '../composables'

// PBI-FE-KD2-09 Detail Jadwal Angsuran beserta pembayarannya (template: halaman detail)
const route = useRoute()
const id = String(route.params.id)
const { data, loading, error, load } = useAsync<JadwalDetail | null>(() => getDetailJadwal(id), null)
onMounted(load)

const j = computed(() => data.value?.jadwal ?? null)
const namaAnggota = computed(() => data.value?.anggota?.nama ?? data.value?.anggota?.id ?? '-')

const bayarCols: Column[] = [
  { key: 'id', label: 'ID Pembayaran' },
  { key: 'tanggalPembayaran', label: 'Tanggal', format: (v) => tanggalWaktu(v as string) },
  { key: 'nominal', label: 'Nominal', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'porsiDenda', label: 'Denda', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'porsiJasa', label: 'Jasa', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'porsiPokok', label: 'Pokok', align: 'right', format: (v) => rupiah(v as number) },
  { key: 'metode', label: 'Metode', format: (v) => labelMetode(v as string) },
]
</script>

<template>
  <PageHeader :title="j ? `Angsuran ke-${j.nomorAngsuran}` : 'Detail Jadwal Angsuran'"
              :back="j ? `/pinjaman/${j.pinjamanId}` : '/pinjaman'"
              :subtitle="j ? `${j.pinjamanId} · ${namaAnggota} · jatuh tempo ${tanggal(j.tanggalJatuhTempo)}` : id"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pinjaman', to: '/pinjaman' },
                        ...(j ? [{ label: j.pinjamanId, to: `/pinjaman/${j.pinjamanId}` }] : []), { label: j ? `Angsuran ke-${j.nomorAngsuran}` : id }]">
    <template v-if="j" #badge><StatusBadge :code="j.status" /></template>
  </PageHeader>

  <DetailSkeleton v-if="loading && !data" />
  <div v-else-if="error && !data" class="ds-card"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="load" /></div>

  <div v-else-if="data && j" class="kd2-g kd2-g-main">
    <div class="ds-card">
      <div class="ds-card__head"><h3>Pembayaran untuk angsuran ini</h3></div>
      <DataTable bare :per-page="0" :columns="bayarCols" :rows="data.pembayaran" row-key="id"
                 empty-title="Belum ada pembayaran" empty-text="Pembayaran dibagi otomatis ke denda, lalu jasa, lalu pokok.">
        <template #cell-id="{ row }"><RouterLink :to="`/pembayaran/${row.id}`" class="ds-code">{{ row.id }}</RouterLink></template>
      </DataTable>
    </div>

    <div class="kd2-g">
      <div class="ds-card">
        <div class="ds-card__head"><h3>Tagihan</h3></div>
        <div class="ds-card__body kd2-dl-body">
          <dl class="ds-dl ds-dl--total">
            <div><dt>Pokok</dt><dd>{{ rupiah(j.pokokTerbayar) }} / {{ rupiah(j.pokokTerjadwal) }}<small>sisa {{ rupiah(j.sisaPokokJadwal) }}</small></dd></div>
            <div><dt>Jasa</dt><dd>{{ rupiah(j.jasaTerbayar) }} / {{ rupiah(j.jasaTerjadwal) }}<small>sisa {{ rupiah(j.sisaJasa) }}</small></dd></div>
            <div v-if="j.denda">
              <dt>Denda <StatusBadge :code="j.denda.status" /></dt>
              <dd>{{ rupiah(j.denda.terbayar) }} / {{ rupiah(j.denda.nominal) }}<small>{{ j.denda.hariTerlambat }} hari terlambat</small></dd>
            </div>
            <div><dt>Total tagihan</dt><dd>{{ rupiah(j.totalTagihan) }}</dd></div>
          </dl>
        </div>
      </div>
      <div class="ds-card">
        <div class="ds-card__head"><h3>Informasi jadwal</h3></div>
        <div class="ds-card__body kd2-dl-body">
          <dl class="ds-dl">
            <div><dt>Pinjaman</dt><dd><RouterLink :to="`/pinjaman/${j.pinjamanId}`" class="ds-code">{{ j.pinjamanId }}</RouterLink></dd></div>
            <div><dt>Anggota</dt><dd>{{ namaAnggota }}</dd></div>
            <div><dt>Angsuran ke</dt><dd>{{ j.nomorAngsuran }}</dd></div>
            <div><dt>Jatuh tempo</dt><dd>{{ tanggal(j.tanggalJatuhTempo) }}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  </div>
</template>
