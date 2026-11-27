/* =====================================================================
   SIKopDes Merah Biru — Hak akses di dalam halaman (Tahap 5)
   File: src/composables/useAccess.ts
   Membaca meta.access dari rute aktif (Tahap 3) + role pengguna.
   ATURAN: tombol tulis (Tambah, Ubah, Setujui, Hapus, ...) dibungkus
   v-if="canWrite". JANGAN memakai :disabled untuk menyembunyikan hak akses.

   Contoh:
     const { canWrite, isScoped, scopeLabel } = useAccess()
     <BaseButton v-if="canWrite" variant="primary">Terbitkan Tagihan</BaseButton>
   ===================================================================== */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import type { Access } from '@/config/menu'
import { useAuthStore } from '@/stores/auth'

export function useAccess() {
  const route = useRoute()
  const auth = useAuthStore()

  const access = computed<Access | undefined>(() => (auth.role ? route.meta.access?.[auth.role] : undefined))

  return {
    access,
    /** boleh membuat/mengubah data di halaman ini */
    canWrite: computed(() => access.value === 'K' || access.value === 'S' || (access.value === 'M' && route.meta.kind === 'form')),
    /** hanya boleh melihat */
    readOnly: computed(() => access.value === 'L' || access.value === 'SL'),
    /** data dibatasi gerai/gudang sendiri: sembunyikan filter pilih gerai/gudang */
    isScoped: computed(() => access.value === 'S' || access.value === 'SL'),
    /** data milik pengguna sendiri (ANGGOTA, profil) */
    isOwn: computed(() => access.value === 'M'),
  }
}
