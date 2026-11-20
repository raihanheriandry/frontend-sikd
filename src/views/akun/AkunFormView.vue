<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type Anggota, type Role } from '@/services/api'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => !!route.params.id)
const akunId = computed(() => route.params.id as string)

// Form State
const form = ref({
  username: '',
  password: '',
  nama: '',
  role: 'PENGURUS' as Role,
  anggotaId: '',
  geraiId: '',
  gudangId: '',
  isAktif: true,
})

const loading = ref(false)
const saving = ref(false)
const error = ref<string | null>(null)
const validationErrors = ref<Record<string, string>>({})

// External / Reference Lists
const anggotaList = ref<Anggota[]>([])
const loadingAnggota = ref(false)

// Allowed roles for creation (PBI-FE-KD1-07: dropdown tanpa ADMIN)
const roleOptions: { value: Role; label: string }[] = [
  { value: 'PENGURUS', label: 'PENGURUS (Manajemen Koperasi)' },
  { value: 'KASIR', label: 'KASIR (Operasional Gerai Belanja)' },
  { value: 'PETUGAS_GUDANG', label: 'PETUGAS GUDANG (Logistik)' },
  { value: 'ANGGOTA', label: 'ANGGOTA (Warga Desa Anggota Koperasi)' },
]

// Common Gerai & Gudang suggestions
const geraiSuggestions = ['GERAI01', 'GERAI02', 'GERAI03']
const gudangSuggestions = ['GDG01', 'GDG02', 'GDG03']

const fetchAnggotaList = async () => {
  loadingAnggota.value = true
  try {
    const res = await apiService.getAllAnggota()
    // Filter out DITOLAK and KELUAR members as per backend business rule
    anggotaList.value = res.data.data.filter(
      (a) => a.statusKeanggotaan !== 'DITOLAK' && a.statusKeanggotaan !== 'KELUAR',
    )
  } catch {
    // Non-blocking
  } finally {
    loadingAnggota.value = false
  }
}

const fetchAkunForEdit = async () => {
  if (!isEdit.value) return
  loading.value = true
  error.value = null
  try {
    const res = await apiService.getAkunById(akunId.value)
    const data = res.data.data
    form.value.username = data.username
    form.value.nama = data.nama
    form.value.role = data.role
    form.value.anggotaId = data.anggotaId || ''
    form.value.geraiId = data.geraiId || ''
    form.value.gudangId = data.gudangId || ''
    form.value.isAktif = data.isAktif
    form.value.password = '' // Blank on edit unless admin wants to reset
  } catch (err: any) {
    error.value =
      err.response?.data?.message || err.message || 'Gagal memuat data akun untuk diubah'
  } finally {
    loading.value = false
  }
}

// Watch role changes to reset unneeded fields on create
watch(
  () => form.value.role,
  (newRole) => {
    if (!isEdit.value) {
      if (newRole !== 'ANGGOTA') form.value.anggotaId = ''
      if (newRole !== 'KASIR') form.value.geraiId = ''
      if (newRole !== 'PETUGAS_GUDANG') form.value.gudangId = ''

      if (newRole === 'KASIR' && !form.value.geraiId) form.value.geraiId = 'GERAI01'
      if (newRole === 'PETUGAS_GUDANG' && !form.value.gudangId) form.value.gudangId = 'GDG01'
    }
  },
)

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!isEdit.value) {
    if (!form.value.username.trim()) {
      validationErrors.value.username = 'Username wajib diisi'
      valid = false
    } else if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(form.value.username.trim())) {
      validationErrors.value.username =
        'Username hanya boleh huruf, angka, titik, atau minus (3-30 karakter)'
      valid = false
    }

    if (!form.value.password) {
      validationErrors.value.password = 'Password wajib diisi'
      valid = false
    } else if (form.value.password.length < 8) {
      validationErrors.value.password = 'Password minimal 8 karakter'
      valid = false
    }
  } else {
    // Mode ubah: password opsional (jika diisi, minimal 8 karakter)
    if (form.value.password && form.value.password.length < 8) {
      validationErrors.value.password = 'Password reset minimal 8 karakter'
      valid = false
    }
  }

  if (!form.value.nama.trim()) {
    validationErrors.value.nama = 'Nama lengkap wajib diisi'
    valid = false
  }

  if (form.value.role === 'ANGGOTA' && !form.value.anggotaId) {
    validationErrors.value.anggotaId = 'Pilih anggota yang akan ditautkan dengan akun ini'
    valid = false
  }

  if (form.value.role === 'KASIR' && !form.value.geraiId.trim()) {
    validationErrors.value.geraiId = 'ID Gerai wajib diisi untuk peran Kasir'
    valid = false
  }

  if (form.value.role === 'PETUGAS_GUDANG' && !form.value.gudangId.trim()) {
    validationErrors.value.gudangId = 'ID Gudang wajib diisi untuk peran Petugas Gudang'
    valid = false
  }

  return valid
}

const handleSubmit = async () => {
  if (!validate()) return

  saving.value = true
  error.value = null

  try {
    if (isEdit.value) {
      // Update Mode
      const payload: any = {
        nama: form.value.nama.trim(),
        isAktif: form.value.isAktif,
      }
      if (form.value.password) {
        payload.password = form.value.password
      }
      if (form.value.role === 'KASIR') {
        payload.geraiId = form.value.geraiId.trim()
      }
      if (form.value.role === 'PETUGAS_GUDANG') {
        payload.gudangId = form.value.gudangId.trim()
      }

      await apiService.updateAkun(akunId.value, payload)
      router.push(`/akun/${akunId.value}`)
    } else {
      // Create Mode
      const payload: any = {
        username: form.value.username.trim(),
        password: form.value.password,
        nama: form.value.nama.trim(),
        role: form.value.role,
      }
      if (form.value.role === 'ANGGOTA') payload.anggotaId = form.value.anggotaId
      if (form.value.role === 'KASIR') payload.geraiId = form.value.geraiId.trim()
      if (form.value.role === 'PETUGAS_GUDANG') payload.gudangId = form.value.gudangId.trim()

      const res = await apiService.createAkun(payload)
      const created = res.data.data
      router.push(`/akun/${created.id}`)
    }
  } catch (err: any) {
    error.value =
      err.response?.data?.message || err.message || 'Terjadi kesalahan saat menyimpan data akun'
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await fetchAnggotaList()
  if (isEdit.value) {
    await fetchAkunForEdit()
  }
})
</script>

<template>
  <div class="akun-form-view">
    <div class="row justify-content-center">
      <div class="col-12 col-md-9 col-lg-8">
        <!-- Back Link -->
        <RouterLink
          :to="isEdit ? `/akun/${akunId}` : '/akun'"
          class="btn btn-sm btn-outline-secondary mb-3"
        >
          {{ isEdit ? 'Kembali ke Detail Akun' : 'Kembali ke Daftar Akun' }}
        </RouterLink>

        <!-- Form Card -->
        <div class="card border-0 shadow-sm">
          <div class="card-header bg-white py-3 border-bottom">
            <h4 class="fw-bold mb-0 text-primary">
              <i class="bi" :class="isEdit ? 'bi-pencil-square' : 'bi-person-plus-fill'"></i>
              {{ isEdit ? 'Ubah Data Akun Pengguna' : 'Tambah Akun Pengguna Baru' }}
            </h4>
            <small class="text-muted">
              {{
                isEdit
                  ? 'Perbarui informasi profil atau reset kata sandi akun'
                  : 'Lengkapi kredensial dan peran akses pengguna sistem'
              }}
            </small>
          </div>

          <div class="card-body p-4">
            <!-- Loading on edit -->
            <div v-if="loading" class="text-center py-5">
              <div class="spinner-border text-danger" role="status">
                <span class="visually-hidden">Memuat data akun...</span>
              </div>
              <p class="mt-2 text-muted small">Memuat data akun...</p>
            </div>

            <!-- Error Alert -->
            <div
              v-else-if="error"
              class="alert alert-danger alert-dismissible fade show border-0 border-start border-danger border-4"
              role="alert"
            >
              <div class="d-flex align-items-center gap-2">
                <div>{{ error }}</div>
              </div>
              <button type="button" class="btn-close" @click="error = null"></button>
            </div>

            <form v-if="!loading" @submit.prevent="handleSubmit">
              <!-- Username -->
              <div class="mb-3">
                <label for="username" class="form-label small fw-semibold text-dark">
                  Username <span class="text-danger">*</span>
                </label>
                <input
                  id="username"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': validationErrors.username }"
                  placeholder="Contoh: pengurus_desa, kasir1"
                  v-model="form.username"
                  :disabled="isEdit || saving"
                  autocomplete="username"
                />
                <div v-if="validationErrors.username" class="invalid-feedback">
                  {{ validationErrors.username }}
                </div>
                <small v-if="isEdit" class="text-muted extra-small">
                  Username bersifat permanen dan tidak dapat diubah setelah dibuat.
                </small>
              </div>

              <!-- Password -->
              <div class="mb-3">
                <label for="password" class="form-label small fw-semibold text-dark">
                  Password <span v-if="!isEdit" class="text-danger">*</span>
                </label>
                <input
                  id="password"
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': validationErrors.password }"
                  :placeholder="
                    isEdit ? 'Kosongkan jika tidak ingin mereset password' : 'Minimal 8 karakter'
                  "
                  v-model="form.password"
                  :disabled="saving"
                  autocomplete="new-password"
                />
                <div v-if="validationErrors.password" class="invalid-feedback">
                  {{ validationErrors.password }}
                </div>
                <small v-if="isEdit" class="text-muted extra-small">
                  Kosongkan field ini jika Anda hanya ingin memperbarui nama, penugasan, atau status
                  aktif.
                </small>
              </div>

              <!-- Nama Lengkap -->
              <div class="mb-3">
                <label for="nama" class="form-label small fw-semibold text-dark">
                  Nama Lengkap <span class="text-danger">*</span>
                </label>
                <input
                  id="nama"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': validationErrors.nama }"
                  placeholder="Masukkan nama lengkap pemilik akun"
                  v-model="form.nama"
                  :disabled="saving"
                />
                <div v-if="validationErrors.nama" class="invalid-feedback">
                  {{ validationErrors.nama }}
                </div>
              </div>

              <!-- Role (Dropdown tanpa ADMIN) -->
              <div class="mb-3">
                <label for="role" class="form-label small fw-semibold text-dark">
                  Peran (Role) <span class="text-danger">*</span>
                </label>
                <select
                  id="role"
                  class="form-select"
                  v-model="form.role"
                  :disabled="isEdit || saving"
                >
                  <option v-for="opt in roleOptions" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
                <small v-if="isEdit" class="text-muted extra-small">
                  Role akun terkunci pada mode ubah.
                </small>
              </div>

              <!-- Contextual Field: ANGGOTA -->
              <div v-if="form.role === 'ANGGOTA'" class="mb-3 p-3 bg-light border">
                <label for="anggotaId" class="form-label small fw-semibold text-dark">
                  Pilih Anggota Koperasi Terkait <span class="text-danger">*</span>
                </label>
                <select
                  id="anggotaId"
                  class="form-select"
                  :class="{ 'is-invalid': validationErrors.anggotaId }"
                  v-model="form.anggotaId"
                  :disabled="isEdit || saving || loadingAnggota"
                >
                  <option value="" disabled>-- Pilih Anggota Koperasi --</option>
                  <option v-for="a in anggotaList" :key="a.id" :value="a.id">
                    {{ a.nomorAnggota }} - {{ a.nama }} (Status: {{ a.statusKeanggotaan }})
                  </option>
                </select>
                <div v-if="validationErrors.anggotaId" class="invalid-feedback">
                  {{ validationErrors.anggotaId }}
                </div>
                <small class="text-muted extra-small">
                  Hanya anggota yang terdaftar di KD1 dan tidak berstatus Ditolak atau Keluar yang
                  dapat memiliki akun.
                </small>
              </div>

              <!-- Contextual Field: KASIR -->
              <div v-else-if="form.role === 'KASIR'" class="mb-3 p-3 bg-light border">
                <label for="geraiId" class="form-label small fw-semibold text-dark">
                  ID Gerai Penugasan (KD3) <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <input
                    id="geraiId"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': validationErrors.geraiId }"
                    placeholder="Contoh: GERAI01"
                    v-model="form.geraiId"
                    :disabled="saving"
                  />
                  <button
                    class="btn btn-outline-secondary dropdown-toggle"
                    type="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    Pilihan
                  </button>
                  <ul class="dropdown-menu dropdown-menu-end">
                    <li v-for="g in geraiSuggestions" :key="g">
                      <a class="dropdown-item" href="#" @click.prevent="form.geraiId = g">{{
                        g
                      }}</a>
                    </li>
                  </ul>
                </div>
                <div v-if="validationErrors.geraiId" class="invalid-feedback d-block">
                  {{ validationErrors.geraiId }}
                </div>
                <small class="text-muted extra-small">
                  Kasir harus ditugaskan ke salah satu gerai penjualan aktif pada modul KD3.
                </small>
              </div>

              <!-- Contextual Field: PETUGAS GUDANG -->
              <div v-else-if="form.role === 'PETUGAS_GUDANG'" class="mb-3 p-3 bg-light border">
                <label for="gudangId" class="form-label small fw-semibold text-dark">
                  ID Gudang Penugasan (KD4) <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <input
                    id="gudangId"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': validationErrors.gudangId }"
                    placeholder="Contoh: GDG01"
                    v-model="form.gudangId"
                    :disabled="saving"
                  />
                  <button
                    class="btn btn-outline-secondary dropdown-toggle"
                    type="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    Pilihan
                  </button>
                  <ul class="dropdown-menu dropdown-menu-end">
                    <li v-for="gd in gudangSuggestions" :key="gd">
                      <a class="dropdown-item" href="#" @click.prevent="form.gudangId = gd">{{
                        gd
                      }}</a>
                    </li>
                  </ul>
                </div>
                <div v-if="validationErrors.gudangId" class="invalid-feedback d-block">
                  {{ validationErrors.gudangId }}
                </div>
                <small class="text-muted extra-small">
                  Petugas gudang harus ditugaskan ke salah satu gudang logistik pada modul KD4.
                </small>
              </div>

              <!-- Status Aktif (Hanya saat edit) -->
              <div v-if="isEdit" class="mb-4 form-check form-switch">
                <input
                  class="form-check-input"
                  type="checkbox"
                  role="switch"
                  id="isAktif"
                  v-model="form.isAktif"
                />
                <label class="form-check-label fw-semibold" for="isAktif">
                  Status Akun Aktif (Dapat Login)
                </label>
              </div>

              <!-- Buttons -->
              <div class="d-flex justify-content-end gap-2 border-top pt-3">
                <RouterLink
                  :to="isEdit ? `/akun/${akunId}` : '/akun'"
                  class="btn btn-secondary px-4"
                  :class="{ disabled: saving }"
                >
                  Batal
                </RouterLink>
                <button
                  type="submit"
                  class="btn btn-primary px-4 fw-semibold d-flex align-items-center gap-2"
                  :disabled="saving"
                >
                  <span v-if="saving" class="spinner-border spinner-border-sm" role="status"></span>
                  <i v-else class="bi bi-save me-1"></i>
                  <span>{{
                    saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Akun'
                  }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.extra-small {
  font-size: 0.75rem;
}
</style>
