<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import RupiahInput from '../components/RupiahInput.vue'
import type { AppError } from '@/services/http'
import { rupiah } from '@/utils/format'
import { berikanPlafon, getDaftarAnggota, getDetailPlafon, ubahLimitPlafon, type Anggota, type Plafon } from '../api'
import { berhasil, fokusFieldSalah } from '../composables'

// PBI-FE-KD2-03/04 Berikan & Ubah Plafon (template: form tambah/ubah, satu komponen untuk keduanya)
const route = useRoute()
const router = useRouter()
const plafonId = typeof route.params.id === 'string' ? route.params.id : null
const modeUbah = plafonId !== null
const kembaliKe = modeUbah ? `/plafon-pinjaman/${plafonId}` : '/plafon-pinjaman'

const anggotaList = ref<Anggota[]>([])
const plafon = ref<Plafon | null>(null)
const anggotaId = ref(typeof route.query.anggotaId === 'string' ? route.query.anggotaId : '')
const limit = ref<number | ''>('')
const errors = ref<{ anggota?: string; limit?: string }>({})
const infoBatas = ref('')
const menyimpan = ref(false)
const sudahDicoba = ref(false)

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
  const e: typeof errors.value = {}
  if (!modeUbah && !anggotaId.value) e.anggota = 'Pilih anggota.'
  if (limit.value === '' || limit.value <= 0) e.limit = 'Limit plafon harus lebih dari Rp0.'
  else if (modeUbah && plafon.value && limit.value < plafon.value.plafonTerpakai)
    e.limit = `Limit tidak boleh kurang dari plafon terpakai (${rupiah(plafon.value.plafonTerpakai)}).`
  errors.value = e
  return Object.keys(e).length === 0
}
// Setelah percobaan simpan pertama, validasi ulang setiap isian berubah
watch([anggotaId, limit], () => { if (sudahDicoba.value) validasi() })

async function simpan(): Promise<void> {
  sudahDicoba.value = true
  if (!validasi()) { fokusFieldSalah(); return }
  if (menyimpan.value) return
  menyimpan.value = true
  infoBatas.value = ''
  try {
    const hasil = modeUbah
      ? await ubahLimitPlafon(plafonId!, Number(limit.value))
      : await berikanPlafon({ anggotaId: anggotaId.value, limitPlafon: Number(limit.value) })
    berhasil(modeUbah ? 'Limit plafon berhasil diperbarui.' : 'Plafon berhasil diberikan.')
    await router.push(`/plafon-pinjaman/${hasil.id}`)
  } catch (e) {
    const pesan = (e as Partial<AppError>)?.pesan ?? 'Terjadi kesalahan.'
    if (pesan.includes('batas maksimum')) infoBatas.value = pesan
  } finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <PageHeader :title="modeUbah ? 'Ubah Limit Plafon' : 'Berikan Plafon'" :back="kembaliKe"
              :subtitle="modeUbah ? 'Limit baru berlaku untuk pengajuan berikutnya.' : 'Plafon menjadi batas maksimum pinjaman anggota.'"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Plafon Pinjaman', to: '/plafon-pinjaman' },
                        ...(modeUbah ? [{ label: plafonId!, to: kembaliKe }, { label: 'Ubah' }] : [{ label: 'Berikan' }])]" />

  <form class="ds-card" novalidate @submit.prevent="simpan">
    <div class="ds-card__body">
      <div class="kd2-g kd2-g-main" style="gap: var(--mb-space-6)">
        <div class="ds-form-grid">
          <FormField v-if="!modeUbah" label="Anggota" required full :error="errors.anggota"
                     hint="Hanya anggota berstatus Aktif. Anggota yang sudah punya plafon tidak dapat dipilih.">
            <template #default="{ id }">
              <select :id="id" v-model="anggotaId" class="ds-select">
                <option value="">Pilih anggota</option>
                <option v-for="a in anggotaList" :key="a.id" :value="a.id" :disabled="a.plafon !== null">
                  {{ a.nama ?? a.id }} · {{ a.nomorAnggota ?? a.id }}{{ a.plafon ? ' (sudah punya plafon)' : '' }}
                </option>
              </select>
            </template>
          </FormField>
          <FormField v-else label="Anggota" full>
            <template #default="{ id }">
              <input :id="id" class="ds-input" readonly
                     :value="plafon ? `${plafon.anggota.nama ?? plafon.anggota.id} · ${plafon.anggota.nomorAnggota ?? plafon.anggota.id}` : 'Memuat...'" />
            </template>
          </FormField>

          <FormField label="Limit plafon" required full :error="errors.limit">
            <template #default="{ id }"><RupiahInput :id="id" v-model="limit" placeholder="Contoh: 5.000.000" /></template>
            <template v-if="modeUbah && plafon" #rule>
              <div class="ds-rule"><span>Plafon terpakai saat ini (batas bawah)</span><b>{{ rupiah(plafon.plafonTerpakai) }}</b></div>
            </template>
            <template v-else-if="anggotaTerpilih" #rule>
              <div class="ds-rule"><span>Batas maksimum</span><b>Kelipatan total simpanan anggota</b></div>
            </template>
          </FormField>

          <div v-if="infoBatas" class="ds-alert ds-alert--warning is-full">
            <AppIcon name="warning" />
            <div><div class="ds-alert__title">Limit melebihi batas</div>{{ infoBatas }}</div>
          </div>
        </div>

        <aside class="ds-summary kd2-sticky">
          <span class="ds-overline ds-text-muted">Aturan plafon</span>
          <ul class="ds-body ds-text-secondary kd2-rules">
            <li>Satu anggota hanya punya satu plafon yang berlaku.</li>
            <li>Hanya untuk anggota berstatus Aktif di layanan Keanggotaan.</li>
            <li>Limit maksimum adalah kelipatan total simpanan anggota sesuai konfigurasi koperasi. Bila terlewati, angka batas pastinya ditampilkan.</li>
            <li>Saat diubah, limit tidak boleh di bawah plafon yang sudah terpakai.</li>
          </ul>
        </aside>
      </div>

      <div class="ds-form-actions">
        <RouterLink :to="kembaliKe" class="ds-btn ds-btn--secondary">Batal</RouterLink>
        <button type="submit" class="ds-btn ds-btn--primary" :aria-busy="menyimpan">{{ modeUbah ? 'Simpan Perubahan' : 'Berikan Plafon' }}</button>
      </div>
    </div>
  </form>
</template>
