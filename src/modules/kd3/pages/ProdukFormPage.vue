<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { useToast } from '@/composables/useToast'
import { getDetailProduk, createProduk, updateProduk } from '@/modules/kd3/api'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const isEdit = computed(() => Boolean(route.params.id))
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const errors = ref<Record<string,string>>({})
const form = ref({ kodeProduk: '', nama: '', hargaNormal: '', hargaAnggota: '' })

onMounted(async () => {
  if (!isEdit.value) return
  loading.value = true
  try {
    const result = await getDetailProduk(String(route.params.id))
    form.value = {
      kodeProduk: result.produk.kodeProduk,
      nama: result.produk.nama,
      hargaNormal: String(result.produk.hargaNormal),
      hargaAnggota: String(result.produk.hargaAnggota),
    }
  } catch {
    error.value = 'Data produk tidak dapat dimuat. Periksa koneksi backend, lalu coba lagi.'
  } finally {
    loading.value = false
  }
})

function validate() {
  const next: Record<string,string> = {}
  const normal = Number(form.value.hargaNormal)
  const anggota = Number(form.value.hargaAnggota)

  if (!isEdit.value && !form.value.kodeProduk.trim()) next.kodeProduk = 'Kode produk wajib diisi.'
  if (!form.value.nama.trim()) next.nama = 'Nama produk wajib diisi.'
  if (!form.value.hargaNormal.trim() || !Number.isSafeInteger(normal) || normal <= 0) {
    next.hargaNormal = 'Harga normal harus berupa bilangan bulat lebih dari 0.'
  }
  if (!form.value.hargaAnggota.trim() || !Number.isSafeInteger(anggota) || anggota <= 0) {
    next.hargaAnggota = 'Harga anggota harus berupa bilangan bulat lebih dari 0.'
  } else if (Number.isSafeInteger(normal) && anggota > normal) {
    next.hargaAnggota = 'Harga anggota tidak boleh melebihi harga normal.'
  }
  errors.value = next
  return Object.keys(next).length === 0
}

async function submit() {
  if (!validate()) return
  saving.value = true
  error.value = ''
  try {
    const payload = {
      ...(isEdit.value ? {} : { kodeProduk: form.value.kodeProduk.trim() }),
      nama: form.value.nama.trim(),
      hargaNormal: Number(form.value.hargaNormal),
      hargaAnggota: Number(form.value.hargaAnggota),
    }
    const saved = isEdit.value
      ? await updateProduk(String(route.params.id), payload)
      : await createProduk(payload)
    toast.success(isEdit.value ? 'Produk berhasil diperbarui' : 'Produk berhasil ditambahkan', saved.nama)
    await router.push(`/produk/${saved.id}`)
  } catch {
    error.value = 'Produk gagal disimpan. Periksa kembali isian dan koneksi backend.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon"><svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd3" /></svg></div>
        <div>
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li><RouterLink to="/produk">Daftar Produk</RouterLink></li><li aria-current="page">{{ isEdit ? 'Ubah Produk' : 'Tambah Produk' }}</li></ol>
          <h1 class="ds-h1">{{ isEdit ? 'Ubah Produk' : 'Tambah Produk' }}</h1>
          <p class="ds-page-header__desc">Lengkapi informasi dan harga produk koperasi.</p>
        </div>
      </div>
    </header>

    <section class="ds-card">
      <div v-if="loading" class="ds-empty"><p>Memuat data produk...</p></div>
      <div v-else-if="error && isEdit" class="ds-empty ds-empty--error">
        <AppIcon name="cloud-slash" :size="32" /><p>{{ error }}</p>
        <button class="ds-btn ds-btn--primary" type="button" @click="router.go(0)">Coba Lagi</button>
      </div>
      <form v-else class="ds-form" @submit.prevent="submit" novalidate>
        <div v-if="error" class="ds-empty ds-empty--error">{{ error }}</div>

        <div v-if="!isEdit" class="ds-field">
          <label class="ds-field__label" for="kodeProduk">Kode Produk <span>*</span></label>
          <input id="kodeProduk" v-model="form.kodeProduk" class="ds-input" placeholder="Contoh: BRG-001" />
          <small v-if="errors.kodeProduk" class="ds-field__error">{{ errors.kodeProduk }}</small>
        </div>

        <div class="ds-field">
          <label class="ds-field__label" for="namaProduk">Nama Produk <span>*</span></label>
          <input id="namaProduk" v-model="form.nama" class="ds-input" placeholder="Masukkan nama produk" />
          <small v-if="errors.nama" class="ds-field__error">{{ errors.nama }}</small>
        </div>

        <div class="ds-form-grid">
          <div class="ds-field">
            <label class="ds-field__label" for="hargaNormal">Harga Normal (Rp) <span>*</span></label>
            <input id="hargaNormal" v-model="form.hargaNormal" class="ds-input" type="number" min="1" step="1" placeholder="Contoh: 20000" />
            <small v-if="errors.hargaNormal" class="ds-field__error">{{ errors.hargaNormal }}</small>
          </div>
          <div class="ds-field">
            <label class="ds-field__label" for="hargaAnggota">Harga Anggota (Rp) <span>*</span></label>
            <input id="hargaAnggota" v-model="form.hargaAnggota" class="ds-input" type="number" min="1" step="1" placeholder="Contoh: 18000" />
            <small v-if="errors.hargaAnggota" class="ds-field__error">{{ errors.hargaAnggota }}</small>
          </div>
        </div>

        <p class="ds-body">Harga anggota harus lebih kecil atau sama dengan harga normal.</p>
        <div class="ds-form-actions">
          <RouterLink to="/produk" class="ds-btn ds-btn--secondary">Batal</RouterLink>
          <button class="ds-btn ds-btn--primary" type="submit" :disabled="saving">
            {{ saving ? 'Menyimpan...' : 'Simpan' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>