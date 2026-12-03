<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { useAccess } from '@/composables/useAccess'
import {
  getDaftarGerai, getDaftarProduk, getPersediaanGerai, createMutasiStok,
  type GeraiItem, type ProdukItem, type PersediaanItem,
} from '@/modules/kd3/api'

const router = useRouter()
const { isScoped } = useAccess()

const gerai = ref<GeraiItem[]>([])
const produk = ref<ProdukItem[]>([])
const saldo = ref<PersediaanItem | null>(null)

const jenis = ref<'MASUK' | 'KELUAR' | 'PENYESUAIAN'>('MASUK')
const geraiId = ref('')
const produkId = ref('')
const jumlah = ref<number | null>(null)
const stokFisikAktual = ref<number | null>(null)
const keterangan = ref('')
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const success = ref('')

const produkTersedia = computed(() =>
  jenis.value === 'MASUK'
    ? produk.value.filter(p => p.statusAktif === true)
    : produk.value,
)
const geraiTersedia = computed(() =>
  jenis.value === 'MASUK'
    ? gerai.value.filter(g => g.statusAktif === true)
    : gerai.value,
)
const saldoSaatIni = computed(() => saldo.value?.jumlah ?? 0)
const keteranganWajib = computed(() => jenis.value !== 'MASUK')

watch(jenis, () => {
  produkId.value = ''
  saldo.value = null
  jumlah.value = null
  stokFisikAktual.value = null
  keterangan.value = ''
  error.value = ''
})
watch([geraiId, produkId], async ([g, p]) => {
  saldo.value = null
  if (!g || !p) return
  try {
    const list = await getPersediaanGerai({ geraiId: g, produkId: p })
    saldo.value = list[0] ?? null
  } catch {
    saldo.value = null
  }
})

async function loadOptions() {
  loading.value = true
  error.value = ''
  try {
    const [g, p] = await Promise.all([
      getDaftarGerai(),
      getDaftarProduk(),
    ])
    gerai.value = g
    produk.value = p
    if (isScoped.value && g.length > 0 && g[0]) geraiId.value = g[0].id
  } catch {
    error.value = 'Data gerai atau produk belum dapat dimuat. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

async function submit() {
  error.value = ''
  success.value = ''
  if (!geraiId.value || !produkId.value) {
    error.value = 'Gerai dan produk wajib dipilih.'
    return
  }
  if (jenis.value === 'PENYESUAIAN') {
    if (stokFisikAktual.value === null || stokFisikAktual.value < 0) {
      error.value = 'Masukkan stok fisik aktual dengan nilai minimal 0.'
      return
    }
    if (!keterangan.value.trim()) {
      error.value = 'Keterangan wajib diisi untuk penyesuaian.'
      return
    }
  } else {
    if (jumlah.value === null || jumlah.value <= 0) {
      error.value = 'Jumlah mutasi harus lebih dari 0.'
      return
    }
    if (jenis.value === 'KELUAR' && !keterangan.value.trim()) {
      error.value = 'Keterangan wajib diisi untuk mutasi keluar.'
      return
    }
    if (jenis.value === 'KELUAR' && jumlah.value > saldoSaatIni.value) {
      error.value = 'Jumlah keluar melebihi saldo stok saat ini.'
      return
    }
  }

  saving.value = true
  try {
    await createMutasiStok({
      jenis: jenis.value,
      geraiId: geraiId.value,
      produkId: produkId.value,
      ...(jenis.value === 'PENYESUAIAN'
        ? { stokFisikAktual: stokFisikAktual.value! }
        : { jumlah: jumlah.value! }),
      keterangan: keterangan.value.trim() || undefined,
    })
    success.value = 'Mutasi stok berhasil dicatat.'
    await router.push('/mutasi-stok')
  } catch {
    error.value = 'Mutasi stok gagal disimpan. Periksa kembali isian dan koneksi backend.'
  } finally {
    saving.value = false
  }
}

onMounted(loadOptions)
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd3" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li>Mutasi Stok</li><li aria-current="page">Catat Mutasi</li></ol>
          <h1 class="ds-h1">Catat Mutasi Stok</h1>
          <p class="ds-page-header__desc">Catat perubahan stok produk pada gerai.</p>
        </div>
      </div>
    </header>

    <section class="ds-card">
      <form class="ds-form" @submit.prevent="submit">
        <div class="ds-field">
          <label class="ds-field__label" for="jenis-mutasi">Jenis Mutasi</label>
          <select id="jenis-mutasi" v-model="jenis" class="ds-select">
            <option value="MASUK">Masuk</option>
            <option value="KELUAR">Keluar</option>
            <option value="PENYESUAIAN">Penyesuaian</option>
          </select>
        </div>

        <div class="ds-field">
          <label class="ds-field__label" for="gerai-mutasi">Gerai</label>
          <select id="gerai-mutasi" v-model="geraiId" class="ds-select" required :disabled="isScoped || loading">
            <option value="">Pilih gerai</option>
            <option v-for="g in geraiTersedia" :key="g.id" :value="g.id">
              {{ g.kodeGerai }} â€” {{ g.nama }}
            </option>
          </select>
        </div>

        <div class="ds-field">
          <label class="ds-field__label" for="produk-mutasi">Produk</label>
          <select id="produk-mutasi" v-model="produkId" class="ds-select" required :disabled="loading">
            <option value="">Pilih produk</option>
            <option v-for="p in produkTersedia" :key="p.id" :value="p.id">
              {{ p.kodeProduk }} â€” {{ p.nama }}
            </option>
          </select>
        </div>

        <div v-if="geraiId && produkId" class="ds-card">
          <span class="ds-field__label">Saldo stok saat ini</span>
          <strong class="ds-h2">{{ saldoSaatIni }}</strong>
        </div>

        <div v-if="jenis !== 'PENYESUAIAN'" class="ds-field">
          <label class="ds-field__label" for="jumlah-mutasi">Jumlah</label>
          <input id="jumlah-mutasi" v-model.number="jumlah" class="ds-input" type="number" min="1" step="1" required />
        </div>

        <div v-else class="ds-field">
          <label class="ds-field__label" for="stok-fisik">Stok Fisik Aktual</label>
          <input id="stok-fisik" v-model.number="stokFisikAktual" class="ds-input" type="number" min="0" step="1" required />
          <small class="ds-body">Masukkan jumlah stok hasil perhitungan fisik.</small>
        </div>

        <div class="ds-field">
          <label class="ds-field__label" for="keterangan-mutasi">
            Keterangan <span v-if="keteranganWajib">*</span>
          </label>
          <textarea id="keterangan-mutasi" v-model="keterangan" class="ds-input" rows="3"
            :required="keteranganWajib" placeholder="Tuliskan alasan atau keterangan mutasi." />
        </div>

        <div v-if="error" class="ds-empty ds-empty--error" role="alert">{{ error }}</div>
        <div v-if="success" class="ds-empty" role="status">{{ success }}</div>

        <div class="ds-table-actions">
          <button class="ds-btn ds-btn--secondary" type="button" @click="router.back()">Kembali</button>
          <button class="ds-btn ds-btn--primary" type="submit" :disabled="saving || loading">
            {{ saving ? 'Menyimpan...' : 'Simpan Mutasi' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>