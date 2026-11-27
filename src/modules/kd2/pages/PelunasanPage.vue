<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { rupiah } from '@/utils/format'
import { getRincianPelunasan, lunasiPinjaman, type RincianPelunasan } from '../api'
import { METODE_PEMBAYARAN, berhasil, hariIni, peringatan } from '../composables'

/**
 * PBI-FE-KD2-10 Form Pelunasan. Rincian dari GET /api/pinjaman/{id}/pelunasan.
 * Nominal terisi otomatis dari total dan tidak dapat diubah (back end menolak nominal yang berbeda).
 * Rute: /pembayaran/pelunasan/create?pinjamanId=PNJ0001
 */
const route = useRoute()
const router = useRouter()
const pinjamanId = typeof route.query.pinjamanId === 'string' ? route.query.pinjamanId : ''

const rincian = ref<RincianPelunasan | null>(null)
const form = reactive({ tanggal: hariIni(), metode: '', referensi: '' })
const errors = ref<{ tanggal?: string; metode?: string }>({})
const bukaKonfirmasi = ref(false)
const menyimpan = ref(false)

onMounted(async () => {
  if (!pinjamanId) {
    peringatan('Pinjaman tidak dipilih. Buka form ini dari halaman detail pinjaman.')
    return
  }
  try {
    rincian.value = await getRincianPelunasan(pinjamanId)
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  }
})

function bukaKonfirmasiJikaValid(): void {
  const e: typeof errors.value = {}
  if (!form.tanggal) e.tanggal = 'Tanggal wajib diisi.'
  else if (form.tanggal > hariIni()) e.tanggal = 'Tanggal tidak boleh di masa depan.'
  if (!form.metode) e.metode = 'Pilih metode pembayaran.'
  errors.value = e
  if (Object.keys(e).length === 0) bukaKonfirmasi.value = true
}

async function kirim(): Promise<void> {
  if (!rincian.value) return
  menyimpan.value = true
  try {
    const hasil = await lunasiPinjaman(pinjamanId, {
      nominal: rincian.value.total, tanggalPembayaran: form.tanggal, metode: form.metode,
      referensi: form.referensi.trim() || undefined,
    })
    bukaKonfirmasi.value = false
    berhasil(`Pinjaman ${pinjamanId} lunas. Bukti pembayaran ${hasil.pembayaran.id}.`)
    await router.push(`/pembayaran/${hasil.pembayaran.id}`)
  } catch {
    bukaKonfirmasi.value = false
  } finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <PageHeader title="Pelunasan Pinjaman" :subtitle="pinjamanId" :back="pinjamanId ? `/pinjaman/${pinjamanId}` : '/pinjaman'" />
  <div v-if="rincian" class="kd2-grid">
    <div class="ds-card ds-card__body">
      <h2 class="kd2-card-title">Rincian Pelunasan</h2>
      <dl class="kd2-dl">
        <dt>Sisa Pokok</dt><dd>{{ rupiah(rincian.sisaPokok) }}</dd>
        <dt>Jasa Jatuh Tempo</dt><dd>{{ rupiah(rincian.sisaJasaJatuhTempo) }}</dd>
        <dt>Jasa Jadwal Berjalan</dt><dd>{{ rupiah(rincian.jasaJadwalBerjalan) }}
          <span v-if="rincian.nomorJadwalBerjalan" class="kd2-sub">angsuran ke-{{ rincian.nomorJadwalBerjalan }}</span></dd>
        <dt>Denda Berjalan</dt><dd>{{ rupiah(rincian.dendaBerjalan) }}</dd>
        <dt>Total</dt><dd><strong>{{ rupiah(rincian.total) }}</strong></dd>
      </dl>
      <p class="ds-field__hint" style="margin-top: 10px">Jasa untuk bulan-bulan setelah jadwal berjalan tidak ditagih.</p>
    </div>
    <form class="ds-card ds-card__body" novalidate @submit.prevent="bukaKonfirmasiJikaValid">
      <FormField label="Nominal Pelunasan (Rp)" hint="Terisi otomatis dari rincian dan tidak dapat diubah.">
        <input :value="rincian.total" type="number" class="ds-input" readonly />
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
      <FormField label="Referensi" hint="Opsional.">
        <input v-model="form.referensi" class="ds-input" />
      </FormField>
      <div class="kd2-form-actions">
        <button type="submit" class="ds-btn ds-btn--primary">Lunasi</button>
        <RouterLink :to="`/pinjaman/${pinjamanId}`" class="ds-btn ds-btn--secondary">Batal</RouterLink>
      </div>
    </form>
  </div>

  <ConfirmDialog v-model:open="bukaKonfirmasi" title="Konfirmasi Pelunasan"
                 :message="rincian ? `Lunasi pinjaman ${pinjamanId} sebesar ${rupiah(rincian.total)}? Seluruh jadwal akan menjadi LUNAS.` : ''"
                 confirm-label="Ya, Lunasi" :loading="menyimpan" @confirm="kirim" />
</template>
