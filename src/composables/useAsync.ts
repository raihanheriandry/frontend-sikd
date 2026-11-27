/* =====================================================================
   SIKopDes Merah Biru — Empat state data (Tahap 5)
   File: src/composables/useAsync.ts
   Setiap halaman data WAJIB memakai ini supaya state loading, kosong,
   error, dan sukses seragam di 5 modul.

   Contoh:
     const { data, state, run } = useAsync(() => tagihanApi.daftar(filter.value), { immediate: true })
     <DataTable v-if="state === 'success'" :rows="data.items" />
     <EmptyState v-else-if="state === 'empty'" ... />
   ===================================================================== */
import { computed, ref, shallowRef, type Ref } from 'vue'
import type { AppError } from '@/services/http'

export type AsyncState = 'idle' | 'loading' | 'success' | 'empty' | 'error'

interface Options<T> {
  /** langsung jalan saat komponen dibuat */
  immediate?: boolean
  /** cara menentukan data kosong; default: array kosong atau { items: [] } */
  isEmpty?: (data: T) => boolean
}

function defaultEmpty(data: unknown): boolean {
  if (Array.isArray(data)) return data.length === 0
  if (data && typeof data === 'object' && 'items' in data && Array.isArray((data as { items: unknown[] }).items))
    return (data as { items: unknown[] }).items.length === 0
  return data === null || data === undefined
}

export function useAsync<T>(fn: () => Promise<T>, opts: Options<T> = {}) {
  const data = shallowRef<T | null>(null) as Ref<T | null>
  const error = ref<AppError | null>(null)
  const loading = ref(false)
  const isEmpty = opts.isEmpty ?? defaultEmpty
  let seq = 0

  const state = computed<AsyncState>(() => {
    if (loading.value) return 'loading'
    if (error.value) return 'error'
    if (data.value === null) return 'idle'
    return isEmpty(data.value) ? 'empty' : 'success'
  })

  async function run(): Promise<T | null> {
    const id = ++seq // abaikan respons lama bila filter berubah cepat
    loading.value = true
    error.value = null
    try {
      const res = await fn()
      if (id === seq) data.value = res
      return res
    } catch (e) {
      if (id === seq) error.value = e as AppError
      return null
    } finally {
      if (id === seq) loading.value = false
    }
  }

  if (opts.immediate) void run()

  return { data, error, loading, state, run, retry: run }
}
