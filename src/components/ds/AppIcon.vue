<!-- =====================================================================
     SIKopDes Merah Biru — Ikon antarmuka (Phosphor)
     File: src/components/ds/AppIcon.vue
     Pakai: <AppIcon name="receipt" />  atau  <AppIcon name="house" weight="fill" />
     Nama ikon sama dengan field `icon` di src/config/menu.ts.
     Butuh ikon baru? tambahkan import + entri MAP di bawah (MR Tim DS).
     ===================================================================== -->
<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  PhArrowLeft, PhArrowsDownUp, PhBank, PhBell, PhCalendarBlank, PhCaretDown, PhChartBar, PhCheck, PhClock,
  PhCloudSlash, PhDownloadSimple, PhFileText, PhGear, PhHandCoins, PhHouse, PhInfo, PhKey, PhList, PhMagnifyingGlass,
  PhMapTrifold, PhMoney, PhPackage, PhPencilSimple, PhPlus, PhPrinter, PhQuestion, PhReceipt, PhSignOut, PhStorefront,
  PhTag, PhTrash, PhTruck, PhUser, PhUserCircle, PhUsers, PhUsersThree, PhWallet, PhWarehouse, PhWarning, PhX,
} from '@phosphor-icons/vue'

const MAP: Record<string, Component> = {
  'arrow-left': PhArrowLeft, 'arrows-down-up': PhArrowsDownUp, bank: PhBank, bell: PhBell, 'calendar-blank': PhCalendarBlank,
  'caret-down': PhCaretDown, 'chart-bar': PhChartBar, check: PhCheck, clock: PhClock, 'cloud-slash': PhCloudSlash,
  'download-simple': PhDownloadSimple, 'file-text': PhFileText, gear: PhGear, 'hand-coins': PhHandCoins, house: PhHouse,
  info: PhInfo, key: PhKey, list: PhList, 'magnifying-glass': PhMagnifyingGlass, 'map-trifold': PhMapTrifold, money: PhMoney,
  package: PhPackage, 'pencil-simple': PhPencilSimple, plus: PhPlus, printer: PhPrinter, receipt: PhReceipt,
  'sign-out': PhSignOut, storefront: PhStorefront, tag: PhTag, trash: PhTrash, truck: PhTruck, user: PhUser, 'user-circle': PhUserCircle,
  users: PhUsers, 'users-three': PhUsersThree, wallet: PhWallet, warehouse: PhWarehouse, warning: PhWarning, x: PhX,
}

const props = withDefaults(defineProps<{ name: string; weight?: 'regular' | 'fill' | 'bold'; size?: number | string }>(), {
  weight: 'regular',
  size: 20,
})
const icon = computed(() => MAP[props.name] ?? PhQuestion)
</script>

<template>
  <component :is="icon" :weight="weight" :size="size" aria-hidden="true" />
</template>
