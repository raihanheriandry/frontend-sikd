<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { api } from '@/services/http'
import { rupiah } from '@/utils/format'

interface ReturItem {
  detailTransaksiId: number
  produkId?: string
  namaProduk?: string
  jumlahDibeli: number
  jumlahSudahDiretur: number
  sisaDapatDiretur: number
  hargaSatuan?: number
  jumlah: number
  kondisi: 'BAIK' | 'RUSAK'
}

const route = useRoute()
const router = useRouter()

const transaksiId = String(route.params.id)

const items = ref<ReturItem[]>([])
const alasan = ref('')
const dapatDiretur = ref(false)
const batasWaktu = ref('')
const alasanTidakBisa = ref('')

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const konfirmasi = ref(false)

const totalRefund = computed(() =>
  items.value.reduce(
    (total, item) =>
      total + item.jumlah * Number(item.hargaSatuan || 0),
    0,
  ),
)

const itemsDipilih = computed(() =>
  items.value.filter(item => item.jumlah > 0),
)

const valid = computed(() =>
  dapatDiretur.value &&
  alasan.value.trim().length > 0 &&
  itemsDipilih.value.length > 0 &&
  itemsDipilih.value.every(item =>
    Number.isInteger(item.jumlah) &&
    item.jumlah > 0 &&
    item.jumlah <= item.sisaDapatDiretur &&
    ['BAIK', 'RUSAK'].includes(item.kondisi),
  ),
)

function formatTanggal(value: string) {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

async function load() {
  loading.value = true
  error.value = ''

  try {
    const [returResponse, detailResponse] = await Promise.all([
      api.kd3.get(`/api/penjualan/${encodeURIComponent(transaksiId)}/retur-tersedia`),
      api.kd3.get(`/api/penjualan/${encodeURIComponent(transaksiId)}`),
    ])

    const available = returResponse.data?.data ?? returResponse.data
    const detail = detailResponse.data?.data ?? detailResponse.data

    dapatDiretur.value = Boolean(available.dapatDiretur)
    alasanTidakBisa.value = available.alasan || ''
    batasWaktu.value = available.batasWaktuRetur || ''

    const detailItems = detail.items ?? detail.detail ?? []

    items.value = (available.items ?? []).map((item: Record<string, unknown>) => {
      const detailItem = detailItems.find((d: Record<string, unknown>) =>
        String(d.id ?? d.detailTransaksiId) === String(item.detailTransaksiId),
      )

      return {
        detailTransaksiId: Number(item.detailTransaksiId),
        produkId: String(item.produkId ?? ''),
        namaProduk: String(item.namaProduk ?? detailItem?.namaProduk ?? detailItem?.produk?.nama ?? 'Produk'),
        jumlahDibeli: Number(item.jumlahDibeli ?? 0),
        jumlahSudahDiretur: Number(item.jumlahSudahDiretur ?? 0),
        sisaDapatDiretur: Number(item.sisaDapatDiretur ?? 0),
        hargaSatuan: Number(detailItem?.hargaSatuan ?? 0),
        jumlah: 0,
        kondisi: 'BAIK' as const,
      }
    })
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } }
      message?: string
    }
    error.value =
      err.response?.data?.message ||
      err.message ||
      'Data retur gagal dimuat. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

function bukaKonfirmasi() {
  error.value = ''

  if (!alasan.value.trim()) {
    error.value = 'Alasan retur wajib diisi.'
    return
  }

  if (!itemsDipilih.value.length) {
    error.value = 'Pilih minimal satu item yang ingin diretur.'
    return
  }

  if (!valid.value) {
    error.value = 'Periksa kembali jumlah dan kondisi setiap item.'
    return
  }

  konfirmasi.value = true
}

async function submit() {
  if (!valid.value) return

  saving.value = true
  error.value = ''

  try {
    await api.kd3.post('/api/retur', {
      transaksiId,
      alasan: alasan.value.trim(),
      items: itemsDipilih.value.map(item => ({
        detailTransaksiId: item.detailTransaksiId,
        jumlah: item.jumlah,
        kondisi: item.kondisi,
      })),
    })

    konfirmasi.value = false
    await router.push(`/penjualan/${encodeURIComponent(transaksiId)}`)
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } }
      message?: string
    }

    error.value =
      err.response?.data?.message ||
      err.message ||
      'Retur gagal diproses. Periksa kembali jumlah barang, batas waktu, atau koreksi klaim KD5.'

    konfirmasi.value = false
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
        <div class="ds-page-header__icon">
          <svg class="ds-icon3d" viewBox="0 0 64 64">
            <use href="#x3d-kd3" />
          </svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Gerai &amp; Persediaan</li>
            <li><RouterLink to="/penjualan">Penjualan</RouterLink></li>
            <li>
              <RouterLink :to="`/penjualan/${transaksiId}`">Detail Penjualan</RouterLink>
            </li>
            <li aria-current="page">Retur</li>
          </ol>
          <h1 class="ds-h1">Form Retur Penjualan</h1>
          <p class="ds-page-header__desc">
            Transaksi: {{ transaksiId }}
          </p>
        </div>
      </div>
    </header>

    <div v-if="loading" class="ds-empty">
      <p>Memuat data barang yang dapat diretur...</p>
    </div>

    <template v-else>
      <section v-if="!dapatDiretur" class="ds-empty ds-empty--error">
        <AppIcon name="alert-circle" :size="28" />
        <h2 class="ds-h3">Retur tidak tersedia</h2>
        <p>{{ alasanTidakBisa || 'Transaksi ini tidak dapat diretur.' }}</p>
        <RouterLink :to="`/penjualan/${transaksiId}`" class="ds-btn ds-btn--secondary">
          Kembali ke Detail
        </RouterLink>
      </section>

      <template v-else>
        <section class="ds-card">
          <div class="ds-section-heading">
            <h2 class="ds-h3">Informasi Retur</h2>
          </div>
          <div class="ds-detail-grid">
            <div>
              <span class="ds-field__label">ID Transaksi</span>
              <strong>{{ transaksiId }}</strong>
            </div>
            <div>
              <span class="ds-field__label">Batas Waktu Retur</span>
              <strong>{{ batasWaktu ? formatTanggal(batasWaktu) : '-' }}</strong>
            </div>
          </div>
        </section>

        <section class="ds-table-card">
          <div class="ds-section-heading">
            <div>
              <h2 class="ds-h3">Item yang Dapat Diretur</h2>
              <p class="ds-body">
                Masukkan jumlah barang dan kondisi barang yang dikembalikan.
              </p>
            </div>
          </div>

          <div class="ds-table-wrap">
            <table class="ds-table">
              <thead>
                <tr>
                  <th>Produk</th>
                  <th>Dibeli</th>
                  <th>Sudah Diretur</th>
                  <th>Sisa Retur</th>
                  <th>Jumlah Retur</th>
                  <th>Kondisi</th>
                  <th>Refund</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in items" :key="item.detailTransaksiId">
                  <td>
                    <strong>{{ item.namaProduk }}</strong>
                  </td>
                  <td>{{ item.jumlahDibeli }}</td>
                  <td>{{ item.jumlahSudahDiretur }}</td>
                  <td>{{ item.sisaDapatDiretur }}</td>
                  <td>
                    <input
                      v-model.number="item.jumlah"
                      class="ds-input"
                      type="number"
                      min="0"
                      :max="item.sisaDapatDiretur"
                      style="min-width: 90px"
                    />
                  </td>
                  <td>
                    <select v-model="item.kondisi" class="ds-select">
                      <option value="BAIK">Baik</option>
                      <option value="RUSAK">Rusak</option>
                    </select>
                  </td>
                  <td>{{ rupiah(item.jumlah * Number(item.hargaSatuan || 0)) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="ds-card">
          <label class="ds-field">
            <span class="ds-field__label">Alasan Retur <span>*</span></span>
            <textarea
              v-model="alasan"
              class="ds-input"
              rows="3"
              maxlength="500"
              placeholder="Jelaskan alasan pengembalian barang..."
            />
          </label>

          <div class="ds-section-heading">
            <span class="ds-field__label">Total Refund</span>
            <strong class="ds-h2">{{ rupiah(totalRefund) }}</strong>
          </div>
          <p class="ds-body">
            Nilai refund dihitung otomatis berdasarkan harga satuan dan jumlah barang.
          </p>
        </section>

        <div v-if="error" class="ds-empty ds-empty--error" role="alert">
          <AppIcon name="alert-circle" :size="22" />
          <p>{{ error }}</p>
        </div>

        <div class="ds-form-actions">
          <RouterLink :to="`/penjualan/${transaksiId}`" class="ds-btn ds-btn--secondary">
            Batal
          </RouterLink>
          <button
            type="button"
            class="ds-btn ds-btn--primary"
            :disabled="!valid || saving"
            @click="bukaKonfirmasi"
          >
            Lanjutkan
          </button>
        </div>
      </template>
    </template>

    <div v-if="konfirmasi" class="ds-overlay" @click.self="konfirmasi = false">
      <section class="ds-modal" role="dialog" aria-modal="true">
        <header class="ds-modal__head">
          <h2>Konfirmasi Retur</h2>
        </header>
        <div class="ds-modal__body">
          <p>Periksa kembali ringkasan retur sebelum dikirim.</p>
          <div v-for="item in itemsDipilih" :key="item.detailTransaksiId" class="ds-section-heading">
            <span>{{ item.namaProduk }} × {{ item.jumlah }} ({{ item.kondisi }})</span>
            <strong>{{ rupiah(item.jumlah * Number(item.hargaSatuan || 0)) }}</strong>
          </div>
          <div class="ds-section-heading">
            <strong>Total Refund</strong>
            <strong class="ds-h2">{{ rupiah(totalRefund) }}</strong>
          </div>
          <p><strong>Alasan:</strong> {{ alasan }}</p>
          <p class="ds-body">
            Jika transaksi menggunakan pembayaran TEMPO, sistem akan memproses koreksi klaim melalui KD5.
          </p>
        </div>
        <footer class="ds-modal__foot">
          <button class="ds-btn ds-btn--secondary" :disabled="saving" @click="konfirmasi = false">
            Periksa Lagi
          </button>
          <button class="ds-btn ds-btn--primary" :disabled="saving" @click="submit">
            {{ saving ? 'Mengirim...' : 'Konfirmasi Retur' }}
          </button>
        </footer>
      </section>
    </div>
  </div>
</template>