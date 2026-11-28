<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import RupiahInput from '../components/RupiahInput.vue'
import { useAuthStore } from '@/stores/auth'
import type { AppError } from '@/services/http'
import { rupiah, tanggal } from '@/utils/format'
import { ajukanPinjaman, getDaftarPlafon, getSimulasi, type Plafon, type Simulasi } from '../api'
import { berhasil, fokusFieldSalah } from '../composables'

// PBI-FE-KD2-07 Form Pengajuan Pinjaman + Simulasi (template: form dengan ringkasan menempel)
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const plafonList = ref<Plafon[]>([])
const memuatPlafon = ref(true)
const plafonId = ref(typeof route.query.plafonId === 'string' ? route.query.plafonId : '')
const nominal = ref<number | ''>('')
const tenor = ref<number | ''>('')
const tujuan = ref('')
const errors = ref<{ plafon?: string; nominal?: string; tenor?: string; tujuan?: string }>({})
const menyimpan = ref(false)
const sudahDicoba = ref(false)

const simulasi = ref<Simulasi | null>(null)
const simulasiPesan = ref('')
const menghitung = ref(false)

const plafon = computed(() => plafonList.value.find((p) => p.id === plafonId.value) ?? null)
const angsuranPerBulan = computed(() => simulasi.value?.jadwal[0]?.total ?? 0)

onMounted(async () => {
  try {
    plafonList.value = await getDaftarPlafon({ status: 'AKTIF' })
    if (auth.hasRole('ANGGOTA') && plafonList.value.length > 0 && !plafonId.value) {
      plafonId.value = plafonList.value[0]!.id
    }
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  } finally {
    memuatPlafon.value = false
  }
})

let timer: ReturnType<typeof setTimeout> | undefined
watch([nominal, tenor], () => {
  clearTimeout(timer)
  simulasiPesan.value = ''
  const n = Number(nominal.value)
  const t = Number(tenor.value)
  if (nominal.value === '' || tenor.value === '' || n <= 0 || t < 1 || t > 12) {
    simulasi.value = null
    return
  }
  menghitung.value = true
  timer = setTimeout(async () => {
    try {
      simulasi.value = await getSimulasi(n, t)
    } catch (e) {
      simulasi.value = null
      // http.ts menambahkan kalimat untuk form; panel simulasi cukup menampilkan pesan dari API
      simulasiPesan.value = (e as Partial<AppError>)?.pesan?.replace(/\s*Isian kamu masih tersimpan\.$/, '') ?? 'Terjadi kesalahan.'
    } finally {
      menghitung.value = false
    }
  }, 400)
})

function validasi(): boolean {
  const e: typeof errors.value = {}
  const n = Number(nominal.value)
  const t = Number(tenor.value)
  if (!plafon.value) e.plafon = 'Pilih plafon yang aktif.'
  if (nominal.value === '' || n <= 0) e.nominal = 'Nominal harus lebih dari Rp0.'
  else if (plafon.value && n > plafon.value.sisaPlafon) e.nominal = `Nominal melebihi sisa plafon ${rupiah(plafon.value.sisaPlafon)}.`
  if (tenor.value === '' || !Number.isInteger(t) || t < 1 || t > 12) e.tenor = 'Tenor harus 1 sampai 12 bulan.'
  if (!tujuan.value.trim()) e.tujuan = 'Tujuan wajib diisi.'
  errors.value = e
  return Object.keys(e).length === 0
}
watch([plafonId, nominal, tenor, tujuan], () => { if (sudahDicoba.value) validasi() })

async function kirim(): Promise<void> {
  sudahDicoba.value = true
  if (!validasi()) { fokusFieldSalah(); return }
  if (menyimpan.value) return
  menyimpan.value = true
  try {
    const hasil = await ajukanPinjaman({ plafonId: plafonId.value, nominalDiajukan: Number(nominal.value),
      tenorBulan: Number(tenor.value), tujuan: tujuan.value.trim() })
    berhasil('Pengajuan terkirim', 'Menunggu keputusan pengurus.')
    await router.push(`/pengajuan/${hasil.id}`)
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts; isian tidak hilang
  } finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <PageHeader title="Ajukan Pinjaman" subtitle="Simulasi angsuran tampil otomatis sebelum pengajuan dikirim." back="/pengajuan"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Pengajuan', to: '/pengajuan' }, { label: 'Ajukan' }]" />

  <form class="ds-card" novalidate @submit.prevent="kirim">
    <div class="ds-card__body">
      <div class="kd2-g kd2-g-main" style="gap: var(--mb-space-6)">
        <div class="ds-form-grid">
          <FormField label="Plafon" required full :error="errors.plafon">
            <template #default="{ id }">
              <select :id="id" v-model="plafonId" class="ds-select" :disabled="auth.hasRole('ANGGOTA') && plafonList.length <= 1">
                <option value="">{{ memuatPlafon ? 'Memuat plafon...' : 'Pilih plafon' }}</option>
                <option v-for="p in plafonList" :key="p.id" :value="p.id">
                  {{ p.id }} · {{ p.anggota.nama ?? p.anggota.id }} (sisa {{ rupiah(p.sisaPlafon) }})
                </option>
              </select>
            </template>
            <template v-if="plafon" #rule>
              <div class="ds-rule"><span>Sisa plafon tersedia</span><b>{{ rupiah(plafon.sisaPlafon) }}</b></div>
            </template>
          </FormField>
          <div v-if="!memuatPlafon && plafonList.length === 0" class="ds-alert ds-alert--warning is-full">
            <AppIcon name="warning" />
            <div><div class="ds-alert__title">Belum ada plafon aktif</div>Pengajuan hanya bisa dibuat dari plafon berstatus Aktif.</div>
          </div>

          <FormField label="Nominal pinjaman" required :error="errors.nominal"
                     :hint="plafon ? `Maksimal ${rupiah(plafon.sisaPlafon)}` : undefined">
            <template #default="{ id }"><RupiahInput :id="id" v-model="nominal" placeholder="Contoh: 3.000.000" /></template>
          </FormField>
          <FormField label="Tenor" required :error="errors.tenor" hint="1 sampai 12 bulan. Skema jasa mengikuti tenor.">
            <template #default="{ id }">
              <div class="ds-input-group">
                <input :id="id" v-model.number="tenor" type="number" min="1" max="12" inputmode="numeric" class="ds-input" />
                <span class="ds-input-group__addon">bulan</span>
              </div>
            </template>
          </FormField>
          <FormField label="Tujuan pinjaman" required full :error="errors.tujuan">
            <template #default="{ id }">
              <textarea :id="id" v-model="tujuan" class="ds-textarea" maxlength="255" placeholder="Contoh: modal usaha warung" />
            </template>
          </FormField>
        </div>

        <aside class="ds-summary kd2-sticky" aria-live="polite">
          <span class="ds-overline ds-text-muted">Simulasi angsuran</span>
          <template v-if="simulasi">
            <div class="ds-stat__value ds-stat__value--live" style="margin: 6px 0" :style="{ opacity: menghitung ? 0.5 : 1 }">
              {{ rupiah(angsuranPerBulan) }}
            </div>
            <div class="ds-caption">per bulan · {{ simulasi.tenorBulan }} bulan · jasa {{ simulasi.skemaJasa.jasaPersen }}% per bulan ({{ simulasi.skemaJasa.nama }})</div>
            <dl class="ds-dl ds-dl--total kd2-mt-4">
              <div><dt>Total pokok</dt><dd>{{ rupiah(simulasi.totalPokok) }}</dd></div>
              <div><dt>Total jasa</dt><dd>{{ rupiah(simulasi.totalJasa) }}</dd></div>
              <div><dt>Total bayar</dt><dd>{{ rupiah(simulasi.totalBayar) }}</dd></div>
            </dl>
          </template>
          <div v-else-if="simulasiPesan" class="ds-alert ds-alert--warning kd2-mt-4"><AppIcon name="warning" /><div>{{ simulasiPesan }}</div></div>
          <div v-else-if="menghitung" class="kd2-g" style="margin-top: 10px"><span class="ds-skeleton" style="width: 70%; height: 28px" /><span class="ds-skeleton" style="width: 50%" /></div>
          <p v-else class="ds-body ds-text-secondary" style="margin: 8px 0 0">Isi nominal dan tenor untuk melihat perkiraan angsuran per bulan.</p>
        </aside>
      </div>

      <div class="ds-form-actions">
        <RouterLink to="/pengajuan" class="ds-btn ds-btn--secondary">Batal</RouterLink>
        <button type="submit" class="ds-btn ds-btn--primary" :aria-busy="menyimpan">Kirim Pengajuan</button>
      </div>
    </div>
  </form>

  <div v-if="simulasi" class="ds-card kd2-mt-4">
    <div class="ds-card__head">
      <h3>Perkiraan jadwal angsuran</h3>
      <span class="ds-caption">Tanggal pasti ditetapkan saat pengajuan disetujui</span>
    </div>
    <div class="ds-table-wrap">
      <table class="ds-table">
        <thead><tr><th>Ke</th><th>Perkiraan jatuh tempo</th><th class="is-num">Pokok</th><th class="is-num">Jasa</th><th class="is-num">Total</th></tr></thead>
        <tbody>
          <tr v-for="r in simulasi.jadwal" :key="r.nomorAngsuran">
            <td>{{ r.nomorAngsuran }}</td><td>{{ tanggal(r.tanggalPerkiraan) }}</td>
            <td class="is-num">{{ rupiah(r.pokok) }}</td><td class="is-num">{{ rupiah(r.jasa) }}</td><td class="is-num">{{ rupiah(r.total) }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr><td colspan="2">Total</td><td class="is-num">{{ rupiah(simulasi.totalPokok) }}</td>
            <td class="is-num">{{ rupiah(simulasi.totalJasa) }}</td><td class="is-num">{{ rupiah(simulasi.totalBayar) }}</td></tr>
        </tfoot>
      </table>
    </div>
  </div>
</template>
