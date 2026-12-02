
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { useToast } from '@/composables/useToast'
import {
  getDetailProduk,
  createProduk,
  updateProduk,
} from '@/modules/kd3/api'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const isEdit = computed(() => Boolean(route.params.id))

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const errors = ref<Record<string, string>>({})

const form = ref<{
  kodeProduk: string
  nama: string
  hargaNormal: string | number
  hargaAnggota: string | number
}>({
  kodeProduk: '',
  nama: '',
  hargaNormal: '',
  hargaAnggota: '',
})

// Mengubah nilai input menjadi string dengan aman.
function asText(value: string | number | null | undefined): string {
  return String(value ?? '').trim()
}

// Mengubah nilai input harga menjadi number.
function asNumber(value: string | number | null | undefined): number {
  if (value === '' || value === null || value === undefined) {
    return NaN
  }

  return Number(value)
}

// Memuat detail produk ketika halaman digunakan untuk edit.
async function loadProduk() {
  if (!isEdit.value) return

  loading.value = true
  error.value = ''

  try {
    const result = await getDetailProduk(String(route.params.id))
    const produk = result.produk

    form.value = {
      kodeProduk: produk.kodeProduk ?? '',
      nama: produk.nama ?? '',
      hargaNormal: produk.hargaNormal ?? '',
      hargaAnggota: produk.hargaAnggota ?? '',
    }
  } catch (err: unknown) {
    console.error('Gagal memuat detail produk:', err)

    const e = err as {
      response?: {
        data?: {
          message?: string
        }
      }
      message?: string
    }

    error.value =
      e.response?.data?.message ??
      e.message ??
      'Data produk tidak dapat dimuat. Periksa koneksi backend, lalu coba lagi.'
  } finally {
    loading.value = false
  }
}

onMounted(loadProduk)

// Validasi form sebelum menyimpan.
function validate(): boolean {
  const next: Record<string, string> = {}

  const kodeProduk = asText(form.value.kodeProduk)
  const nama = asText(form.value.nama)
  const normal = asNumber(form.value.hargaNormal)
  const anggota = asNumber(form.value.hargaAnggota)

  if (!isEdit.value && !kodeProduk) {
    next.kodeProduk = 'Kode produk wajib diisi.'
  }

  if (!nama) {
    next.nama = 'Nama produk wajib diisi.'
  }

  if (
    !asText(form.value.hargaNormal) ||
    !Number.isSafeInteger(normal) ||
    normal <= 0
  ) {
    next.hargaNormal =
      'Harga normal harus berupa bilangan bulat lebih dari 0.'
  }

  if (
    !asText(form.value.hargaAnggota) ||
    !Number.isSafeInteger(anggota) ||
    anggota <= 0
  ) {
    next.hargaAnggota =
      'Harga anggota harus berupa bilangan bulat lebih dari 0.'
  } else if (
    Number.isSafeInteger(normal) &&
    normal > 0 &&
    anggota > normal
  ) {
    next.hargaAnggota =
      'Harga anggota tidak boleh melebihi harga normal.'
  }

  errors.value = next

  return Object.keys(next).length === 0
}

// Menyimpan produk baru atau memperbarui produk.
async function submit() {
  if (saving.value) return

  error.value = ''

  if (!validate()) return

  saving.value = true

  try {
    const payload = {
      ...(!isEdit.value
        ? { kodeProduk: asText(form.value.kodeProduk) }
        : {}),
      nama: asText(form.value.nama),
      hargaNormal: asNumber(form.value.hargaNormal),
      hargaAnggota: asNumber(form.value.hargaAnggota),
    }

    console.log(
      isEdit.value ? 'Update produk:' : 'Tambah produk:',
      payload,
    )

    const saved = isEdit.value
      ? await updateProduk(String(route.params.id), payload)
      : await createProduk(payload)

    toast.success(
      isEdit.value
        ? 'Produk berhasil diperbarui'
        : 'Produk berhasil ditambahkan',
      saved.nama,
    )

    await router.push(`/produk/${saved.id}`)
  } catch (err: unknown) {
    console.error('Gagal menyimpan produk:', err)

    // Tipe error Axios dan response backend.
    const e = err as {
      response?: {
        status?: number
        data?: {
          status?: number | string
          message?: string
          errors?: Record<string, string | string[]>
        }
      }
      message?: string
    }

    const responseData = e.response?.data

    // Ambil status HTTP atau status yang dikirim backend.
    const statusCode = Number(
      e.response?.status ?? responseData?.status ?? 0,
    )

    // Ambil pesan validasi field dari backend jika tersedia.
    const fieldMessages = responseData?.errors
      ? Object.entries(responseData.errors)
          .map(([field, messages]) => {
            const message = Array.isArray(messages)
              ? messages.join(', ')
              : messages

            return `${field}: ${message}`
          })
          .join(' | ')
      : ''

    if (statusCode === 401) {
      error.value =
        'Sesi autentikasi tidak valid atau kedaluwarsa. Silakan login kembali.'
    } else if (statusCode === 403) {
      error.value =
        'Kamu tidak memiliki izin untuk melakukan operasi produk ini.'
    } else {
      error.value =
        responseData?.message ||
        fieldMessages ||
        e.message ||
        'Produk gagal disimpan. Periksa koneksi backend dan coba lagi.'
    }
  } finally {
    saving.value = false
  }
}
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
            <li>
              <RouterLink to="/produk">Daftar Produk</RouterLink>
            </li>
            <li aria-current="page">
              {{ isEdit ? 'Ubah Produk' : 'Tambah Produk' }}
            </li>
          </ol>

          <h1 class="ds-h1">
            {{ isEdit ? 'Ubah Produk' : 'Tambah Produk' }}
          </h1>

          <p class="ds-page-header__desc">
            Lengkapi informasi dan harga produk koperasi.
          </p>
        </div>
      </div>
    </header>

    <section class="ds-card">
      <div v-if="loading" class="ds-empty">
        <p>Memuat data produk...</p>
      </div>

      <div
        v-else-if="error && isEdit"
        class="ds-empty ds-empty--error"
      >
        <AppIcon name="cloud-slash" :size="32" />
        <p>{{ error }}</p>

        <button
          class="ds-btn ds-btn--primary"
          type="button"
          @click="loadProduk"
        >
          Coba Lagi
        </button>
      </div>

      <form
        v-else
        class="ds-form"
        @submit.prevent="submit"
        novalidate
      >
        <div v-if="error" class="ds-empty ds-empty--error">
          {{ error }}
        </div>

        <div v-if="!isEdit" class="ds-field">
          <label class="ds-field__label" for="kodeProduk">
            Kode Produk <span>*</span>
          </label>

          <input
            id="kodeProduk"
            v-model="form.kodeProduk"
            class="ds-input"
            placeholder="Contoh: BRG-001"
            :disabled="saving"
          />

          <small
            v-if="errors.kodeProduk"
            class="ds-field__error"
          >
            {{ errors.kodeProduk }}
          </small>
        </div>

        <div class="ds-field">
          <label class="ds-field__label" for="namaProduk">
            Nama Produk <span>*</span>
          </label>

          <input
            id="namaProduk"
            v-model="form.nama"
            class="ds-input"
            placeholder="Masukkan nama produk"
            :disabled="saving"
          />

          <small v-if="errors.nama" class="ds-field__error">
            {{ errors.nama }}
          </small>
        </div>

        <div class="ds-form-grid">
          <div class="ds-field">
            <label class="ds-field__label" for="hargaNormal">
              Harga Normal (Rp) <span>*</span>
            </label>

            <input
              id="hargaNormal"
              v-model.number="form.hargaNormal"
              class="ds-input"
              type="number"
              min="1"
              step="1"
              placeholder="Contoh: 20000"
              :disabled="saving"
            />

            <small
              v-if="errors.hargaNormal"
              class="ds-field__error"
            >
              {{ errors.hargaNormal }}
            </small>
          </div>

          <div class="ds-field">
            <label class="ds-field__label" for="hargaAnggota">
              Harga Anggota (Rp) <span>*</span>
            </label>

            <input
              id="hargaAnggota"
              v-model.number="form.hargaAnggota"
              class="ds-input"
              type="number"
              min="1"
              step="1"
              placeholder="Contoh: 18000"
              :disabled="saving"
            />

            <small
              v-if="errors.hargaAnggota"
              class="ds-field__error"
            >
              {{ errors.hargaAnggota }}
            </small>
          </div>
        </div>

        <p class="ds-body">
          Harga anggota harus lebih kecil atau sama dengan harga normal.
        </p>

        <div class="ds-form-actions">
          <RouterLink
            to="/produk"
            class="ds-btn ds-btn--secondary"
          >
            Batal
          </RouterLink>

          <button
            class="ds-btn ds-btn--primary"
            type="submit"
            :disabled="saving"
          >
            {{ saving ? 'Menyimpan...' : 'Simpan' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>
