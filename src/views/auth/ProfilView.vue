<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { apiService, type Role } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { requestLogout } from '@/composables/useLogoutConfirm'
import { tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const authStore = useAuthStore()
const toast = useToast()

const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Admin',
  PENGURUS: 'Pengurus',
  KASIR: 'Kasir',
  PETUGAS_GUDANG: 'Petugas Gudang',
  ANGGOTA: 'Anggota',
}

const roleLabel = computed(() => (authStore.role ? ROLE_LABEL[authStore.role] : '-'))

const formPassword = reactive({
  passwordLama: '',
  passwordBaru: '',
  konfirmasiPasswordBaru: '',
})

const passwordLoading = ref(false)
const validationErrors = ref<Record<string, string>>({})

const validatePasswordForm = (): boolean => {
  validationErrors.value = {}
  let valid = true

  if (!formPassword.passwordLama) {
    validationErrors.value.passwordLama = 'Password lama wajib diisi'
    valid = false
  }

  if (!formPassword.passwordBaru) {
    validationErrors.value.passwordBaru = 'Password baru wajib diisi'
    valid = false
  } else if (formPassword.passwordBaru.length < 8) {
    validationErrors.value.passwordBaru = 'Password baru minimal 8 karakter'
    valid = false
  }

  if (!formPassword.konfirmasiPasswordBaru) {
    validationErrors.value.konfirmasiPasswordBaru = 'Konfirmasi password baru wajib diisi'
    valid = false
  } else if (formPassword.passwordBaru !== formPassword.konfirmasiPasswordBaru) {
    validationErrors.value.konfirmasiPasswordBaru =
      'Konfirmasi password baru tidak cocok dengan password baru'
    valid = false
  }

  return valid
}

const handleUpdatePassword = async () => {
  if (!validatePasswordForm()) return

  passwordLoading.value = true
  try {
    await apiService.updatePassword({
      passwordLama: formPassword.passwordLama,
      passwordBaru: formPassword.passwordBaru,
    })
    toast.success(
      'Password berhasil diperbarui',
      'Gunakan password baru ini pada saat masuk berikutnya.',
    )
    formPassword.passwordLama = ''
    formPassword.passwordBaru = ''
    formPassword.konfirmasiPasswordBaru = ''
    validationErrors.value = {}
  } catch (err: any) {
    // Jangan reset form; ErrorDialog muncul otomatis dari interceptor api.ts
    if (err?.appError?.fieldErrors) {
      validationErrors.value = { ...err.appError.fieldErrors }
    }
  } finally {
    passwordLoading.value = false
  }
}

onMounted(() => {
  if (authStore.token && authStore.token !== 'dev-token') {
    authStore.fetchProfile()
  }
})
</script>

<template>
  <div class="profil-page">
    <header class="ds-page-header ds-page-header--mod ds-mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-umum" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Umum</li>
            <li aria-current="page">Profil Saya</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Profil Saya</h1>
            <StatusBadge :code="authStore.user?.isAktif ? 'AKTIF' : 'NONAKTIF'" />
          </div>
          <p class="ds-page-header__desc">
            Informasi identitas akun dan pengaturan keamanan kata sandi kamu.
          </p>
        </div>
      </div>
      <div class="ds-page-header__actions">
        <button type="button" class="ds-btn ds-btn--danger" @click="requestLogout">
          <AppIcon name="sign-out" :size="16" />
          <span>Keluar</span>
        </button>
      </div>
    </header>

    <div class="profil-grid">
      <!-- Informasi Akun -->
      <section class="ds-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Informasi Akun</h2>
        </div>

        <div class="ds-card__body">
          <div class="profil-identity">
            <span class="profil-avatar" aria-hidden="true">
              <AppIcon name="user" weight="fill" :size="28" />
            </span>
            <div>
              <div class="ds-h2">{{ authStore.nama || '-' }}</div>
              <div class="ds-code ds-text-secondary">@{{ authStore.username || '-' }}</div>
            </div>
          </div>

          <dl class="ds-dl">
            <div>
              <dt>ID Akun</dt>
              <dd class="ds-code">{{ authStore.user?.id || '-' }}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{{ roleLabel }}</dd>
            </div>
            <div v-if="authStore.role === 'ANGGOTA'">
              <dt>ID Anggota Terikat</dt>
              <dd class="profil-binding">
                <span class="ds-code">{{ authStore.user?.anggotaId || '-' }}</span>
                <RouterLink
                  v-if="authStore.user?.anggotaId"
                  :to="{ name: 'anggota-detail', params: { id: authStore.user.anggotaId } }"
                >
                  Lihat Keanggotaan Saya
                </RouterLink>
              </dd>
            </div>
            <div v-else-if="authStore.role === 'KASIR'">
              <dt>Penugasan Gerai</dt>
              <dd class="ds-code">{{ authStore.user?.geraiId || '-' }}</dd>
            </div>
            <div v-else-if="authStore.role === 'PETUGAS_GUDANG'">
              <dt>Penugasan Gudang</dt>
              <dd class="ds-code">{{ authStore.user?.gudangId || '-' }}</dd>
            </div>
            <div v-else>
              <dt>Cakupan Akses</dt>
              <dd>Operasional koperasi desa</dd>
            </div>
            <div v-if="authStore.user?.createdAt">
              <dt>Terdaftar Pada</dt>
              <dd>{{ tanggalWaktu(authStore.user.createdAt) }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <!-- Ganti Password -->
      <section class="ds-card">
        <div class="ds-card__head">
          <div>
            <h2 class="ds-h3">Ganti Kata Sandi</h2>
            <p class="ds-caption">Perbarui kata sandi akun kamu secara berkala untuk menjaga keamanan.</p>
          </div>
        </div>

        <div class="ds-card__body">
          <form class="password-form" novalidate @submit.prevent="handleUpdatePassword">
            <div class="ds-field" :class="{ 'is-invalid': validationErrors.passwordLama }">
              <label for="passwordLama" class="ds-field__label">
                Password Lama <span class="ds-field__req">*</span>
              </label>
              <input
                id="passwordLama"
                v-model="formPassword.passwordLama"
                type="password"
                class="ds-input"
                placeholder="Masukkan password saat ini"
                :disabled="passwordLoading"
                autocomplete="current-password"
              />
              <div v-if="validationErrors.passwordLama" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.passwordLama }}</span>
              </div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': validationErrors.passwordBaru }">
              <label for="passwordBaru" class="ds-field__label">
                Password Baru <span class="ds-field__req">*</span>
              </label>
              <input
                id="passwordBaru"
                v-model="formPassword.passwordBaru"
                type="password"
                class="ds-input"
                placeholder="Minimal 8 karakter"
                :disabled="passwordLoading"
                autocomplete="new-password"
              />
              <div class="ds-field__hint">Password baru harus terdiri dari minimal 8 karakter.</div>
              <div v-if="validationErrors.passwordBaru" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.passwordBaru }}</span>
              </div>
            </div>

            <div class="ds-field" :class="{ 'is-invalid': validationErrors.konfirmasiPasswordBaru }">
              <label for="konfirmasiPasswordBaru" class="ds-field__label">
                Konfirmasi Password Baru <span class="ds-field__req">*</span>
              </label>
              <input
                id="konfirmasiPasswordBaru"
                v-model="formPassword.konfirmasiPasswordBaru"
                type="password"
                class="ds-input"
                placeholder="Ulangi password baru"
                :disabled="passwordLoading"
                autocomplete="new-password"
              />
              <div v-if="validationErrors.konfirmasiPasswordBaru" class="ds-field__error">
                <AppIcon name="warning" :size="14" />
                <span>{{ validationErrors.konfirmasiPasswordBaru }}</span>
              </div>
            </div>

            <div class="ds-form-actions">
              <button
                type="submit"
                class="ds-btn ds-btn--primary"
                :disabled="passwordLoading"
                :aria-busy="passwordLoading"
              >
                <AppIcon name="check" :size="16" />
                <span>Perbarui Password</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.profil-grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: var(--mb-space-6);
  align-items: start;
}

@media (max-width: 1023px) {
  .profil-grid {
    grid-template-columns: 1fr;
  }
}

.profil-identity {
  display: flex;
  align-items: center;
  gap: var(--mb-space-4);
  padding-bottom: var(--mb-space-5);
  margin-bottom: var(--mb-space-3);
  border-bottom: 1px solid var(--mb-border);
}

.profil-avatar {
  width: 56px;
  height: 56px;
  border-radius: var(--mb-radius-full);
  display: grid;
  place-items: center;
  flex: none;
  background: var(--mb-primary-soft);
  color: var(--mb-primary);
}

.profil-binding {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--mb-space-1);
}

.password-form {
  display: grid;
  gap: var(--mb-space-4);
}
</style>
