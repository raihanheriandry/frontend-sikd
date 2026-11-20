<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { apiService, type AkunResponse } from '@/services/api'

const akunList = ref<AkunResponse[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

// Filters
const search = ref('')
const selectedRole = ref('ALL')
const selectedStatus = ref('ALL')

const roleOptions = [
  { value: 'ALL', label: 'Semua Role' },
  { value: 'ADMIN', label: 'ADMIN' },
  { value: 'PENGURUS', label: 'PENGURUS' },
  { value: 'KASIR', label: 'KASIR' },
  { value: 'PETUGAS_GUDANG', label: 'PETUGAS GUDANG' },
  { value: 'ANGGOTA', label: 'ANGGOTA' },
]

const statusOptions = [
  { value: 'ALL', label: 'Semua Status' },
  { value: 'true', label: 'Aktif' },
  { value: 'false', label: 'Nonaktif' },
]

const fetchAkun = async () => {
  loading.value = true
  error.value = null
  try {
    const isAktifParam =
      selectedStatus.value === 'ALL' ? undefined : selectedStatus.value === 'true'

    const res = await apiService.getAllAkun(
      selectedRole.value === 'ALL' ? undefined : selectedRole.value,
      isAktifParam,
    )
    akunList.value = res.data.data
  } catch (err: any) {
    error.value = err.response?.data?.message || err.message || 'Gagal memuat daftar akun'
  } finally {
    loading.value = false
  }
}

// Client-side search filtering by username and name
const filteredAkunList = computed(() => {
  if (!search.value.trim()) return akunList.value
  const q = search.value.toLowerCase().trim()
  return akunList.value.filter(
    (a) =>
      a.username.toLowerCase().includes(q) ||
      a.nama.toLowerCase().includes(q) ||
      a.id.toLowerCase().includes(q),
  )
})

const resetFilter = () => {
  search.value = ''
  selectedRole.value = 'ALL'
  selectedStatus.value = 'ALL'
  fetchAkun()
}

const getRoleBadgeClass = (role: string) => {
  switch (role) {
    case 'ADMIN':
      return 'bg-dark text-white'
    case 'PENGURUS':
      return 'bg-danger text-white'
    case 'KASIR':
      return 'bg-warning text-dark'
    case 'PETUGAS_GUDANG':
      return 'bg-info text-dark'
    case 'ANGGOTA':
      return 'bg-success text-white'
    default:
      return 'bg-secondary text-white'
  }
}

onMounted(() => {
  fetchAkun()
})
</script>

<template>
  <div class="akun-list-view">
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
      <div>
        <h3 class="fw-bold mb-1">Daftar Akun Pengguna SIKopDes</h3>
        <p class="text-muted mb-0">
          Kelola kredensial akun dan peran otorisasi sistem koperasi desa
        </p>
      </div>
      <div>
        <RouterLink to="/akun/create" class="btn btn-primary fw-semibold shadow-sm">
          + Tambah Akun Baru
        </RouterLink>
      </div>
    </div>

    <!-- Filter Card -->
    <div class="card border-0 shadow-sm mb-4">
      <div class="card-body p-3">
        <div class="row g-2 align-items-end">
          <!-- Search Bar -->
          <div class="col-12 col-md-5">
            <label class="form-label text-muted small mb-1 fw-semibold">Pencarian Akun</label>
            <div class="input-group">
              <span class="input-group-text"><i class="bi bi-search"></i></span>
              <input
                type="text"
                class="form-control border-start-0"
                placeholder="Cari Username, Nama, atau ID..."
                v-model="search"
              />
            </div>
          </div>

          <!-- Role Filter -->
          <div class="col-6 col-md-3">
            <label class="form-label text-muted small mb-1 fw-semibold">Peran (Role)</label>
            <select class="form-select" v-model="selectedRole" @change="fetchAkun">
              <option v-for="opt in roleOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>

          <!-- Status Filter -->
          <div class="col-6 col-md-2">
            <label class="form-label text-muted small mb-1 fw-semibold">Status</label>
            <select class="form-select" v-model="selectedStatus" @change="fetchAkun">
              <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>

          <!-- Reset Button -->
          <div class="col-12 col-md-2 d-flex justify-content-end gap-2">
            <button class="btn btn-outline-secondary w-100" @click="resetFilter">Reset</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="alert alert-danger alert-dismissible fade show" role="alert">
      {{ error }}
      <button type="button" class="btn-close" @click="error = null"></button>
    </div>

    <!-- Table Card -->
    <div class="card border-0 shadow-sm">
      <div class="card-body p-0">
        <!-- Loading -->
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-danger" role="status">
            <span class="visually-hidden">Memuat data...</span>
          </div>
          <p class="mt-2 text-muted small">Memuat daftar akun...</p>
        </div>

        <!-- Empty State -->
        <div v-else-if="filteredAkunList.length === 0" class="text-center py-5 text-muted">
          <p class="mt-2 mb-1 fw-semibold">Tidak ada akun yang sesuai dengan filter pencarian.</p>
          <button class="btn btn-sm btn-outline-primary mt-2" @click="resetFilter">
            Reset Filter
          </button>
        </div>

        <!-- Table -->
        <div v-else class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th scope="col" class="text-center" style="width: 50px">No</th>
                <th scope="col">ID Akun</th>
                <th scope="col">Username</th>
                <th scope="col">Nama Lengkap</th>
                <th scope="col">Role</th>
                <th scope="col">Penugasan / Terkait</th>
                <th scope="col" class="text-center">Status</th>
                <th scope="col" class="text-center" style="width: 90px">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(akun, index) in filteredAkunList" :key="akun.id">
                <td class="text-center text-muted small">{{ index + 1 }}</td>
                <td class="fw-semibold font-monospace text-primary">{{ akun.id }}</td>
                <td class="fw-bold font-monospace">{{ akun.username }}</td>
                <td>{{ akun.nama }}</td>
                <td>
                  <span class="badge" :class="getRoleBadgeClass(akun.role)">
                    {{ akun.role }}
                  </span>
                </td>
                <td class="small">
                  <span
                    v-if="akun.role === 'ANGGOTA' && akun.anggotaId"
                    class="badge bg-light text-dark border font-monospace"
                  >
                    Anggota: {{ akun.anggotaId }}
                  </span>
                  <span
                    v-else-if="akun.role === 'KASIR' && akun.geraiId"
                    class="badge bg-light text-dark border font-monospace"
                  >
                    Gerai: {{ akun.geraiId }}
                  </span>
                  <span
                    v-else-if="akun.role === 'PETUGAS_GUDANG' && akun.gudangId"
                    class="badge bg-light text-dark border font-monospace"
                  >
                    Gudang: {{ akun.gudangId }}
                  </span>
                  <span v-else class="text-muted">-</span>
                </td>
                <td class="text-center">
                  <span
                    class="badge"
                    :class="akun.isAktif ? 'bg-success text-white' : 'bg-danger text-white'"
                  >
                    {{ akun.isAktif ? 'Aktif' : 'Nonaktif' }}
                  </span>
                </td>
                <td class="text-center">
                  <RouterLink :to="`/akun/${akun.id}`" class="btn btn-sm btn-outline-primary">
                    Detail
                  </RouterLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div
        v-if="filteredAkunList.length > 0"
        class="card-footer bg-white border-top text-muted small d-flex justify-content-between align-items-center"
      >
        <span
          >Menampilkan <strong>{{ filteredAkunList.length }}</strong> akun pengguna.</span
        >
      </div>
    </div>
  </div>
</template>
