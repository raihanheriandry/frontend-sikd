/* =====================================================================
   SIKopDes — Tipe meta rute bersama
   File: src/router/meta.ts
   Dipakai rute KD1 (router/index.ts) dan rute modul (router/routes/kdX.ts).
   ===================================================================== */
import type { Access, ModuleKey, Role } from '@/config/menu'

/** Pola halaman (template di docs/design/tahap4-template.html) */
export type PageKind = 'home' | 'list' | 'detail' | 'form' | 'wizard' | 'stats' | 'doc'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    guestOnly?: boolean
    roles?: Role[]
    /** halaman tanpa sidebar: login, 403, 404 */
    bare?: boolean
    /** halaman lama berbasis Bootstrap; dihapus per halaman setelah pindah ke kelas ds-* */
    legacy?: boolean
    module?: ModuleKey
    /** key menu sidebar yang disorot saat halaman ini aktif, format <modul>.<menu> */
    menuKey?: string
    access?: Partial<Record<Role, Access>>
    kind?: PageKind
  }
}
