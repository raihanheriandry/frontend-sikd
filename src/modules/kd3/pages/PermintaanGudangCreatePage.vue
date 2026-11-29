<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/services/http'
import {
  getDaftarGerai,
  getDaftarProduk,
  ajukanPermintaanGudang,
  type GeraiItem,
  type ProdukItem,
} from '@/modules/kd3/api'

interface Gudang {
  id: string
  nama?: string
  kodeGudang?: string
  statusAktif?: boolean
}

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const gerai = ref<GeraiItem[]>([])
const produk = ref<ProdukItem[]>([])
const gudang = ref<Gudang[]>([])

const geraiId = ref(String(route.query.geraiId || auth.user?.geraiId || ''))
const gudangId = ref('')
const produkId = ref('')
const jumlah = ref(1)
const catatan = ref('')

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const gudangError = ref('')

const isKasir = computed(() => auth.user?.role === 'KASIR')
const geraiTerpilih = computed(() =>
  gerai.value.find(g => g.id === geraiId.value),
)
const produkTerpilih = computed(() =>
  produk.value.find(p => p.id === produkId.value),
)

async function loadOptions() {
  loading.value = true
  error.value = ''
  gudangError.value = ''

  try {
    const [g, p] = await Promise.all([
      getDaftarGerai({ status: true }),
      getDaftarProduk({ status: true }),
    ])

    gerai.value = g.filter(x => x.statusAktif)
    produk.value = p.filter(x => x.statusAktif)

    if (isKasir.value) {
      geraiId.value = auth.user?.geraiId || ''
    }

    // Daftar gudang diambil langsung dari service KD4.
    try {
      const response = await api.kd4.get('/api/gudang')
      const body = response.data?.data ?? response.data
      const data = Array.isArray(body) ? body : body?.content ?? body?.items ?? []
      gudang.value = data.filter((item: Gudang) => item.statusAktif !== false)
    } catch {
      gudangError.value = 'Daftar gudang KD4 belum dapat dimuat. Periksa layanan KD4 atau endpoint daftar gudang.'
    }
  } catch {
    error.value = 'Data gerai atau produk gagal dimuat. Pastikan backend KD3 aktif.'
  } finally {
    loading.value = false
  }
}

async function submit() {
  error.value = ''

  if (!geraiId.value || !gudangId.value || !produkId.value) {
    error.value = 'Gerai, gudang, dan produk wajib dipilih.'
    return
  }

  if (!Number.isInteger(jumlah.value) || jumlah.value <= 0) {
    error.value = 'Jumlah harus berupa bilangan bulat lebih dari 0.'
    return
  }

  saving.value = true
  try {
    await ajukanPermintaanGudang({
      geraiId: geraiId.value,
      gudangId: gudangId.value,
      produkId: produkId.value,
      jumlah: jumlah.value,
      catatan: catatan.value.trim() || undefined,
    })

    await router.push('/permintaan-gudang')
  } catch (e: unknown) {
    const err = e as {
      pesan?: string
      message?: string
      response?: { data?: { message?: string } }
    }
    error.value =
      err.pesan ||
      err.response?.data?.message ||
      err.message ||
      'Permintaan gagal dikirim. Periksa kembali data dan koneksi gudang.'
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
          <svg class="ds-icon3d" viewBox="0 0 64 64">
            <use href="#x3d-kd3" />
          </svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Gerai &amp; Persediaan</li>
            <li><RouterLink to="/permintaan-gudang">Permintaan ke Gudang</RouterLink></li>
            <li aria-current="page">Buat Permintaan</li>
          </ol>
          <h1 class="ds-h1">Buat Permintaan Gudang</h1>
          <p class="ds-page-header__desc">
            Ajukan kebutuhan produk dari gerai kepada gudang.
          </p>
        </div>
      </div>
    </header>

    <div v-if="loading" class="ds-empty">
      <p>Memuat data formulir...</p>
    </div>

    <section v-else class="ds-card">
      <div class="ds-section-heading">
        <h2 class="ds-h3">Informasi Permintaan</h2>
      </div>

      <div class="ds-form">
        <label class="ds-field">
          <span class="ds-field__label">Gerai <span>*</span></span>
          <select v-model="geraiId" class="ds-select" :disabled="isKasir">
            <option value="">Pilih gerai</option>
            <option v-for="g in gerai" :key="g.id" :value="g.id">
              {{ g.kodeGerai }} — {{ g.nama }}
            </option>
          </select>
          <small v-if="isKasir" class="ds-field__hint">
            Gerai terkunci sesuai gerai akun Kasir.
          </small>
        </label>

        <label class="ds-field">
          <span class="ds-field__label">Gudang Tujuan <span>*</span></span>
          <select v-model="gudangId" class="ds-select" :disabled="!gudang.length">
            <option value="">Pilih gudang</option>
            <option v-for="g in gudang" :key="g.id" :value="g.id">
              {{ g.kodeGudang ? g.kodeGudang + ' — ' : '' }}{{ g.nama || g.id }}
            </option>
          </select>
          <small v-if="gudangError" class="ds-text-danger">{{ gudangError }}</small>
          <small v-else class="ds-field__hint">Daftar gudang berasal dari KD4.</small>
          <button
            v-if="gudangError"
            type="button"
            class="ds-btn ds-btn--secondary ds-btn--sm"
            @click="loadOptions"
          >
            Muat Ulang Data
          </button>
        </label>

        <label class="ds-field">
          <span class="ds-field__label">Produk <span>*</span></span>
          <select v-model="produkId" class="ds-select">
            <option value="">Pilih produk aktif</option>
            <option v-for="p in produk" :key="p.id" :value="p.id">
              {{ p.kodeProduk }} — {{ p.nama }}
            </option>
          </select>
        </label>

        <label class="ds-field">
          <span class="ds-field__label">Jumlah <span>*</span></span>
          <input
            v-model.number="jumlah"
            class="ds-input"
            type="number"
            min="1"
            step="1"
            placeholder="Masukkan jumlah"
          />
        </label>

        <label class="ds-field">
          <span class="ds-field__label">Catatan</span>
          <textarea
            v-model="catatan"
            class="ds-input"
            rows="3"
            maxlength="500"
            placeholder="Tambahkan catatan atau keterangan permintaan (opsional)"
          />
        </label>
      </div>

      <div v-if="produkTerpilih" class="ds-card">
        <span class="ds-field__label">Produk yang dipilih</span>
        <strong>{{ produkTerpilih.nama }}</strong>
        <p class="ds-body">{{ produkTerpilih.kodeProduk }}</p>
      </div>

      <div v-if="error" class="ds-empty ds-empty--error" role="alert">
        <AppIcon name="alert-circle" :size="22" />
        <p>{{ error }}</p>
      </div>

      <div class="ds-form-actions">
        <RouterLink to="/permintaan-gudang" class="ds-btn ds-btn--secondary">
          Batal
        </RouterLink>
        <button
          type="button"
          class="ds-btn ds-btn--primary"
          :disabled="saving || !geraiId || !gudangId || !produkId || !gudang.length"
          @click="submit"
        >
          {{ saving ? 'Mengirim...' : 'Kirim Permintaan' }}
        </button>
      </div>
    </section>
  </div>
</template>