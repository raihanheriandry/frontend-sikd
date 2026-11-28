<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import FormField from '../components/FormField.vue'
import RupiahInput from '../components/RupiahInput.vue'
import { getSkema, tambahSkema, ubahSkema } from '../api'
import { berhasil, fokusFieldSalah } from '../composables'

// PBI-FE-KD2-14 Form Tambah/Ubah Skema Jasa (template: form tambah/ubah). Jasa diisi dalam basis poin (100 = 1%)
const route = useRoute()
const router = useRouter()
const id = typeof route.params.id === 'string' ? route.params.id : null

const form = reactive({ nama: '', tenorMin: '' as number | '', tenorMax: '' as number | '', jasaBasisPoin: '' as number | '', dendaPerHari: '' as number | '' })
const errors = ref<Record<string, string>>({})
const menyimpan = ref(false)
const sudahDicoba = ref(false)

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
  if (!form.nama.trim()) e.nama = 'Nama skema wajib diisi.'
  if (form.tenorMin === '' || !Number.isInteger(min) || min < 1 || min > 12) e.tenorMin = 'Tenor minimum 1 sampai 12 bulan.'
  if (form.tenorMax === '' || !Number.isInteger(max) || max < 1 || max > 12) e.tenorMax = 'Tenor maksimum 1 sampai 12 bulan.'
  else if (!e.tenorMin && min > max) e.tenorMax = 'Tenor maksimum tidak boleh lebih kecil dari tenor minimum.'
  if (form.jasaBasisPoin === '' || !Number.isInteger(bp) || bp < 0 || bp > 500) e.jasaBasisPoin = 'Basis poin 0 sampai 500.'
  if (form.dendaPerHari === '' || Number(form.dendaPerHari) < 0) e.dendaPerHari = 'Denda per hari wajib diisi, minimal Rp0.'
  errors.value = e
  return Object.keys(e).length === 0
}
watch(form, () => { if (sudahDicoba.value) validasi() })

async function simpan(): Promise<void> {
  sudahDicoba.value = true
  if (!validasi()) { fokusFieldSalah(); return }
  if (menyimpan.value) return
  menyimpan.value = true
  const body = { nama: form.nama.trim(), tenorMin: Number(form.tenorMin), tenorMax: Number(form.tenorMax),
    jasaBasisPoin: Number(form.jasaBasisPoin), dendaPerHari: Number(form.dendaPerHari) }
  try {
    if (id) await ubahSkema(id, body)
    else await tambahSkema(body)
    berhasil(id ? 'Skema jasa diperbarui' : 'Skema jasa ditambahkan', `${body.nama} · ${body.tenorMin}–${body.tenorMax} bulan.`)
    await router.push('/skema-jasa')
  } catch {
    // pop-up error sudah tampil oleh services/http.ts; isian form tetap
  } finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <PageHeader :title="id ? 'Ubah Skema Jasa' : 'Tambah Skema Jasa'" back="/skema-jasa"
              :subtitle="id ? `${id} · perubahan berlaku untuk pinjaman yang disetujui setelahnya` : 'Skema baru langsung aktif untuk rentang tenornya.'"
              :crumbs="[{ label: 'Simpan Pinjam' }, { label: 'Skema Jasa', to: '/skema-jasa' }, { label: id ? 'Ubah' : 'Tambah' }]" />

  <form class="ds-card" novalidate @submit.prevent="simpan">
    <div class="ds-card__body">
      <div class="kd2-g kd2-g-main" style="gap: var(--mb-space-6)">
        <div class="ds-form-grid">
          <FormField label="Nama skema" required full :error="errors.nama">
            <template #default="{ id: fid }"><input :id="fid" v-model="form.nama" class="ds-input" maxlength="100" placeholder="Contoh: Pinjaman Jangka Pendek" /></template>
          </FormField>
          <FormField label="Tenor minimum" required :error="errors.tenorMin">
            <template #default="{ id: fid }">
              <div class="ds-input-group">
                <input :id="fid" v-model.number="form.tenorMin" type="number" min="1" max="12" class="ds-input" inputmode="numeric" />
                <span class="ds-input-group__addon">bulan</span>
              </div>
            </template>
          </FormField>
          <FormField label="Tenor maksimum" required :error="errors.tenorMax">
            <template #default="{ id: fid }">
              <div class="ds-input-group">
                <input :id="fid" v-model.number="form.tenorMax" type="number" min="1" max="12" class="ds-input" inputmode="numeric" />
                <span class="ds-input-group__addon">bulan</span>
              </div>
            </template>
          </FormField>
          <FormField label="Jasa per bulan" required :error="errors.jasaBasisPoin" hint="Dalam basis poin: 100 basis poin = 1% per bulan.">
            <template #default="{ id: fid }">
              <div class="ds-input-group">
                <input :id="fid" v-model.number="form.jasaBasisPoin" type="number" min="0" max="500" class="ds-input" inputmode="numeric" />
                <span class="ds-input-group__addon">bp</span>
              </div>
            </template>
            <template #rule><div class="ds-rule"><span>Setara</span><b>{{ persen }} per bulan</b></div></template>
          </FormField>
          <FormField label="Denda per hari" required :error="errors.dendaPerHari" hint="Dikenakan per hari keterlambatan untuk setiap angsuran.">
            <template #default="{ id: fid }"><RupiahInput :id="fid" v-model="form.dendaPerHari" placeholder="Contoh: 5.000" /></template>
          </FormField>
        </div>

        <aside class="ds-summary kd2-sticky">
          <span class="ds-overline ds-text-muted">Aturan skema jasa</span>
          <ul class="ds-body ds-text-secondary kd2-rules">
            <li>Tenor pinjaman 1 sampai 12 bulan.</li>
            <li>Rentang tenor antar skema aktif tidak boleh tumpang tindih.</li>
            <li>Jasa 0 sampai 500 basis poin (0% sampai 5%) per bulan.</li>
            <li>Pinjaman yang sudah disetujui tetap memakai skema saat disetujui.</li>
          </ul>
        </aside>
      </div>

      <div class="ds-form-actions">
        <RouterLink to="/skema-jasa" class="ds-btn ds-btn--secondary">Batal</RouterLink>
        <button type="submit" class="ds-btn ds-btn--primary" :aria-busy="menyimpan">{{ id ? 'Simpan Perubahan' : 'Simpan Skema' }}</button>
      </div>
    </div>
  </form>
</template>
