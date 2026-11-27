<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { rupiah, tanggal } from '@/utils/format'
import { bayarAngsuran, getJadwalPinjaman, type Jadwal } from '../api'
import { METODE_PEMBAYARAN, alokasiPembayaran, berhasil, hariIni, peringatan } from '../composables'

/**
 * PBI-FE-KD2-10 Form Pembayaran Angsuran.
 * Menampilkan sisa denda, jasa, dan pokok jadwal. Sebelum dikirim, modal konfirmasi menampilkan
 * porsi denda -> jasa -> pokok dari nominal yang dimasukkan (aturan yang sama dengan back end).
 * Rute: /pembayaran/angsuran/create?pinjamanId=PNJ0001&jadwalId=AGS0001
 */
const route = useRoute()
const router = useRouter()
const pinjamanId = typeof route.query.pinjamanId === 'string' ? route.query.pinjamanId : ''
const jadwalId = typeof route.query.jadwalId === 'string' ? route.query.jadwalId : ''

const jadwal = ref<Jadwal | null>(null)
const form = reactive({ nominal: '' as number | '', tanggal: hariIni(), metode: '', referensi: '' })
const errors = ref<{ nominal?: string; tanggal?: string; metode?: string }>({})
const bukaKonfirmasi = ref(false)
const menyimpan = ref(false)

const sisaDenda = computed(() => (jadwal.value?.denda?.status === 'BERJALAN' ? jadwal.value.denda.sisa : 0))
const totalTagihan = computed(() => (jadwal.value ? sisaDenda.value + jadwal.value.sisaJasa + jadwal.value.sisaPokokJadwal : 0))
const porsi = computed(() => jadwal.value
  ? alokasiPembayaran(Number(form.nominal) || 0, sisaDenda.value, jadwal.value.sisaJasa, jadwal.value.sisaPokokJadwal)
  : null)

onMounted(async () => {
  if (!pinjamanId) {
    peringatan('Pinjaman tidak dipilih. Buka form ini dari halaman detail pinjaman.')
    return
  }
  try {
    const semua = await getJadwalPinjaman(pinjamanId)
    jadwal.value = (jadwalId ? semua.find((j) => j.id === jadwalId) : semua.find((j) => j.status !== 'LUNAS')) ?? null
    if (!jadwal.value) peringatan('Tidak ada jadwal yang perlu dibayar pada pinjaman ini.')
    else form.nominal = totalTagihan.value
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  }
})

function validasi(): boolean {
  const e: typeof errors.value = {}
  const n = Number(form.nominal)
  if (form.nominal === '' || n <= 0) e.nominal = 'Nominal harus lebih dari Rp0.'
  else if (n > totalTagihan.value) e.nominal = `Nominal melebihi tagihan jadwal ${rupiah(totalTagihan.value)}.`
  if (!form.tanggal) e.tanggal = 'Tanggal wajib diisi.'
  else if (form.tanggal > hariIni()) e.tanggal = 'Tanggal tidak boleh di masa depan.'
  if (!form.metode) e.metode = 'Pilih metode pembayaran.'
  errors.value = e
  return Object.keys(e).length === 0
}

function bukaKonfirmasiJikaValid(): void {
  if (validasi()) bukaKonfirmasi.value = true
}

async function kirim(): Promise<void> {
  if (!jadwal.value) return
  menyimpan.value = true
  try {
    const hasil = await bayarAngsuran(pinjamanId, {
      jadwalAngsuranId: jadwal.value.id, nominal: Number(form.nominal), tanggalPembayaran: form.tanggal,
      metode: form.metode, referensi: form.referensi.trim() || undefined,
    })
    bukaKonfirmasi.value = false
    berhasil(`Pembayaran ${hasil.pembayaran.id} tercatat. Status pinjaman: ${hasil.statusPinjaman}.`)
    await router.push(`/pembayaran/${hasil.pembayaran.id}`)
  } catch {
    bukaKonfirmasi.value = false
  } finally {
    menyimpan.value = false
  }
}

const pesanKonfirmasi = computed(() => porsi.value
  ? `Nominal ${rupiah(Number(form.nominal))} akan dialokasikan:\n`
    + `Denda: ${rupiah(porsi.value.porsiDenda)}\nJasa: ${rupiah(porsi.value.porsiJasa)}\nPokok: ${rupiah(porsi.value.porsiPokok)}`
  : '')
</script>

<template>
  <PageHeader title="Bayar Angsuran" :subtitle="pinjamanId" :back="pinjamanId ? `/pinjaman/${pinjamanId}` : '/pinjaman'" />
  <div v-if="jadwal" class="kd2-grid">
    <div class="ds-card ds-card__body">
      <h2 class="kd2-card-title">Angsuran ke-{{ jadwal.nomorAngsuran }}</h2>
      <dl class="kd2-dl">
        <dt>Jatuh Tempo</dt><dd>{{ tanggal(jadwal.tanggalJatuhTempo) }}</dd>
        <dt>Sisa Denda</dt><dd>{{ rupiah(sisaDenda) }}<span v-if="jadwal.denda" class="kd2-sub">{{ jadwal.denda.hariTerlambat }} hari terlambat</span></dd>
        <dt>Sisa Jasa</dt><dd>{{ rupiah(jadwal.sisaJasa) }}</dd>
        <dt>Sisa Pokok</dt><dd>{{ rupiah(jadwal.sisaPokokJadwal) }}</dd>
        <dt>Total Tagihan</dt><dd><strong>{{ rupiah(totalTagihan) }}</strong></dd>
      </dl>
      <p class="ds-field__hint" style="margin-top: 10px">Pembayaran dialokasikan berurutan: denda, lalu jasa, lalu pokok.</p>
    </div>
    <form class="ds-card ds-card__body" novalidate @submit.prevent="bukaKonfirmasiJikaValid">
      <FormField label="Nominal (Rp)" required :error="errors.nominal">
        <input v-model.number="form.nominal" type="number" min="1" class="ds-input" />
      </FormField>
      <FormField label="Tanggal Pembayaran" required :error="errors.tanggal">
        <input v-model="form.tanggal" type="date" :max="hariIni()" class="ds-input" />
      </FormField>
      <FormField label="Metode" required :error="errors.metode">
        <select v-model="form.metode" class="ds-select">
          <option value="" disabled>Pilih metode</option>
          <option v-for="m in METODE_PEMBAYARAN" :key="m" :value="m">{{ m }}</option>
        </select>
      </FormField>
      <FormField label="Referensi" hint="Opsional, misalnya nomor transaksi transfer.">
        <input v-model="form.referensi" class="ds-input" />
      </FormField>
      <div class="kd2-form-actions">
        <button type="submit" class="ds-btn ds-btn--primary">Bayar</button>
        <RouterLink :to="`/pinjaman/${pinjamanId}`" class="ds-btn ds-btn--secondary">Batal</RouterLink>
      </div>
    </form>
  </div>

  <ConfirmDialog v-model:open="bukaKonfirmasi" title="Konfirmasi Pembayaran" :message="pesanKonfirmasi"
                 confirm-label="Ya, Catat Pembayaran" :loading="menyimpan" @confirm="kirim" />
</template>
