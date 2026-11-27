<!-- =====================================================================
     SIKopDes Merah Biru — Pop-up error global (Tahap 5)
     File: src/components/ds/ErrorDialog.vue
     Dipasang SEKALI di AppLayout.vue: <ErrorDialog />
     Dibuka otomatis oleh interceptor di src/api/http.ts. Butuh sprite (#s-danger) dari src/assets/sprite.svg. Isi form di
     belakangnya tidak disentuh, jadi tidak ada data yang hilang.
     ===================================================================== -->
<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { errorDialog } from '@/services/http'
import AppIcon from '@/components/ds/AppIcon.vue'

const tombol = ref<HTMLButtonElement | null>(null)
const err = computed(() => errorDialog.error)
const isUnavailable = computed(() => [502, 503, 504, 0].includes(err.value?.status ?? -1))

function tutup() {
  errorDialog.open = false
}
function cobaLagi() {
  const fn = errorDialog.retry
  tutup()
  fn?.()
}

watch(() => errorDialog.open, async (open) => {
  if (open) { await nextTick(); tombol.value?.focus() }
})
</script>

<template>
  <div v-if="errorDialog.open && err" class="ds-overlay" @click.self="tutup" @keydown.esc="tutup">
    <div class="ds-modal ds-modal--center" role="alertdialog" aria-modal="true" aria-labelledby="err-judul" aria-describedby="err-pesan">
      <div class="ds-modal__head">
        <span v-if="isUnavailable" class="ds-empty__icon" style="margin: 0; background: var(--mb-tone-warning-bg); color: var(--mb-tone-warning-fg)">
          <AppIcon name="cloud-slash" :size="28" />
        </span>
        <svg v-else class="ds-modal__icon ds-status-icon ds-status-icon--danger" aria-hidden="true"><use href="#s-danger" /></svg>
        <h3 id="err-judul">{{ err.judul }}</h3>
      </div>
      <div class="ds-modal__body">
        <p id="err-pesan" style="margin: 0">{{ err.pesan }}</p>
      </div>
      <div class="ds-modal__foot">
        <template v-if="errorDialog.retry">
          <button class="ds-btn ds-btn--secondary" type="button" @click="tutup">Tutup</button>
          <button ref="tombol" class="ds-btn ds-btn--primary" type="button" @click="cobaLagi">Coba lagi</button>
        </template>
        <button v-else ref="tombol" class="ds-btn ds-btn--primary" type="button" @click="tutup">
          {{ err.fieldErrors ? 'Perbaiki isian' : 'Tutup' }}
        </button>
      </div>
    </div>
  </div>
</template>
