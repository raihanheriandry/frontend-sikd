/* =====================================================================
   SIKopDes Merah Biru — Menu sidebar & hak akses
   File: src/config/menu.ts
   Menu tiap modul ada di src/config/menu/<modul>.ts (export default MenuGroup)
   dan dimuat otomatis. Tiap PIC cukup menambah file modulnya sendiri.
   Menu yang tidak boleh diakses role tersebut tidak dirender.
   ===================================================================== */
import type { Role } from '@/services/api'

export type { Role }

/** K = kelola penuh, L = lihat saja, S = kelola (gerai/gudang sendiri),
 *  SL = lihat (gerai/gudang sendiri), M = data milik sendiri (ANGGOTA, profil) */
export type Access = 'K' | 'L' | 'S' | 'SL' | 'M'

export type ModuleKey = 'umum' | 'kd1' | 'kd2' | 'kd3' | 'kd4' | 'kd5'

/** Data akun yang dipakai sebagai parameter :id pada menu milik sendiri */
export type ScopeParam = 'anggotaId' | 'gudangId' | 'geraiId'

export interface MenuItem {
  key: string
  /** key menu yang disorot (default = key). Dipakai bila dua entri menuju menu yang sama. */
  match?: string
  label: string
  /** nama rute Vue Router */
  to: string
  /** nama ikon Phosphor (weight regular; fill saat aktif) */
  icon: string
  access: Partial<Record<Role, Access>>
  /** bila diisi, :id rute diambil dari data akun ini; menu disembunyikan bila kosong */
  param?: ScopeParam
}

export interface MenuGroup {
  module: ModuleKey
  label: string
  /** id ikon 3D di sprite (x3d-<id>) */
  icon3d: string
  items: MenuItem[]
}

const ORDER: ModuleKey[] = ['umum', 'kd1', 'kd2', 'kd3', 'kd4', 'kd5']
const files = import.meta.glob<{ default: MenuGroup }>('./menu/*.ts', { eager: true })

export const MENU: MenuGroup[] = Object.values(files)
  .map((f) => f.default)
  .sort((a, b) => ORDER.indexOf(a.module) - ORDER.indexOf(b.module))

export interface Session {
  role: Role | null
  anggotaId?: string | null
  gudangId?: string | null
  geraiId?: string | null
}

/** Menu yang terlihat untuk satu sesi. Grup tanpa item tidak ikut. */
export function menuForRole(s: Session): MenuGroup[] {
  const role = s.role
  if (!role) return []
  return MENU.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.access[role] !== undefined && (!i.param || !!s[i.param])),
  })).filter((g) => g.items.length > 0)
}

/** Tujuan RouterLink untuk satu item menu */
export function menuLink(i: MenuItem, s: Session) {
  return i.param ? { name: i.to, params: { id: s[i.param] as string } } : { name: i.to }
}
