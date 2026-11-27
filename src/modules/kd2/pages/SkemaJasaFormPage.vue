<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import { getSkema, tambahSkema, ubahSkema } from '../api'
import { berhasil } from '../composables'

// PBI-FE-KD2-14 Form Tambah/Ubah Skema Jasa. Jasa diisi dalam basis poin (100 = 1%)
const route = useRoute()
const router = useRouter()
const id = typeof route.params.id === 'string' ? route.params.id : null

const form = reactive({ nama: '', tenorMin: '' as number | '', tenorMax: '' as number | '', jasaBasisPoin: '' as number | '', dendaPerHari: '' as number | '' })
const errors = ref<Record<string, string>>({})
const menyimpan = ref(false)

const persen = computed(() => {
  const bp = Number(form.jasaBasisPoin)
  return form.jasaBasisPoin === '' || !Number.isInteger(bp) ? '-' : `${Math.floor(bp / 100)},${String(bp % 100).padStart(2, '0')}%`
})

onMounted(async () => {
  if (!id) return
  try {
    const s = await getSkema(id)
    Object.assign(form, { nama: s.nama, tenorMin: s.tenorMin, tenorMax: s.tenorMax, jasaBasisPoin: s.jasaBasisPoin, dendaPerHari: s.dendaPerHari })
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  }
})

function validasi(): boolean {
  const e: Record<string, string> = {}
  const min = Number(form.tenorMin)
  const max = Number(form.tenorMax)
  const bp = Number(form.jasaBasisPoin)
  if (!form.nama.trim()) e.nama = 'Nama wajib diisi.'
  if (form.tenorMin === '' || !Number.isInteger(min) || min < 1 || min > 12) e.tenorMin = 'Tenor minimum 1 sampai 12.'
  if (form.tenorMax === '' || !Number.isInteger(max) || max < 1 || max > 12) e.tenorMax = 'Tenor maksimum 1 sampai 12.'
  else if (!e.tenorMin && min > max) e.tenorMax = 'Tenor maksimum tidak boleh lebih kecil dari tenor minimum.'
  if (form.jasaBasisPoin === '' || !Number.isInteger(bp) || bp < 0 || bp > 500) e.jasaBasisPoin = 'Basis poin 0 sampai 500.'
  if (form.dendaPerHari === '' || Number(form.dendaPerHari) < 0) e.dendaPerHari = 'Denda per hari minimal Rp0.'
  errors.value = e
  return Object.keys(e).length === 0
}

async function simpan(): Promise<void> {
  if (!validasi()) return
  menyimpan.value = true
  const body = { nama: form.nama.trim(), tenorMin: Number(form.tenorMin), tenorMax: Number(form.tenorMax),
    jasaBasisPoin: Number(form.jasaBasisPoin), dendaPerHari: Number(form.dendaPerHari) }
  try {
    if (id) await ubahSkema(id, body)
    else await tambahSkema(body)
    berhasil(id ? 'Skema jasa berhasil diperbarui.' : 'Skema jasa berhasil ditambahkan.')
    await router.push('/skema-jasa')
  } catch {
    // pesan error sudah tampil sebagai pop-up oleh services/http.ts
  } finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <PageHeader :title="id ? 'Ubah Skema Jasa' : 'Tambah Skema Jasa'" :subtitle="id ?? undefined" back="/skema-jasa" />
  <form class="ds-card ds-card__body kd2-form" novalidate @submit.prevent="simpan">
    <FormField label="Nama Skema" required :error="errors.nama"><input v-model="form.nama" class="ds-input" /></FormField>
    <div class="kd2-grid">
      <FormField label="Tenor Minimum (bulan)" required :error="errors.tenorMin"><input v-model.number="form.tenorMin" type="number" min="1" max="12" class="ds-input" /></FormField>
      <FormField label="Tenor Maksimum (bulan)" required :error="errors.tenorMax"><input v-model.number="form.tenorMax" type="number" min="1" max="12" class="ds-input" /></FormField>
    </div>
    <FormField label="Jasa per Bulan (basis poin)" required :error="errors.jasaBasisPoin" :hint="`100 basis poin = 1%. Nilai saat ini: ${persen} per bulan.`">
      <input v-model.number="form.jasaBasisPoin" type="number" min="0" max="500" class="ds-input" />
    </FormField>
    <FormField label="Denda per Hari (Rp)" required :error="errors.dendaPerHari"><input v-model.number="form.dendaPerHari" type="number" min="0" class="ds-input" /></FormField>
    <div class="kd2-form-actions">
      <button type="submit" class="ds-btn ds-btn--primary" :disabled="menyimpan">{{ menyimpan ? 'Menyimpan...' : 'Simpan' }}</button>
      <RouterLink to="/skema-jasa" class="ds-btn ds-btn--secondary">Batal</RouterLink>
    </div>
  </form>
</template>
