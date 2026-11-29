<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { jsPDF } from 'jspdf'
import AppIcon from '@/components/ds/AppIcon.vue'
import { api } from '@/services/http'
import { useAccess } from '@/composables/useAccess'

const route = useRoute()
const { canWrite } = useAccess()
const id = String(route.params.id)

const data = ref<any>(null)
const loading = ref(false)
const saving = ref(false)
const downloading = ref(false)
const error = ref('')
const dialogTolak = ref(false)
const alasanPenolakan = ref('')

function uang(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function tanggal(value?: string) {
  if (!value) return '-'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('id-ID')
}

function label(value?: string) {
  return value ? value.replaceAll('_', ' ') : '-'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.kd3.get(`/api/retur/${encodeURIComponent(id)}`)
    data.value = response.data?.data ?? response.data
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } }
      message?: string
    }
    error.value =
      err.response?.data?.message ||
      err.message ||
      'Detail retur gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function setujui() {
  if (!window.confirm('Setujui retur ini? Pengembalian stok akan diproses oleh sistem.')) return

  saving.value = true
  error.value = ''
  try {
    await api.kd3.put(`/api/retur/${encodeURIComponent(id)}/setujui`)
    await load()
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } }
      message?: string
    }
    error.value = err.response?.data?.message || err.message || 'Retur gagal disetujui.'
  } finally {
    saving.value = false
  }
}

async function tolak() {
  if (!alasanPenolakan.value.trim()) {
    error.value = 'Alasan penolakan wajib diisi.'
    return
  }

  saving.value = true
  error.value = ''
  try {
    await api.kd3.put(`/api/retur/${encodeURIComponent(id)}/tolak`, {
      alasanPenolakan: alasanPenolakan.value.trim(),
    })
    dialogTolak.value = false
    alasanPenolakan.value = ''
    await load()
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } }
      message?: string
    }
    error.value = err.response?.data?.message || err.message || 'Retur gagal ditolak.'
  } finally {
    saving.value = false
  }
}

function unduhNota() {
  if (!data.value || data.value.retur?.status !== 'SELESAI') return

  downloading.value = true
  try {
    const retur = data.value.retur
    const transaksi = data.value.transaksi
    const items = data.value.detail || []
    const doc = new jsPDF()
    let y = 20

    const tulis = (value: string, x = 14, size = 10) => {
      doc.setFontSize(size)
      const lines = doc.splitTextToSize(value, 180)
      if (y + lines.length * 5 > 280) {
        doc.addPage()
        y = 20
      }
      doc.text(lines, x, y)
      y += lines.length * 6
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(17)
    doc.text('NOTA RETUR PENJUALAN', 105, y, { align: 'center' })
    y += 13

    doc.setFont('helvetica', 'normal')
    tulis(`ID Retur: ${retur.id}`)
    tulis(`Tanggal Retur: ${tanggal(retur.tanggalRetur)}`)
    tulis(`Status: ${label(retur.status)}`)
    tulis(`Transaksi Asal: ${transaksi?.id || '-'}`)
    tulis(`Tanggal Transaksi: ${tanggal(transaksi?.tanggalTransaksi)}`)
    tulis(`Gerai: ${transaksi?.geraiId || '-'}`)
    tulis(`Metode Pembayaran: ${transaksi?.metodePembayaran || '-'}`)
    tulis(`Metode Refund: ${retur.metodeRefund || '-'}`)
    tulis(`Alasan Retur: ${retur.alasan || '-'}`)
    y += 5

    doc.setFont('helvetica', 'bold')
    tulis('RINCIAN BARANG RETUR', 14, 12)
    doc.setFont('helvetica', 'normal')

    for (const item of items) {
      tulis(`Produk: ${item.namaProduk || item.produkId || '-'}`)
      tulis(`Jumlah: ${item.jumlah ?? 0} | Kondisi: ${label(item.kondisi)}`)
      tulis(`Nilai Refund: ${uang(item.nilaiRefund)}`)
      y += 2
    }

    y += 4
    doc.setFont('helvetica', 'bold')
    tulis(`TOTAL REFUND: ${uang(retur.totalRefund)}`, 14, 12)
    doc.save(`Nota-Retur-${retur.id}.pdf`)
  } finally {
    downloading.value = false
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
            <li><RouterLink to="/retur">Daftar Retur</RouterLink></li>
            <li aria-current="page">Detail Retur</li>
          </ol>
          <h1 class="ds-h1">Detail Retur</h1>
          <p class="ds-page-header__desc">{{ id }}</p>
        </div>
      </div>

      <button
        v-if="data?.retur?.status === 'SELESAI'"
        class="ds-btn ds-btn--primary"
        :disabled="downloading"
        @click="unduhNota"
      >
        <AppIcon name="download" :size="16" />
        {{ downloading ? 'Menyiapkan PDF...' : 'Unduh Nota Retur' }}
      </button>
    </header>

    <div v-if="loading" class="ds-empty">
      <p>Memuat detail retur...</p>
    </div>

    <div v-else-if="error && !data" class="ds-empty ds-empty--error">
      <AppIcon name="alert-circle" :size="24" />
      <p>{{ error }}</p>
      <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
    </div>

    <template v-else-if="data">
      <section class="ds-card">
        <h2 class="ds-h3">Informasi Retur</h2>
        <div class="ds-detail-grid">
          <div><span class="ds-field__label">ID Retur</span><strong>{{ data.retur?.id || id }}</strong></div>
          <div><span class="ds-field__label">Tanggal Retur</span><strong>{{ tanggal(data.retur?.tanggalRetur) }}</strong></div>
          <div><span class="ds-field__label">Status</span><strong>{{ label(data.retur?.status) }}</strong></div>
          <div><span class="ds-field__label">Metode Refund</span><strong>{{ data.retur?.metodeRefund || '-' }}</strong></div>
          <div><span class="ds-field__label">Total Refund</span><strong>{{ uang(data.retur?.totalRefund) }}</strong></div>
          <div><span class="ds-field__label">Dicatat Oleh</span><strong>{{ data.retur?.dicatatOleh || '-' }}</strong></div>
          <div><span class="ds-field__label">Diputuskan Oleh</span><strong>{{ data.retur?.diputuskanOleh || '-' }}</strong></div>
          <div><span class="ds-field__label">ID Koreksi Klaim KD5</span><strong>{{ data.retur?.koreksiKlaimId || '-' }}</strong></div>
        </div>
        <div class="ds-field">
          <span class="ds-field__label">Alasan Retur</span>
          <p>{{ data.retur?.alasan || '-' }}</p>
        </div>
        <div v-if="data.retur?.alasanPenolakan" class="ds-field">
          <span class="ds-field__label">Alasan Penolakan</span>
          <p>{{ data.retur.alasanPenolakan }}</p>
        </div>
      </section>

      <section class="ds-card">
        <h2 class="ds-h3">Transaksi Asal</h2>
        <div class="ds-detail-grid">
          <div><span class="ds-field__label">ID Transaksi</span><strong>{{ data.transaksi?.id || '-' }}</strong></div>
          <div><span class="ds-field__label">Tanggal Transaksi</span><strong>{{ tanggal(data.transaksi?.tanggalTransaksi) }}</strong></div>
          <div><span class="ds-field__label">ID Gerai</span><strong>{{ data.transaksi?.geraiId || '-' }}</strong></div>
          <div><span class="ds-field__label">ID Anggota</span><strong>{{ data.transaksi?.anggotaId || '-' }}</strong></div>
          <div><span class="ds-field__label">Status Transaksi</span><strong>{{ label(data.transaksi?.status) }}</strong></div>
          <div><span class="ds-field__label">Metode Pembayaran</span><strong>{{ data.transaksi?.metodePembayaran || '-' }}</strong></div>
          <div><span class="ds-field__label">Total Transaksi</span><strong>{{ uang(data.transaksi?.total) }}</strong></div>
        </div>
        <RouterLink
          v-if="data.transaksi?.id"
          :to="`/penjualan/${encodeURIComponent(data.transaksi.id)}`"
          class="ds-link"
        >
          Lihat Transaksi Asal
        </RouterLink>
      </section>

      <section class="ds-table-card">
        <div class="ds-section-heading">
          <h2 class="ds-h3">Item Retur</h2>
        </div>
        <div v-if="data.detail?.length" class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>Produk</th>
                <th>ID Produk</th>
                <th>Jumlah</th>
                <th>Kondisi</th>
                <th>Nilai Refund</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in data.detail" :key="item.detailReturId">
                <td>{{ item.namaProduk || item.produkId || '-' }}</td>
                <td>{{ item.produkId || '-' }}</td>
                <td>{{ item.jumlah }}</td>
                <td>{{ label(item.kondisi) }}</td>
                <td>{{ uang(item.nilaiRefund) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="ds-empty">
          <p>Tidak ada rincian barang retur.</p>
        </div>
      </section>

      <div v-if="error" class="ds-empty ds-empty--error" role="alert">
        <p>{{ error }}</p>
      </div>

      <div class="ds-form-actions">
        <RouterLink
          to="/retur?status=MENUNGGU_PERSETUJUAN"
          class="ds-btn ds-btn--secondary"
        >
          Kembali
        </RouterLink>

        <template v-if="canWrite && data.retur?.status === 'MENUNGGU_PERSETUJUAN'">
          <button
            class="ds-btn ds-btn--secondary"
            :disabled="saving"
            @click="dialogTolak = true"
          >
            Tolak
          </button>
          <button
            class="ds-btn ds-btn--primary"
            :disabled="saving"
            @click="setujui"
          >
            {{ saving ? 'Memproses...' : 'Setujui Retur' }}
          </button>
        </template>
      </div>
    </template>

    <div v-if="dialogTolak" class="ds-overlay" @click.self="dialogTolak = false">
      <section class="ds-modal" role="dialog" aria-modal="true">
        <header class="ds-modal__head">
          <h2>Tolak Retur</h2>
        </header>
        <div class="ds-modal__body">
          <label class="ds-field">
            <span class="ds-field__label">Alasan Penolakan <span>*</span></span>
            <textarea
              v-model="alasanPenolakan"
              class="ds-input"
              rows="4"
              maxlength="500"
              placeholder="Tuliskan alasan penolakan..."
            />
          </label>
        </div>
        <footer class="ds-modal__foot">
          <button
            class="ds-btn ds-btn--secondary"
            :disabled="saving"
            @click="dialogTolak = false"
          >
            Batal
          </button>
          <button
            class="ds-btn ds-btn--primary"
            :disabled="saving || !alasanPenolakan.trim()"
            @click="tolak"
          >
            {{ saving ? 'Memproses...' : 'Konfirmasi Tolak' }}
          </button>
        </footer>
      </section>
    </div>
  </div>
</template>