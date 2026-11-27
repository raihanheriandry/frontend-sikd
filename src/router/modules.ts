import type { RouteRecordRaw } from 'vue-router'
import './meta'

const files = import.meta.glob<{ default: RouteRecordRaw[] }>('./routes/*.ts', { eager: true })

export const modulRoutes: RouteRecordRaw[] = Object.keys(files)
  .sort()
  .flatMap((path) => files[path]?.default ?? [])
