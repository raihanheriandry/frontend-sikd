<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService, type Anggota, type Role } from '@/services/api'
import { api } from '@/services/http'
import { useToast } from '@/composables/useToast'
import AppIcon from '@/components/ds/AppIcon.vue'

interface ExternalOption {
  id: string
  nama: string
}

const route = useRoute()
const router = useRouter()
const toast = useToast()

const isEdit = computed(() => !!route.params.id)
const akunId = computed(() => route.params.id as string)
const backTarget = computed(() =>
  isEdit.value ? { name: 'akun-detail', params: { id: akunId.value } } : { name: 'akun-list' },
)

const form = reactive({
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
const loadError = ref(false)
const saving = ref(false)
const validationErrors = ref<Record<string, string>>({})

const anggotaList = ref<Anggota[]>([])
const loadingAnggota = ref(false)

const geraiList = ref<ExternalOption[]>([])
const loadingGerai = ref(false)
const geraiUnavailable = ref(false)

const gudangList = ref<ExternalOption[]>([])
const loadingGudang = ref(false)
const gudangUnavailable = ref(false)

const geraiSuggestions = ['GERAI01', 'GERAI02', 'GERAI03']
const gudangSuggestions = ['GDG01', 'GDG02', 'GDG03']

// PBI-FE-KD1-07: dropdown create tanpa ADMIN; pada mode ubah tampilkan ADMIN bila akun ber-role ADMIN
const roleOptions = computed<{ value: Role; label: string }[]>(() => {
  const base: { value: Role; label: string }[] = [
    { value: 'PENGURUS', label: 'Pengurus (Manajemen Koperasi)' },
    { value: 'KASIR', label: 'Kasir (Operasional Gerai Belanja)' },
    { value: 'PETUGAS_GUDANG', label: 'Petugas Gudang (Logistik)' },
    { value: 'ANGGOTA', label: 'Anggota (Warga Desa Anggota Koperasi)' },
  ]
  if (isEdit.value && form.role === 'ADMIN') {
    return [{ value: 'ADMIN', label: 'Admin (Administrator Sistem)' }, ...base]
  }
  return base
})

const normalizeExternalList = (payload: any): ExternalOption[] => {
  const raw = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.data?.content)
        ? payload.data.content
        : Array.isArray(payload?.content)
          ? payload.content
          : []
  return raw
    .map((item: any) => ({
      id: String(item.id ?? item.kode ?? ''),
      nama: String(item.nama ?? item.namaGerai ?? item.namaGudang ?? item.id ?? ''),
    }))
    .filter((item: ExternalOption) => item.id !== '')
}

const fetchAnggotaList = async () => {
  loadingAnggota.value = true
  try {
    const res = await apiService.getAllAnggota()
    anggotaList.value = (res.data.data ?? []).filter(
      (a) => a.statusKeanggotaan !== 'DITOLAK' && a.statusKeanggotaan !== 'KELUAR',
    )
  } catch {
    // Non-blocking
  } finally {
    loadingAnggota.value = false
  }
}

const fetchGeraiList = async () => {
  if (geraiList.value.length > 0 || loadingGerai.value) return
  loadingGerai.value = true
  geraiUnavailable.value = false
  try {
    const res = await api.kd3.get('/api/gerai', { headers: { 'x-silent-error': '1' } })
    geraiList.value = normalizeExternalList(res.data)
    if (geraiList.value.length === 0) geraiUnavailable.value = true
  } catch {
    geraiUnavailable.value = true
  } finally {
    loadingGerai.value = false
  }
}

const fetchGudangList = async () => {
  if (gudangList.value.length > 0 || loadingGudang.value) return
  loadingGudang.value = true
  gudangUnavailable.value = false
  try {
    const res = await api.kd4.get('/api/gudang', { headers: { 'x-silent-error': '1' } })
    gudangList.value = normalizeExternalList(res.data)
    if (gudangList.value.length === 0) gudangUnavailable.value = true
  } catch {
    gudangUnavailable.value = true
  } finally {
    loadingGudang.value = false
  }
}

const fetchAkunForEdit = async () => {
  if (!isEdit.value) return
  loading.value = true
  loadError.value = false
  try {
    const res = await apiService.getAkunById(akunId.value)
    const data = res.data.data
    form.username = data.username
    form.nama = data.nama
    form.role = data.role
    form.anggotaId = data.anggotaId || ''
    form.geraiId = data.geraiId || ''
    form.gudangId = data.gudangId || ''
    form.isAktif = data.isAktif
    form.password = ''
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

watch(
  () => form.role,
  (newRole) => {
    if (newRole === 'KASIR') void fetchGeraiList()
    if (newRole === 'PETUGAS_GUDANG') void fetchGudangList()

    if (!isEdit.value) {
      if (newRole !== 'ANGGOTA') form.anggotaId = ''
      if (newRole !== 'KASIR') form.geraiId = ''
      if (newRole !== 'PETUGAS_GUDANG') form.gudangId = ''
    }
  },
)

const validate = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!isEdit.value) {
    if (!form.username.trim()) {
      validationErrors.value.username = 'Username wajib diisi'
      valid = false
    } else if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(form.username.trim())) {
      validationErrors.value.username =
        'Username hanya boleh huruf, angka, titik, garis bawah, atau minus (3–30 karakter)'
      valid = false
    }

    if (!form.password) {
      validationErrors.value.password = 'Password wajib diisi'
      valid = false
    } else if (form.password.length < 8) {
      validationErrors.value.password = 'Password minimal 8 karakter'
      valid = false
    }
  } else if (form.password && form.password.length < 8) {
    validationErrors.value.password = 'Password reset minimal 8 karakter'
    valid = false
  }

  if (!form.nama.trim()) {
    validationErrors.value.nama = 'Nama lengkap wajib diisi'
    valid = false
  }

  if (form.role === 'ANGGOTA' && !form.anggotaId) {
    validationErrors.value.anggotaId = 'Pilih anggota yang akan ditautkan dengan akun ini'
    valid = false
  }

  if (form.role === 'KASIR' && !form.geraiId.trim()) {
    validationErrors.value.geraiId = 'ID Gerai wajib diisi untuk peran Kasir'
    valid = false
  }

  if (form.role === 'PETUGAS_GUDANG' && !form.gudangId.trim()) {
    validationErrors.value.gudangId = 'ID Gudang wajib diisi untuk peran Petugas Gudang'
    valid = false
  }

  return valid
}

const handleSubmit = async () => {
  if (!validate()) return

  saving.value = true
  try {
    if (isEdit.value) {
      const payload: Record<string, any> = {
        nama: form.nama.trim(),
        isAktif: form.isAktif,
      }
      if (form.password) payload.password = form.password
      if (form.role === 'KASIR') payload.geraiId = form.geraiId.trim()
      if (form.role === 'PETUGAS_GUDANG') payload.gudangId = form.gudangId.trim()

      await apiService.updateAkun(akunId.value, payload)
      toast.success('Akun diperbarui', `Perubahan untuk @${form.username} telah disimpan.`)
      router.push({ name: 'akun-detail', params: { id: akunId.value } })
    } else {
      const payload: Record<string, any> = {
        username: form.username.trim(),
        password: form.password,
        nama: form.nama.trim(),
        role: form.role,
      }
      if (form.role === 'ANGGOTA') payload.anggotaId = form.anggotaId
      if (form.role === 'KASIR') payload.geraiId = form.geraiId.trim()
      if (form.role === 'PETUGAS_GUDANG') payload.gudangId = form.gudangId.trim()

      const res = await apiService.createAkun(payload as any)
      const created = res.data.data
      toast.success('Akun dibuat', `Akun @${created.username} berhasil ditambahkan.`)
      router.push({ name: 'akun-detail', params: { id: created.id } })
    }
  } catch (err: any) {
    // Jangan kosongkan form; ErrorDialog muncul otomatis dari interceptor api.ts
    if (err?.appError?.fieldErrors) {
      validationErrors.value = { ...err.appError.fieldErrors }
    }
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await fetchAnggotaList()
  if (isEdit.value) {
    await fetchAkunForEdit()
  }
  if (form.role === 'KASIR') void fetchGeraiList()
  if (form.role === 'PETUGAS_GUDANG') void fetchGudangList()
})
</script>

<template>
  <div class="akun-form-page">
    <header class="ds-page-header ds-page-header--mod ds-mod">
      <div class="ds-page-header__main">
        <RouterLink :to="backTarget" class="ds-icon-btn" aria-label="Kembali">
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div>
          <ol class="ds-breadcrumb">
            <li>Umum</li>
            <li><RouterLink :to="{ name: 'akun-list' }">Akun Pengguna</RouterLink></li>
            <li aria-current="page">{{ isEdit ? 'Ubah Akun' : 'Tambah Akun' }}</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">{{ isEdit ? 'Ubah Akun Pengguna' : 'Tambah Akun Pengguna' }}</h1>
          </div>
          <p class="ds-page-header__desc">
            {{
              isEdit
                ? 'Perbarui nama, penugasan, status aktif, atau reset kata sandi akun.'
                : 'Lengkapi kredensial dan peran akses untuk pengguna baru SIKopDes.'
            }}
          </p>
        </div>
      </div>
    </header>

    <!-- Loading Edit -->
    <section v-if="loading" class="ds-card form-card">
      <div class="ds-card__body form-skeleton">
        <span v-for="n in 5" :key="n" class="ds-skeleton" style="width: 75%; height: 24px" />
      </div>
    </section>

    <!-- Load Error -->
    <section v-else-if="loadError" class="ds-card form-card">
      <div class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat data akun</h2>
        <p class="ds-body">Data akun tidak dapat diambil untuk diubah. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="fetchAkunForEdit">
          Coba Lagi
        </button>
      </div>
    </section>

    <!-- Form -->
    <section v-else class="ds-card form-card">
      <div class="ds-card__head">
        <h2 class="ds-h3">Data Kredensial &amp; Penugasan</h2>
      </div>

      <div class="ds-card__body">
        <form novalidate @submit.prevent="handleSubmit">
          <div class="ds-form-grid">
            <!-- Username -->
            <div class="ds-field" :class="{ 'is-invalid': validationErrors.username }">
              <label for="username" class="ds-field__label">
                Username <span class="ds-field__req">*</span>
              </label>
              <input
                id="username"
                v-model="form.username"
                type="text"
                class="ds-input"
                placeholder="Contoh: pengurus_desa, kasir1"
                :disabled="isEdit || saving"
                autocomplete="username"
              />
              <div v-if="isEdit" class="ds-field__hint">
                Username bersifat permanen dan tidak dapat diubah setelah dibuat.
              </div>
              <div v-if="validationErrors.username" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.username }}</span>
              </div>
            </div>

            <!-- Password -->
            <div class="ds-field" :class="{ 'is-invalid': validationErrors.password }">
              <label for="password" class="ds-field__label">
                Password
                <span v-if="!isEdit" class="ds-field__req">*</span>
                <span v-else class="ds-field__opt">(opsional)</span>
              </label>
              <input
                id="password"
                v-model="form.password"
                type="password"
                class="ds-input"
                :placeholder="
                  isEdit ? 'Kosongkan jika tidak ingin mereset password' : 'Minimal 8 karakter'
                "
                :disabled="saving"
                autocomplete="new-password"
              />
              <div class="ds-field__hint">
                {{
                  isEdit
                    ? 'Isi hanya jika kamu ingin mereset kata sandi akun ini.'
                    : 'Minimal 8 karakter.'
                }}
              </div>
              <div v-if="validationErrors.password" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.password }}</span>
              </div>
            </div>

            <!-- Nama Lengkap -->
            <div class="ds-field" :class="{ 'is-invalid': validationErrors.nama }">
              <label for="nama" class="ds-field__label">
                Nama Lengkap <span class="ds-field__req">*</span>
              </label>
              <input
                id="nama"
                v-model="form.nama"
                type="text"
                class="ds-input"
                placeholder="Masukkan nama lengkap pemilik akun"
                :disabled="saving"
              />
              <div v-if="validationErrors.nama" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.nama }}</span>
              </div>
            </div>

            <!-- Role -->
            <div class="ds-field">
              <label for="role" class="ds-field__label">
                Peran (Role) <span class="ds-field__req">*</span>
              </label>
              <select id="role" v-model="form.role" class="ds-select" :disabled="isEdit || saving">
                <option v-for="opt in roleOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
              <div v-if="isEdit" class="ds-field__hint">Role akun terkunci pada mode ubah.</div>
            </div>

            <!-- Contextual: ANGGOTA -->
            <div
              v-if="form.role === 'ANGGOTA'"
              class="ds-field is-full context-box"
              :class="{ 'is-invalid': validationErrors.anggotaId }"
            >
              <label for="anggotaId" class="ds-field__label">
                Anggota Koperasi Terkait <span class="ds-field__req">*</span>
              </label>
              <select
                id="anggotaId"
                v-model="form.anggotaId"
                class="ds-select"
                :disabled="isEdit || saving || loadingAnggota"
              >
                <option value="" disabled>
                  {{ loadingAnggota ? 'Memuat daftar anggota...' : 'Pilih anggota koperasi' }}
                </option>
                <option v-for="a in anggotaList" :key="a.id" :value="a.id">
                  {{ a.nomorAnggota }} — {{ a.nama }} ({{ a.statusKeanggotaan }})
                </option>
              </select>
              <div class="ds-field__hint">
                Hanya anggota terdaftar yang tidak berstatus Ditolak atau Keluar yang dapat
                ditautkan.
              </div>
              <div v-if="validationErrors.anggotaId" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.anggotaId }}</span>
              </div>
            </div>

            <!-- Contextual: KASIR (KD3) -->
            <div
              v-else-if="form.role === 'KASIR'"
              class="ds-field is-full context-box"
              :class="{ 'is-invalid': validationErrors.geraiId }"
            >
              <label for="geraiId" class="ds-field__label">
                Gerai Penugasan (KD3) <span class="ds-field__req">*</span>
              </label>

              <select
                v-if="geraiList.length > 0"
                id="geraiId"
                v-model="form.geraiId"
                class="ds-select"
                :disabled="saving || loadingGerai"
              >
                <option value="" disabled>Pilih gerai penugasan</option>
                <option v-for="g in geraiList" :key="g.id" :value="g.id">
                  {{ g.id }} — {{ g.nama }}
                </option>
              </select>

              <template v-else>
                <input
                  id="geraiId"
                  v-model="form.geraiId"
                  type="text"
                  class="ds-input"
                  placeholder="Contoh: GERAI01"
                  :disabled="saving"
                />
                <div class="chip-suggestions">
                  <button
                    v-for="g in geraiSuggestions"
                    :key="g"
                    type="button"
                    class="ds-chip"
                    :aria-pressed="form.geraiId === g"
                    @click="form.geraiId = g"
                  >
                    {{ g }}
                  </button>
                </div>
              </template>

              <div class="ds-field__hint">
                {{
                  geraiUnavailable
                    ? 'Daftar gerai dari layanan KD3 belum tersedia; kamu dapat mengisi ID Gerai secara manual.'
                    : 'Kasir harus ditugaskan ke salah satu gerai penjualan aktif di modul KD3.'
                }}
              </div>
              <div v-if="validationErrors.geraiId" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.geraiId }}</span>
              </div>
            </div>

            <!-- Contextual: PETUGAS_GUDANG (KD4) -->
            <div
              v-else-if="form.role === 'PETUGAS_GUDANG'"
              class="ds-field is-full context-box"
              :class="{ 'is-invalid': validationErrors.gudangId }"
            >
              <label for="gudangId" class="ds-field__label">
                Gudang Penugasan (KD4) <span class="ds-field__req">*</span>
              </label>

              <select
                v-if="gudangList.length > 0"
                id="gudangId"
                v-model="form.gudangId"
                class="ds-select"
                :disabled="saving || loadingGudang"
              >
                <option value="" disabled>Pilih gudang penugasan</option>
                <option v-for="gd in gudangList" :key="gd.id" :value="gd.id">
                  {{ gd.id }} — {{ gd.nama }}
                </option>
              </select>

              <template v-else>
                <input
                  id="gudangId"
                  v-model="form.gudangId"
                  type="text"
                  class="ds-input"
                  placeholder="Contoh: GDG01"
                  :disabled="saving"
                />
                <div class="chip-suggestions">
                  <button
                    v-for="gd in gudangSuggestions"
                    :key="gd"
                    type="button"
                    class="ds-chip"
                    :aria-pressed="form.gudangId === gd"
                    @click="form.gudangId = gd"
                  >
                    {{ gd }}
                  </button>
                </div>
              </template>

              <div class="ds-field__hint">
                {{
                  gudangUnavailable
                    ? 'Daftar gudang dari layanan KD4 belum tersedia; kamu dapat mengisi ID Gudang secara manual.'
                    : 'Petugas gudang harus ditugaskan ke salah satu gudang logistik di modul KD4.'
                }}
              </div>
              <div v-if="validationErrors.gudangId" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.gudangId }}</span>
              </div>
            </div>

            <!-- Status Aktif (Edit Mode) -->
            <div v-if="isEdit" class="ds-field is-full">
              <label class="ds-switch" for="isAktif">
                <input id="isAktif" v-model="form.isAktif" type="checkbox" :disabled="saving" />
                <span class="ds-body-strong">Status Akun Aktif (dapat masuk ke sistem)</span>
              </label>
            </div>
          </div>

          <div class="ds-form-actions">
            <RouterLink :to="backTarget" class="ds-btn ds-btn--secondary">Batal</RouterLink>
            <button
              type="submit"
              class="ds-btn ds-btn--primary"
              :disabled="saving"
              :aria-busy="saving"
            >
              <AppIcon name="check" :size="16" />
              <span>{{ isEdit ? 'Simpan Perubahan' : 'Buat Akun' }}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  </div>
</template>

<style scoped>
.form-card {
  max-width: 820px;
}

.form-skeleton {
  display: grid;
  gap: var(--mb-space-4);
}

.context-box {
  padding: var(--mb-space-4);
  border-radius: var(--mb-radius-md);
  background: var(--mb-bg-subtle);
  border: 1px solid var(--mb-border);
}

.chip-suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mb-space-2);
  margin-top: var(--mb-space-2);
}
</style>
