<!-- =====================================================================
     SIKopDes Merah Biru — Dialog konfirmasi keluar (logout)
     File: src/components/ds/LogoutConfirmDialog.vue
     Dipasang SEKALI di AppLayout.vue: <LogoutConfirmDialog />
     Dibuka lewat requestLogout() dari sidebar, dropdown profil, atau ProfilView.
     ===================================================================== -->
<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { closeLogoutConfirm, useLogoutConfirm } from '@/composables/useLogoutConfirm'
import AppIcon from '@/components/ds/AppIcon.vue'

const auth = useAuthStore()
const router = useRouter()
const { isOpen } = useLogoutConfirm()

const cancelBtn = ref<HTMLButtonElement | null>(null)

function tutup() {
  closeLogoutConfirm()
}

function konfirmasiKeluar() {
  closeLogoutConfirm()
  auth.logout()
  // replace: setelah logout tombol back tidak membuka halaman sebelumnya (PBI-FE-KD1-03)
  router.replace('/login')
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && isOpen.value) {
    tutup()
  }
}

watch(isOpen, async (open) => {
  if (open) {
    window.addEventListener('keydown', onKeydown)
    await nextTick()
    cancelBtn.value?.focus()
  } else {
    window.removeEventListener('keydown', onKeydown)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div v-if="isOpen" class="ds-overlay" @click.self="tutup">
    <div
      class="ds-modal ds-modal--center"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="logout-judul"
      aria-describedby="logout-pesan"
    >
      <div class="ds-modal__head">
        <span
          class="ds-empty__icon"
          style="margin: 0; background: var(--mb-tone-danger-bg); color: var(--mb-tone-danger-fg)"
        >
          <AppIcon name="sign-out" :size="28" />
        </span>
        <h3 id="logout-judul">Keluar dari SIKopDes?</h3>
      </div>
      <div class="ds-modal__body">
        <p id="logout-pesan" style="margin: 0">
          Apakah kamu yakin ingin keluar dari akun
          <strong v-if="auth.nama">{{ auth.nama }}</strong>
          <template v-else>ini</template>? Kamu perlu masuk kembali untuk mengakses aplikasi.
        </p>
      </div>
      <div class="ds-modal__foot">
        <button ref="cancelBtn" class="ds-btn ds-btn--secondary" type="button" @click="tutup">
          Batal
        </button>
        <button class="ds-btn ds-btn--danger" type="button" @click="konfirmasiKeluar">
          <AppIcon name="sign-out" :size="16" />
          <span>Ya, Keluar</span>
        </button>
      </div>
    </div>
  </div>
</template>
