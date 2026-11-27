<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { apiService, type AkunResponse, type Role } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { useToast } from '@/composables/useToast'
import { tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const route = useRoute()
const authStore = useAuthStore()
const { canWrite } = useAccess()
const toast = useToast()

const akunId = computed(() => route.params.id as string)
const actionLoading = ref(false)
const showDeactivateModal = ref(false)

const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Admin',
  PENGURUS: 'Pengurus',
  KASIR: 'Kasir',
  PETUGAS_GUDANG: 'Petugas Gudang',
  ANGGOTA: 'Anggota',
}

const {
  data: akun,
  state,
  retry,
} = useAsync<AkunResponse>(
  async () => {
    const res = await apiService.getAkunById(akunId.value)
    return res.data.data
  },
  { immediate: true, isEmpty: (d) => !d },
)

const isSelfAccount = computed(() => {
  if (!akun.value || !authStore.user) return false
  return akun.value.id === authStore.user.id || akun.value.username === authStore.user.username
})

const handleDeactivate = async () => {
  if (!akun.value) return
  actionLoading.value = true
  try {
    await apiService.deleteAkun(akunId.value)
    toast.success('Akun dinonaktifkan', `Akun ${akun.value.username} tidak lagi dapat login.`)
    showDeactivateModal.value = false
    await retry()
  } catch {
    // Pop-up ErrorDialog dibuka otomatis oleh interceptor api.ts
  } finally {
    actionLoading.value = false
  }
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && showDeactivateModal.value && !actionLoading.value) {
    showDeactivateModal.value = false
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <div class="akun-detail-page">
    <header class="ds-page-header ds-page-header--mod ds-mod">
      <div class="ds-page-header__main">
        <RouterLink
          :to="{ name: 'akun-list' }"
          class="ds-icon-btn"
          aria-label="Kembali ke Daftar Akun"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div>
          <ol class="ds-breadcrumb">
            <li>Umum</li>
            <li><RouterLink :to="{ name: 'akun-list' }">Akun Pengguna</RouterLink></li>
            <li aria-current="page">{{ akun?.id || akunId }}</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">{{ akun?.nama || 'Detail Akun' }}</h1>
            <StatusBadge v-if="akun" :code="akun.isAktif ? 'AKTIF' : 'NONAKTIF'" />
          </div>
          <p v-if="akun" class="ds-page-header__desc ds-code">
            {{ akun.id }} · @{{ akun.username }}
          </p>
        </div>
      </div>

      <div v-if="canWrite && akun" class="ds-page-header__actions">
        <RouterLink
          :to="{ name: 'akun-update', params: { id: akun.id } }"
          class="ds-btn ds-btn--primary"
        >
          <AppIcon name="pencil-simple" :size="16" />
          <span>Ubah Akun</span>
        </RouterLink>

        <button
          v-if="!isSelfAccount && akun.isAktif"
          type="button"
          class="ds-btn ds-btn--danger"
          @click="showDeactivateModal = true"
        >
          <span>Nonaktifkan Akun</span>
        </button>
      </div>
    </header>

    <!-- Loading -->
    <div v-if="state === 'loading'" class="detail-grid">
      <section class="ds-card">
        <div class="ds-card__body detail-skeleton">
          <span v-for="n in 5" :key="n" class="ds-skeleton" style="width: 70%; height: 16px" />
        </div>
      </section>
      <section class="ds-card">
        <div class="ds-card__body detail-skeleton">
          <span v-for="n in 3" :key="n" class="ds-skeleton" style="width: 65%; height: 16px" />
        </div>
      </section>
    </div>

    <!-- Error -->
    <section v-else-if="state === 'error'" class="ds-card">
      <div class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat detail akun</h2>
        <p class="ds-body">Data akun tidak dapat dimuat saat ini. Coba muat ulang halaman.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>
    </section>

    <!-- Success -->
    <div v-else-if="akun" class="detail-stack">
      <div v-if="isSelfAccount" class="ds-alert ds-alert--info" role="status">
        <AppIcon name="user-circle" />
        <div>
          Ini adalah akun yang sedang kamu gunakan saat ini. Akun sendiri tidak dapat dinonaktifkan
          dari halaman ini.
        </div>
      </div>

      <div class="detail-grid">
        <section class="ds-card">
          <div class="ds-card__head">
            <h2 class="ds-h3">Informasi Kredensial &amp; Otorisasi</h2>
          </div>
          <div class="ds-card__body">
            <dl class="ds-dl">
              <div>
                <dt>ID Akun</dt>
                <dd class="ds-code">{{ akun.id }}</dd>
              </div>
              <div>
                <dt>Username</dt>
                <dd class="ds-code">@{{ akun.username }}</dd>
              </div>
              <div>
                <dt>Nama Lengkap</dt>
                <dd>{{ akun.nama }}</dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{{ ROLE_LABEL[akun.role] ?? akun.role }}</dd>
              </div>
              <div>
                <dt>Status Akses</dt>
                <dd><StatusBadge :code="akun.isAktif ? 'AKTIF' : 'NONAKTIF'" /></dd>
              </div>
              <div>
                <dt>Dibuat Pada</dt>
                <dd>{{ tanggalWaktu(akun.createdAt) }}</dd>
              </div>
              <div>
                <dt>Terakhir Diperbarui</dt>
                <dd>{{ tanggalWaktu(akun.updatedAt) }}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section class="ds-card">
          <div class="ds-card__head">
            <h2 class="ds-h3">Entitas Penugasan Terkait</h2>
          </div>
          <div class="ds-card__body">
            <dl v-if="akun.role === 'ANGGOTA'" class="ds-dl">
              <div>
                <dt>ID Anggota</dt>
                <dd class="detail-link-col">
                  <span class="ds-code">{{ akun.anggotaId || '-' }}</span>
                  <RouterLink
                    v-if="akun.anggotaId"
                    :to="{ name: 'anggota-detail', params: { id: akun.anggotaId } }"
                  >
                    Lihat Data Anggota
                  </RouterLink>
                </dd>
              </div>
            </dl>

            <dl v-else-if="akun.role === 'KASIR'" class="ds-dl">
              <div>
                <dt>Penugasan Gerai (KD3)</dt>
                <dd class="ds-code">{{ akun.geraiId || '-' }}</dd>
              </div>
            </dl>

            <dl v-else-if="akun.role === 'PETUGAS_GUDANG'" class="ds-dl">
              <div>
                <dt>Penugasan Gudang (KD4)</dt>
                <dd class="ds-code">{{ akun.gudangId || '-' }}</dd>
              </div>
            </dl>

            <div v-else class="ds-alert ds-alert--info">
              <AppIcon name="key" />
              <div>
                Role <strong>{{ ROLE_LABEL[akun.role] ?? akun.role }}</strong> tidak terikat pada
                gerai, gudang, atau anggota tertentu.
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- Modal Konfirmasi Nonaktifkan Akun -->
    <div
      v-if="showDeactivateModal"
      class="ds-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deactivate-modal-title"
      @click.self="!actionLoading && (showDeactivateModal = false)"
    >
      <div class="ds-modal">
        <div class="ds-modal__head">
          <h3 id="deactivate-modal-title" class="ds-h3">Nonaktifkan Akun</h3>
          <button
            type="button"
            class="ds-icon-btn ds-icon-btn--plain"
            aria-label="Tutup dialog"
            :disabled="actionLoading"
            @click="showDeactivateModal = false"
          >
            <AppIcon name="x" :size="16" />
          </button>
        </div>

        <div class="ds-modal__body">
          <p class="ds-body">
            Apakah kamu yakin ingin menonaktifkan akun <strong>{{ akun?.username }}</strong> ({{
              akun?.nama
            }})?
          </p>
          <div class="ds-alert ds-alert--warning">
            <AppIcon name="warning" />
            <div>
              Setelah dinonaktifkan, pengguna tidak dapat masuk ke seluruh layanan SIKopDes hingga
              diaktifkan kembali oleh Admin.
            </div>
          </div>
        </div>

        <div class="ds-modal__foot">
          <button
            type="button"
            class="ds-btn ds-btn--secondary"
            :disabled="actionLoading"
            @click="showDeactivateModal = false"
          >
            Batal
          </button>
          <button
            type="button"
            class="ds-btn ds-btn--danger"
            :disabled="actionLoading"
            :aria-busy="actionLoading"
            @click="handleDeactivate"
          >
            Nonaktifkan Akun
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-stack {
  display: grid;
  gap: var(--mb-space-5);
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--mb-space-6);
  align-items: start;
}

@media (max-width: 1023px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
}

.detail-skeleton {
  display: grid;
  gap: var(--mb-space-4);
}

.detail-link-col {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--mb-space-1);
}
</style>
