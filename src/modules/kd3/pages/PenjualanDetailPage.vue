<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { useAccess } from '@/composables/useAccess'
import { getDetailPenjualan, batalkanPenjualan, type DetailPenjualan } from '@/modules/kd3/api'
import { rupiah } from '@/utils/format'
import { api } from '@/services/http'

const route = useRoute()
const router = useRouter()
const { canWrite } = useAccess()
const detail = ref<DetailPenjualan | null>(null)
const loading = ref(false)
const error = ref('')
const dialogOpen = ref(false)
const alasan = ref('')
const saving = ref(false)
const actionError = ref('')
const bisaRetur = ref(false)

const trx = computed(() => detail.value?.transaksi)
const totalItem = computed(() => detail.value?.items ?? [])
const bisaDibatalkan = computed(() =>
  trx.value?.status === 'SELESAI' && !(detail.value?.retur?.length),
)
const totalRetur = computed(() => detail.value?.retur?.length ?? 0)

function tanggal(value?: string | null) {
  if (!value) return '-'
  return new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    detail.value = await getDetailPenjualan(String(route.params.id))
    bisaRetur.value = false
    if (detail.value.transaksi?.status === 'SELESAI') {
      try {
        const response = await api.kd3.get(`/api/penjualan/${encodeURIComponent(String(route.params.id))}/retur-tersedia`)
        const data = response.data?.data ?? response.data
        bisaRetur.value = Boolean(data.dapatDiretur)
      } catch {
        bisaRetur.value = false
      }
    }
  } catch {
    error.value = 'Detail transaksi gagal dimuat. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

async function submitCancel() {
  actionError.value = ''
  if (!alasan.value.trim()) {
    actionError.value = 'Alasan pembatalan wajib diisi.'
    return
  }
  saving.value = true
  try {
    await batalkanPenjualan(String(route.params.id), alasan.value.trim())
    dialogOpen.value = false
    alasan.value = ''
    await load()
  } catch {
    actionError.value = 'Transaksi gagal dibatalkan. Transaksi mungkin memiliki retur atau klaim tempo bermasalah.'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon"><svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd3" /></svg></div>
        <div>
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li><RouterLink to="/penjualan">Penjualan</RouterLink></li><li aria-current="page">Detail Transaksi</li></ol>
          <h1 class="ds-h1">Detail Penjualan</h1>
          <p class="ds-page-header__desc">{{ trx?.id || 'Informasi transaksi' }}</p>
        </div>
      </div>
      <div v-if="trx && canWrite" class="ds-table-actions">
        <RouterLink v-if="bisaRetur" :to="`/penjualan/${trx.id}/retur`" class="ds-btn ds-btn--secondary">Retur</RouterLink>
        <button v-if="bisaDibatalkan" class="ds-btn ds-btn--danger" @click="dialogOpen = true">Batalkan Transaksi</button>
      </div>

    </header>

    <div v-if="loading" class="ds-empty"><p>Memuat detail transaksi...</p></div>
    <div v-else-if="error" class="ds-empty ds-empty--error">
      <AppIcon name="cloud-slash" :size="28" />
      <p>{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
    </div>
    <template v-else-if="trx">
      <section class="ds-card">
        <h2 class="ds-h3">Informasi Transaksi</h2>
        <div class="ds-detail-grid">
          <div><span class="ds-field__label">ID Transaksi</span><strong>{{ trx.id }}</strong></div>
          <div><span class="ds-field__label">Tanggal</span><strong>{{ tanggal(trx.tanggalTransaksi) }}</strong></div>
          <div><span class="ds-field__label">Gerai</span><strong>{{ trx.gerai?.nama || '-' }}</strong></div>
          <div><span class="ds-field__label">Anggota</span><strong>{{ trx.namaAnggota || trx.anggotaId || '-' }}</strong></div>
          <div><span class="ds-field__label">Metode Pembayaran</span><strong>{{ trx.metodePembayaran || '-' }}</strong></div>
          <div v-if="trx.metodePembayaran === 'TEMPO'"><span class="ds-field__label">ID Klaim</span><strong>{{ trx.klaimId || '-' }}</strong></div>
          <div><span class="ds-field__label">Status</span><StatusBadge :code="trx.status || 'UNKNOWN'" /></div>
        </div>
      </section>

      <section class="ds-table-card">
        <div class="ds-section-heading"><h2 class="ds-h3">Daftar Item</h2></div>
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead><tr><th>Produk</th><th>Jenis Harga</th><th>Jumlah</th><th>Harga Satuan</th><th>Subtotal</th></tr></thead>
            <tbody>
              <tr v-for="(item,index) in totalItem" :key="item.id ?? index">
                <td>{{ item.namaProduk || item.produk?.nama || '-' }}</td>
                <td>{{ item.jenisHarga || '-' }}</td>
                <td>{{ item.jumlah ?? 0 }}</td>
                <td>{{ rupiah(item.hargaSatuan ?? 0) }}</td>
                <td>{{ rupiah(item.subtotal ?? 0) }}</td>
              </tr>
            </tbody>
            <tfoot><tr><th colspan="4">Total Transaksi</th><th>{{ rupiah(trx.total ?? 0) }}</th></tr></tfoot>
          </table>
        </div>
      </section>

      <section v-if="trx.status === 'DIBATALKAN'" class="ds-card">
        <h2 class="ds-h3">Informasi Pembatalan</h2>
        <p><strong>Tanggal pembatalan:</strong> {{ tanggal(trx.tanggalPembatalan) }}</p>
        <p><strong>Alasan:</strong> {{ trx.alasanPembatalan || '-' }}</p>
      </section>

      <section v-if="totalRetur" class="ds-card">
        <h2 class="ds-h3">Riwayat Retur</h2>
        <p>Transaksi ini memiliki {{ totalRetur }} data retur. Pembatalan transaksi tidak tersedia.</p>
        <pre class="ds-code">{{ JSON.stringify(detail?.retur, null, 2) }}</pre>
      </section>
    </template>

    <div v-if="dialogOpen" class="ds-overlay" @click.self="dialogOpen = false">
      <section class="ds-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
        <header class="ds-modal__head"><h2 id="cancel-title">Batalkan Transaksi</h2></header>
        <div class="ds-modal__body">
          <p>Transaksi yang dibatalkan tidak dapat diproses kembali. Masukkan alasan pembatalan.</p>
          <label class="ds-field">
            <span class="ds-field__label">Alasan Pembatalan *</span>
            <textarea v-model="alasan" class="ds-input" rows="3" required placeholder="Tuliskan alasan pembatalan..." />
          </label>
          <p v-if="actionError" class="ds-text-danger" role="alert">{{ actionError }}</p>
        </div>
        <footer class="ds-modal__foot">
          <button class="ds-btn ds-btn--secondary" :disabled="saving" @click="dialogOpen = false">Kembali</button>
          <button class="ds-btn ds-btn--danger" :disabled="saving" @click="submitCancel">
            {{ saving ? 'Memproses...' : 'Ya, Batalkan' }}
          </button>
        </footer>
      </section>
    </div>
  </div>
</template>