<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import RupiahInput from '../components/RupiahInput.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import EmptyState from '../components/EmptyState.vue'
import DetailSkeleton from '../components/DetailSkeleton.vue'
import { rupiah } from '@/utils/format'
import { getRincianPelunasan, lunasiPinjaman, type RincianPelunasan } from '../api'
import { METODE_PILIHAN, berhasil, fokusFieldSalah, hariIni, useAsync } from '../composables'

/**
 * PBI-FE-KD2-10 Form Pelunasan (template: form + ringkasan menempel).
 * Rincian dari GET /api/pinjaman/{id}/pelunasan. Nominal mengikuti total dan tidak dapat diubah
 * (back end menolak nominal yang berbeda).
 * Rute: /pembayaran/pelunasan/create?pinjamanId=PNJ0001
 */
const route = useRoute()
const router = useRouter()
const pinjamanId = typeof route.query.pinjamanId === 'string' ? route.query.pinjamanId : ''
const kembaliKe = pinjamanId ? `/pinjaman/${pinjamanId}` : '/pinjaman'

const { data: rincian, loading, error, load } = useAsync<RincianPelunasan | null>(
  () => (pinjamanId ? getRincianPelunasan(pinjamanId) : Promise.resolve(null)),
  null,
)
onMounted(load)

const form = reactive({ tanggal: hariIni(), metode: '', referensi: '' })
const errors = ref<{ tanggal?: string; metode?: string }>({})
const sudahDicoba = ref(false)
const bukaKonfirmasi = ref(false)
const menyimpan = ref(false)

function validasi(): boolean {
  const e: typeof errors.value = {}
  if (!form.tanggal) e.tanggal = 'Tanggal wajib diisi.'
  else if (form.tanggal > hariIni()) e.tanggal = 'Tanggal tidak boleh di masa depan.'
  if (!form.metode) e.metode = 'Pilih metode pembayaran.'
  errors.value = e
  return Object.keys(e).length === 0
}
watch(form, () => { if (sudahDicoba.value) validasi() })

function lanjut(): void {
  sudahDicoba.value = true
  if (validasi()) bukaKonfirmasi.value = true
  else fokusFieldSalah()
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
    berhasil('Pinjaman lunas', `${pinjamanId} · bukti pembayaran ${hasil.pembayaran.id}.`)
    await router.push(`/pembayaran/${hasil.pembayaran.id}`)
  } catch {
    // pop-up error sudah tampil oleh services/http.ts; isian form tetap
    bukaKonfirmasi.value = false
  } finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <PageHeader title="Pelunasan Pinjaman" :back="kembaliKe"
              :subtitle="pinjamanId ? `${pinjamanId} · seluruh sisa pinjaman dibayar sekaligus` : undefined"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pinjaman', to: '/pinjaman' },
                        ...(pinjamanId ? [{ label: pinjamanId, to: kembaliKe }] : []), { label: 'Pelunasan' }]" />

  <DetailSkeleton v-if="loading && !rincian" />
  <div v-else-if="error" class="ds-card"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="load" /></div>
  <div v-else-if="!pinjamanId || !rincian" class="ds-card">
    <EmptyState title="Pinjaman belum dipilih" desc="Buka form ini dari halaman detail pinjaman.">
      <RouterLink to="/pinjaman" class="ds-btn ds-btn--secondary ds-btn--sm">Lihat Daftar Pinjaman</RouterLink>
    </EmptyState>
  </div>

  <div v-else class="kd2-g kd2-g-main">
    <form class="ds-card" novalidate @submit.prevent="lanjut">
      <div class="ds-card__body">
        <div class="ds-form-grid">
          <FormField label="Nominal pelunasan" hint="Mengikuti total rincian dan tidak dapat diubah.">
            <template #default="{ id }"><RupiahInput :id="id" :model-value="rincian.total" disabled /></template>
          </FormField>
          <FormField label="Tanggal pembayaran" required :error="errors.tanggal">
            <template #default="{ id }"><input :id="id" v-model="form.tanggal" type="date" :max="hariIni()" class="ds-input" /></template>
          </FormField>

          <fieldset class="ds-field is-full" :class="{ 'is-invalid': !!errors.metode }" style="border: 0; padding: 0; margin: 0">
            <legend class="ds-field__label" style="margin-bottom: 6px">Metode pembayaran <span class="ds-field__req" aria-hidden="true">*</span></legend>
            <div class="ds-choice-group">
              <label v-for="m in METODE_PILIHAN" :key="m.value" class="ds-choice">
                <input v-model="form.metode" type="radio" name="metode" :value="m.value" />
                <span class="ds-choice__icon"><AppIcon :name="m.icon" :size="18" /></span>
                <span><span class="ds-label">{{ m.value }}</span><span class="ds-cell-sub">{{ m.desc }}</span></span>
              </label>
            </div>
            <div v-if="errors.metode" class="ds-field__error" role="alert"><AppIcon name="warning" :size="14" />{{ errors.metode }}</div>
          </fieldset>

          <FormField label="Referensi" optional full hint="Misalnya nomor transaksi transfer atau QRIS.">
            <template #default="{ id }"><input :id="id" v-model="form.referensi" class="ds-input" maxlength="100" /></template>
          </FormField>
        </div>

        <div class="ds-form-actions">
          <RouterLink :to="kembaliKe" class="ds-btn ds-btn--secondary">Batal</RouterLink>
          <button type="submit" class="ds-btn ds-btn--primary">Lanjut ke Konfirmasi</button>
        </div>
      </div>
    </form>

    <aside class="ds-summary kd2-sticky">
      <span class="ds-overline ds-text-muted">Rincian pelunasan</span>
      <div class="ds-stat__value ds-stat__value--live" style="margin: 6px 0">{{ rupiah(rincian.total) }}</div>
      <div class="ds-caption">Jasa bulan-bulan setelah angsuran berjalan tidak ditagih.</div>
      <dl class="ds-dl ds-dl--total kd2-mt-4">
        <div><dt>Sisa pokok</dt><dd>{{ rupiah(rincian.sisaPokok) }}</dd></div>
        <div><dt>Jasa jatuh tempo</dt><dd>{{ rupiah(rincian.sisaJasaJatuhTempo) }}</dd></div>
        <div>
          <dt>Jasa angsuran berjalan</dt>
          <dd>{{ rupiah(rincian.jasaJadwalBerjalan) }}<small v-if="rincian.nomorJadwalBerjalan">angsuran ke-{{ rincian.nomorJadwalBerjalan }}</small></dd>
        </div>
        <div><dt>Denda berjalan</dt><dd>{{ rupiah(rincian.dendaBerjalan) }}</dd></div>
        <div><dt>Total pelunasan</dt><dd>{{ rupiah(rincian.total) }}</dd></div>
      </dl>
    </aside>
  </div>

  <ConfirmDialog v-model:open="bukaKonfirmasi" title="Lunasi pinjaman?" confirm-label="Ya, Lunasi" :loading="menyimpan"
                 :message="rincian ? `Pinjaman ${pinjamanId} dilunasi sebesar ${rupiah(rincian.total)} via ${form.metode}. Seluruh jadwal angsuran menjadi Lunas.` : ''"
                 @confirm="kirim" />
</template>
