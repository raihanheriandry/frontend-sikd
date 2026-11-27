/* =====================================================================
   SIKopDes Merah Biru — Toast (hanya untuk kabar baik / info ringan)
   File: src/composables/useToast.ts
   Pakai: const toast = useToast(); toast.success('Pengajuan terkirim', 'PGJ-2026-00119')
   Region toast dipasang sekali di AppLayout.vue. Error TIDAK memakai toast.
   ===================================================================== */
import { reactive } from 'vue'

export interface ToastItem { id: number; tone: 'success' | 'info'; title: string; text?: string }

export const toasts = reactive<ToastItem[]>([])
let seq = 0

export function dismissToast(id: number) {
  const i = toasts.findIndex((t) => t.id === id)
  if (i >= 0) toasts.splice(i, 1)
}

function push(tone: ToastItem['tone'], title: string, text?: string) {
  const id = ++seq
  toasts.push({ id, tone, title, text })
  setTimeout(() => dismissToast(id), 4000)
}

export function useToast() {
  return {
    success: (title: string, text?: string) => push('success', title, text),
    info: (title: string, text?: string) => push('info', title, text),
  }
}
