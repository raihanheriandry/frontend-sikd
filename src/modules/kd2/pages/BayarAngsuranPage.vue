<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import RupiahInput from '../components/RupiahInput.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import EmptyState from '../components/EmptyState.vue'
import DetailSkeleton from '../components/DetailSkeleton.vue'
import { rupiah, tanggal } from '@/utils/format'
import { bayarAngsuran, getJadwalPinjaman, type Jadwal } from '../api'
import { METODE_PILIHAN, alokasiPembayaran, berhasil, fokusFieldSalah, hariIni, useAsync } from '../composables'

/**
 * PBI-FE-KD2-10 Form Pembayaran Angsuran (template: form + ringkasan menempel).
 * Ringkasan di samping menunjukkan pembagian nominal denda -> jasa -> pokok secara langsung
 * (aturan yang sama dengan back end). Modal konfirmasi menjadi langkah terakhir sebelum dikirim.
 * Rute: /pembayaran/angsuran/create?pinjamanId=PNJ0001&jadwalId=AGS0001
 */
const route = useRoute()
const router = useRouter()
const pinjamanId = typeof route.query.pinjamanId === 'string' ? route.query.pinjamanId : ''
const jadwalId = typeof route.query.jadwalId === 'string' ? route.query.jadwalId : ''
const kembaliKe = pinjamanId ? `/pinjaman/${pinjamanId}` : '/pinjaman'

const { data: semuaJadwal, loading, error, load } = useAsync<Jadwal[] | null>(
  () => (pinjamanId ? getJadwalPinjaman(pinjamanId) : Promise.resolve([])),
  null,
)
const jadwal = computed(() => {
  const list = semuaJadwal.value ?? []
  return (jadwalId ? list.find((j) => j.id === jadwalId) : list.find((j) => j.status !== 'LUNAS')) ?? null
})

const form = reactive({ nominal: '' as number | '', tanggal: hariIni(), metode: '', referensi: '' })
const errors = ref<{ nominal?: string; tanggal?: string; metode?: string }>({})
const sudahDicoba = ref(false)
const bukaKonfirmasi = ref(false)
const menyimpan = ref(false)

const sisaDenda = computed(() => (jadwal.value?.denda?.status === 'BERJALAN' ? jadwal.value.denda.sisa : 0))
const totalTagihan = computed(() => (jadwal.value ? sisaDenda.value + jadwal.value.sisaJasa + jadwal.value.sisaPokokJadwal : 0))
const porsi = computed(() => jadwal.value
  ? alokasiPembayaran(Number(form.nominal) || 0, sisaDenda.value, jadwal.value.sisaJasa, jadwal.value.sisaPokokJadwal)
  : { porsiDenda: 0, porsiJasa: 0, porsiPokok: 0 })

onMounted(async () => {
  await load()
  if (jadwal.value) form.nominal = totalTagihan.value
})

function validasi(): boolean {
  const e: typeof errors.value = {}
  const n = Number(form.nominal)
  if (form.nominal === '' || n <= 0) e.nominal = 'Nominal harus lebih dari Rp0.'
  else if (n > totalTagihan.value) e.nominal = `Nominal melebihi tagihan angsuran ${rupiah(totalTagihan.value)}.`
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
  if (!jadwal.value) return
  menyimpan.value = true
  try {
    const hasil = await bayarAngsuran(pinjamanId, {
      jadwalAngsuranId: jadwal.value.id, nominal: Number(form.nominal), tanggalPembayaran: form.tanggal,
      metode: form.metode, referensi: form.referensi.trim() || undefined,
    })
    bukaKonfirmasi.value = false
    berhasil('Pembayaran tercatat', `${hasil.pembayaran.id} · status pinjaman ${hasil.statusPinjaman.toLowerCase()}.`)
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
  <PageHeader title="Bayar Angsuran" :back="kembaliKe"
              :subtitle="jadwal ? `${pinjamanId} · angsuran ke-${jadwal.nomorAngsuran} · jatuh tempo ${tanggal(jadwal.tanggalJatuhTempo)}` : pinjamanId || undefined"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pinjaman', to: '/pinjaman' },
                        ...(pinjamanId ? [{ label: pinjamanId, to: kembaliKe }] : []), { label: 'Bayar Angsuran' }]">
    <template v-if="jadwal" #badge><StatusBadge :code="jadwal.status" /></template>
  </PageHeader>

  <DetailSkeleton v-if="loading && !semuaJadwal" />
  <div v-else-if="error" class="ds-card"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="load" /></div>
  <div v-else-if="!pinjamanId || !jadwal" class="ds-card">
    <EmptyState :title="pinjamanId ? 'Tidak ada angsuran yang perlu dibayar' : 'Pinjaman belum dipilih'"
                :desc="pinjamanId ? 'Semua angsuran pada pinjaman ini sudah lunas.' : 'Buka form ini dari halaman detail pinjaman.'">
      <RouterLink :to="kembaliKe" class="ds-btn ds-btn--secondary ds-btn--sm">{{ pinjamanId ? 'Kembali ke Pinjaman' : 'Lihat Daftar Pinjaman' }}</RouterLink>
    </EmptyState>
  </div>

  <div v-else class="kd2-g kd2-g-main">
    <form class="ds-card" novalidate @submit.prevent="lanjut">
      <div class="ds-card__body">
        <div class="ds-form-grid">
          <FormField label="Nominal dibayar" required :error="errors.nominal"
                     hint="Boleh dibayar sebagian. Pembagian otomatis: denda, lalu jasa, lalu pokok.">
            <template #default="{ id }"><RupiahInput :id="id" v-model="form.nominal" /></template>
            <template #rule><div class="ds-rule"><span>Total tagihan angsuran</span><b>{{ rupiah(totalTagihan) }}</b></div></template>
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

    <aside class="ds-summary kd2-sticky" aria-live="polite">
      <span class="ds-overline ds-text-muted">Ringkasan · angsuran ke-{{ jadwal.nomorAngsuran }}</span>
      <div class="ds-stat__value ds-stat__value--live" style="margin: 6px 0">{{ rupiah(Number(form.nominal) || 0) }}</div>
      <div class="ds-caption">{{ form.metode || 'Metode belum dipilih' }}</div>
      <dl class="ds-dl ds-dl--total kd2-mt-4">
        <div><dt>Ke denda</dt><dd>{{ rupiah(porsi.porsiDenda) }}<small>sisa denda {{ rupiah(sisaDenda) }}<template v-if="jadwal.denda"> · {{ jadwal.denda.hariTerlambat }} hari</template></small></dd></div>
        <div><dt>Ke jasa</dt><dd>{{ rupiah(porsi.porsiJasa) }}<small>sisa jasa {{ rupiah(jadwal.sisaJasa) }}</small></dd></div>
        <div><dt>Ke pokok</dt><dd>{{ rupiah(porsi.porsiPokok) }}<small>sisa pokok {{ rupiah(jadwal.sisaPokokJadwal) }}</small></dd></div>
        <div><dt>Sisa tagihan setelahnya</dt><dd>{{ rupiah(Math.max(0, totalTagihan - (Number(form.nominal) || 0))) }}</dd></div>
      </dl>
    </aside>
  </div>

  <ConfirmDialog v-model:open="bukaKonfirmasi" title="Catat pembayaran angsuran?" confirm-label="Ya, Catat Pembayaran" :loading="menyimpan"
                 :message="jadwal ? `${rupiah(Number(form.nominal))} via ${form.metode} untuk angsuran ke-${jadwal.nomorAngsuran} pinjaman ${pinjamanId}: denda ${rupiah(porsi.porsiDenda)}, jasa ${rupiah(porsi.porsiJasa)}, pokok ${rupiah(porsi.porsiPokok)}.` : ''"
                 @confirm="kirim" />
</template>
