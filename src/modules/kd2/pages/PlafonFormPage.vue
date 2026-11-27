<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import type { AppError } from '@/services/http'
import { rupiah } from '@/utils/format'
import { berikanPlafon, getDaftarAnggota, getDetailPlafon, ubahLimitPlafon, type Anggota, type Plafon } from '../api'
import { berhasil } from '../composables'


const route = useRoute()
const router = useRouter()
const plafonId = typeof route.params.id === 'string' ? route.params.id : null
const modeUbah = plafonId !== null

const anggotaList = ref<Anggota[]>([])
const plafon = ref<Plafon | null>(null)
const anggotaId = ref(typeof route.query.anggotaId === 'string' ? route.query.anggotaId : '')
const limit = ref<number | ''>('')
const errors = ref<{ anggota?: string; limit?: string }>({})
const infoBatas = ref('')
const menyimpan = ref(false)

const anggotaTerpilih = computed(() => anggotaList.value.find((a) => a.id === anggotaId.value) ?? null)

onMounted(async () => {
  try {
    if (modeUbah) {
      const detail = await getDetailPlafon(plafonId!)
      plafon.value = detail.plafon
      limit.value = detail.plafon.limitPlafon
    } else {
      anggotaList.value = await getDaftarAnggota({ aktif: true })
    }
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  }
})

function validasi(): boolean {
  errors.value = {}
  if (!modeUbah && !anggotaId.value) errors.value.anggota = 'Pilih anggota.'
  if (limit.value === '' || Number(limit.value) <= 0) errors.value.limit = 'Limit plafon harus lebih dari Rp0.'
  else if (modeUbah && plafon.value && Number(limit.value) < plafon.value.plafonTerpakai)
    errors.value.limit = `Limit tidak boleh kurang dari plafon terpakai (${rupiah(plafon.value.plafonTerpakai)}).`
  return Object.keys(errors.value).length === 0
}

async function simpan(): Promise<void> {
  if (!validasi()) return
  menyimpan.value = true
  infoBatas.value = ''
  try {
    const hasil = modeUbah
      ? await ubahLimitPlafon(plafonId!, Number(limit.value))
      : await berikanPlafon({ anggotaId: anggotaId.value, limitPlafon: Number(limit.value) })
    berhasil(modeUbah ? 'Limit plafon berhasil diperbarui.' : 'Plafon berhasil diberikan.')
    await router.push(`/plafon-pinjaman/${hasil.id}`)
  } catch (e) {
    const pesan = ((e as Partial<AppError>)?.pesan ?? 'Terjadi kesalahan.')
    if (pesan.includes('batas maksimum')) infoBatas.value = pesan
  } finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <PageHeader :title="modeUbah ? 'Ubah Limit Plafon' : 'Berikan Plafon Pinjaman'" :subtitle="plafonId ?? undefined"
              :back="modeUbah ? `/plafon-pinjaman/${plafonId}` : '/plafon-pinjaman'" />
  <form class="ds-card ds-card__body kd2-form" novalidate @submit.prevent="simpan">
    <FormField v-if="!modeUbah" label="Anggota" required :error="errors.anggota"
               hint="Hanya anggota berstatus AKTIF. Anggota yang sudah punya plafon tidak dapat dipilih.">
      <select v-model="anggotaId" class="ds-select">
        <option value="">Pilih anggota</option>
        <option v-for="a in anggotaList" :key="a.id" :value="a.id" :disabled="a.plafon !== null">
          {{ a.nama ?? a.id }} ({{ a.nomorAnggota ?? a.id }}){{ a.plafon ? ' - sudah punya plafon' : '' }}
        </option>
      </select>
    </FormField>
    <div v-else-if="plafon" class="kd2-info">
      Anggota: <strong>{{ plafon.anggota.nama ?? plafon.anggota.id }}</strong>.
      Plafon terpakai saat ini {{ rupiah(plafon.plafonTerpakai) }}.
    </div>
    <p v-if="anggotaTerpilih" class="kd2-info">
      Batas maksimum limit adalah kelipatan total simpanan anggota di layanan Keanggotaan (bawaan 3 kali). Bila limit melebihi batas, angka batasnya ditampilkan di bawah.
    </p>
    <FormField label="Limit Plafon (Rp)" required :error="errors.limit">
      <input v-model.number="limit" type="number" min="1" class="ds-input" />
    </FormField>
    <p v-if="infoBatas" class="ds-alert ds-alert--warning">{{ infoBatas }}</p>
    <div class="kd2-form-actions">
      <button type="submit" class="ds-btn ds-btn--primary" :disabled="menyimpan">{{ menyimpan ? 'Menyimpan...' : 'Simpan' }}</button>
      <RouterLink :to="modeUbah ? `/plafon-pinjaman/${plafonId}` : '/plafon-pinjaman'" class="ds-btn ds-btn--secondary">Batal</RouterLink>
    </div>
  </form>
</template>
