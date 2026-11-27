<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import { useAuthStore } from '@/stores/auth'
import type { AppError } from '@/services/http'
import { rupiah, tanggal } from '@/utils/format'
import { ajukanPinjaman, getDaftarPlafon, getSimulasi, type Plafon, type Simulasi } from '../api'
import { berhasil } from '../composables'

// PBI-FE-KD2-07 Form Pengajuan Pinjaman

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const plafonList = ref<Plafon[]>([])
const plafonId = ref(typeof route.query.plafonId === 'string' ? route.query.plafonId : '')
const nominal = ref<number | ''>('')
const tenor = ref<number | ''>('')
const tujuan = ref('')
const errors = ref<{ plafon?: string; nominal?: string; tenor?: string; tujuan?: string }>({})
const menyimpan = ref(false)

const simulasi = ref<Simulasi | null>(null)
const simulasiPesan = ref('')

const plafon = computed(() => plafonList.value.find((p) => p.id === plafonId.value) ?? null)

onMounted(async () => {
  try {
    plafonList.value = await getDaftarPlafon({ status: 'AKTIF' })
    if (auth.hasRole('ANGGOTA') && plafonList.value.length > 0 && !plafonId.value) {
      plafonId.value = plafonList.value[0]!.id
    }
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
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
  timer = setTimeout(async () => {
    try {
      simulasi.value = await getSimulasi(n, t)
    } catch (e) {
      simulasi.value = null
      simulasiPesan.value = ((e as Partial<AppError>)?.pesan ?? 'Terjadi kesalahan.')
    }
  }, 400)
})

function validasi(): boolean {
  const e: typeof errors.value = {}
  const n = Number(nominal.value)
  const t = Number(tenor.value)
  if (!plafon.value) e.plafon = 'Pilih plafon AKTIF.'
  if (nominal.value === '' || n <= 0) e.nominal = 'Nominal harus lebih dari Rp0.'
  else if (plafon.value && n > plafon.value.sisaPlafon) e.nominal = `Nominal melebihi sisa plafon ${rupiah(plafon.value.sisaPlafon)}.`
  if (tenor.value === '' || !Number.isInteger(t) || t < 1 || t > 12) e.tenor = 'Tenor harus 1 sampai 12 bulan.'
  if (!tujuan.value.trim()) e.tujuan = 'Tujuan wajib diisi.'
  errors.value = e
  return Object.keys(e).length === 0
}

async function kirim(): Promise<void> {
  if (!validasi()) return
  menyimpan.value = true
  try {
    const hasil = await ajukanPinjaman({ plafonId: plafonId.value, nominalDiajukan: Number(nominal.value),
      tenorBulan: Number(tenor.value), tujuan: tujuan.value.trim() })
    berhasil('Pengajuan berhasil dikirim dan menunggu keputusan pengurus.')
    await router.push(`/pengajuan/${hasil.id}`)
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  } finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <PageHeader title="Ajukan Pinjaman" back="/pengajuan" />
  <div class="kd2-grid">
    <form class="ds-card ds-card__body" novalidate @submit.prevent="kirim">
      <FormField label="Plafon" required :error="errors.plafon">
        <select v-model="plafonId" class="ds-select" :disabled="auth.hasRole('ANGGOTA') && plafonList.length <= 1">
          <option value="">Pilih plafon</option>
          <option v-for="p in plafonList" :key="p.id" :value="p.id">
            {{ p.id }} - {{ p.anggota.nama ?? p.anggota.id }} (sisa {{ rupiah(p.sisaPlafon) }})
          </option>
        </select>
      </FormField>
      <p v-if="plafonList.length === 0" class="ds-alert ds-alert--warning">Tidak ada plafon AKTIF yang dapat dipakai.</p>
      <p v-if="plafon" class="kd2-info">Sisa plafon: <strong>{{ rupiah(plafon.sisaPlafon) }}</strong></p>
      <FormField label="Nominal (Rp)" required :error="errors.nominal">
        <input v-model.number="nominal" type="number" min="1" class="ds-input" />
      </FormField>
      <FormField label="Tenor (bulan)" required :error="errors.tenor" hint="1 sampai 12 bulan">
        <input v-model.number="tenor" type="number" min="1" max="12" class="ds-input" />
      </FormField>
      <FormField label="Tujuan" required :error="errors.tujuan">
        <textarea v-model="tujuan" rows="3" class="ds-textarea" />
      </FormField>
      <div class="kd2-form-actions">
        <button type="submit" class="ds-btn ds-btn--primary" :disabled="menyimpan">{{ menyimpan ? 'Mengirim...' : 'Kirim Pengajuan' }}</button>
        <RouterLink to="/pengajuan" class="ds-btn ds-btn--secondary">Batal</RouterLink>
      </div>
    </form>

    <div class="ds-card ds-card__body">
      <h2 class="kd2-card-title">Simulasi Angsuran</h2>
      <p v-if="simulasiPesan" class="ds-alert ds-alert--warning">{{ simulasiPesan }}</p>
      <p v-else-if="!simulasi" class="kd2-muted">Isi nominal dan tenor untuk melihat perkiraan jadwal.</p>
      <template v-else>
        <p class="kd2-muted">Skema {{ simulasi.skemaJasa.nama }}: jasa {{ simulasi.skemaJasa.jasaPersen }}% per bulan.</p>
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead><tr><th>Ke</th><th>Perkiraan Jatuh Tempo</th><th class="kd2-right">Pokok</th><th class="kd2-right">Jasa</th><th class="kd2-right">Total</th></tr></thead>
            <tbody>
              <tr v-for="j in simulasi.jadwal" :key="j.nomorAngsuran">
                <td>{{ j.nomorAngsuran }}</td><td>{{ tanggal(j.tanggalPerkiraan) }}</td>
                <td class="kd2-right">{{ rupiah(j.pokok) }}</td><td class="kd2-right">{{ rupiah(j.jasa) }}</td>
                <td class="kd2-right">{{ rupiah(j.total) }}</td>
              </tr>
              <tr><td colspan="2"><strong>Total</strong></td>
                <td class="kd2-right"><strong>{{ rupiah(simulasi.totalPokok) }}</strong></td>
                <td class="kd2-right"><strong>{{ rupiah(simulasi.totalJasa) }}</strong></td>
                <td class="kd2-right"><strong>{{ rupiah(simulasi.totalBayar) }}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </div>
</template>
