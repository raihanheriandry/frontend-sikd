<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import { useAccess } from '@/composables/useAccess'
import { useToast } from '@/composables/useToast'
import { getDaftarGerai, nonaktifkanGerai, type GeraiItem } from '@/modules/kd3/api'
import ConfirmDialog from '../components/ConfirmDialog.vue'

const { canWrite } = useAccess()
const toast = useToast()
const rows = ref<GeraiItem[]>([])
const searchInput = ref('')
const status = ref('ALL')
const loading = ref(false)
const error = ref('')
const dialogOpen = ref(false)
const processing = ref(false)
const target = ref<GeraiItem | null>(null)

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await getDaftarGerai({
      search: searchInput.value.trim() || undefined,
      status: status.value === 'ALL' ? undefined : status.value === 'AKTIF',
    })
  } catch {
    error.value = 'Data gerai belum dapat diambil. Periksa koneksi backend, lalu coba lagi.'
  } finally {
    loading.value = false
  }
}
function askDeactivate(item: GeraiItem) {
  target.value = item
  dialogOpen.value = true
}
async function deactivate() {
  if (!target.value) return
  processing.value = true
  try {
    await nonaktifkanGerai(target.value.id)
    dialogOpen.value = false
    toast.success('Gerai berhasil dinonaktifkan', target.value.nama)
    target.value = null
    await load()
  } catch {
    error.value = 'Gerai gagal dinonaktifkan. Silakan coba lagi.'
  } finally {
    processing.value = false
  }
}
onMounted(load)
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon"><svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd3" /></svg></div>
        <div>
          <ol class="ds-breadcrumb"><li>Gerai &amp; Persediaan</li><li aria-current="page">Daftar Gerai</li></ol>
          <h1 class="ds-h1">Daftar Gerai</h1>
          <p class="ds-page-header__desc">Kelola dan pantau informasi gerai koperasi.</p>
        </div>
      </div>
    </header>

    <section class="ds-table-card">
      <div class="ds-toolbar">
        <form class="ds-search ds-toolbar__search" @submit.prevent="load">
          <AppIcon name="magnifying-glass" :size="16" />
          <input v-model="searchInput" class="ds-input" placeholder="Cari kode, nama, atau alamat gerai" aria-label="Cari gerai" />
        </form>
        <div class="ds-toolbar__filters">
          <select v-model="status" class="ds-select" aria-label="Filter status gerai">
            <option value="ALL">Semua Status</option>
            <option value="AKTIF">Aktif</option>
            <option value="NONAKTIF">Nonaktif</option>
          </select>
          <button class="ds-btn ds-btn--secondary ds-btn--sm" type="button" @click="load">Cari</button>
        </div>
      </div>

      <div v-if="loading" class="ds-empty"><p>Memuat daftar gerai...</p></div>
      <div v-else-if="error" class="ds-empty ds-empty--error">
        <AppIcon name="cloud-slash" :size="32" />
        <h2 class="ds-h3">Gagal memuat daftar gerai</h2>
        <p class="ds-body">{{ error }}</p>
        <button class="ds-btn ds-btn--primary" @click="load">Coba Lagi</button>
      </div>
      <div v-else-if="rows.length === 0" class="ds-empty">
        <h2 class="ds-h3">Tidak ada gerai ditemukan</h2>
        <p class="ds-body">Coba ubah kata kunci atau filter status.</p>
      </div>
      <div v-else class="ds-table-wrap">
        <table class="ds-table">
          <thead><tr><th>No</th><th>Kode Gerai</th><th>Nama Gerai</th><th>Alamat</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            <tr v-for="(item,index) in rows" :key="item.id">
              <td>{{ index + 1 }}</td>
              <td class="ds-code">{{ item.kodeGerai }}</td>
              <td class="ds-cell-main">{{ item.nama }}</td>
              <td>{{ item.alamat || '-' }}</td>
              <td><StatusBadge :code="item.statusAktif ? 'AKTIF' : 'NONAKTIF'" /></td>
              <td>
                <div class="ds-table-actions">
                  <RouterLink class="ds-btn ds-btn--secondary ds-btn--sm" :to="`/gerai/${item.id}`">Detail</RouterLink>
                  <RouterLink v-if="canWrite && item.statusAktif" class="ds-btn ds-btn--secondary ds-btn--sm" :to="`/gerai/${item.id}/update`">Ubah</RouterLink>
                  <button v-if="canWrite && item.statusAktif" class="ds-btn ds-btn--danger ds-btn--sm" type="button" @click="askDeactivate(item)">Nonaktifkan</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <ConfirmDialog
      v-model:open="dialogOpen"
      title="Nonaktifkan gerai?"
      :message="target ? `Gerai ${target.nama} akan dinonaktifkan dan tidak dapat digunakan untuk transaksi baru.` : ''"
      danger
      confirm-label="Ya, Nonaktifkan"
      :loading="processing"
      @confirm="deactivate"
    />
  </div>
</template>