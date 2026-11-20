<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiService, type Simpanan } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { formatDate, formatRupiah, getJenisSimpananBadge } from '@/utils/formatters'

const authStore = useAuthStore()

const simpananList = ref<Simpanan[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

// Filters
const search = ref('')
const jenis = ref('ALL')
const status = ref('ALL')
const periode = ref('')
const nominalMin = ref<number | undefined>(undefined)
const nominalMax = ref<number | undefined>(undefined)

const fetchSimpanan = async () => {
  loading.value = true
  error.value = null
  try {
    const res = await apiService.getAllSimpanan(
      search.value,
      jenis.value,
      periode.value,
      nominalMin.value,
      nominalMax.value,
      status.value,
    )
    simpananList.value = res.data.data
  } catch (err: any) {
    error.value = err.response?.data?.message || err.message || 'Gagal memuat transaksi simpanan'
  } finally {
    loading.value = false
  }
}

const resetFilter = () => {
  search.value = ''
  jenis.value = 'ALL'
  status.value = 'ALL'
  periode.value = ''
  nominalMin.value = undefined
  nominalMax.value = undefined
  fetchSimpanan()
}

onMounted(() => {
  fetchSimpanan()
})
</script>

<template>
  <div class="simpanan-list-view">
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
      <div>
        <h3 class="fw-bold mb-1">
          {{ authStore.isAnggota ? 'Daftar Simpanan Saya' : 'Daftar Transaksi Simpanan' }}
        </h3>
        <p class="text-muted mb-0">
          {{
            authStore.isAnggota
              ? 'Catatan mutasi setoran simpanan pokok, wajib, dan sukarela Anda di koperasi'
              : 'Kelola catatan mutasi setoran simpanan pokok, wajib, dan sukarela anggota koperasi'
          }}
        </p>
      </div>

      <!-- Action Buttons: Hidden for role ANGGOTA as per PBI-FE-KD1-13 -->
      <div v-if="authStore.canManageSimpanan" class="d-flex flex-wrap gap-2">
        <RouterLink to="/simpanan/kepatuhan" class="btn btn-outline-warning text-dark fw-semibold">
          Kepatuhan Simpanan
        </RouterLink>
        <RouterLink to="/simpanan/pokok/create" class="btn btn-outline-primary fw-semibold">
          Catat Simpanan Pokok
        </RouterLink>
        <RouterLink to="/simpanan/create" class="btn btn-success fw-semibold">
          Catat Simpanan Baru
        </RouterLink>
      </div>
    </div>

    <!-- Filter Card -->
    <div class="card border-0 shadow-sm mb-4">
      <div class="card-body p-3">
        <div class="row g-2 align-items-end">
          <!-- Search Bar -->
          <div class="col-12 col-md-3">
            <label class="form-label text-muted small mb-1">Pencarian</label>
            <div class="input-group">
              <span class="input-group-text"><i class="bi bi-search"></i></span>
              <input
                type="text"
                class="form-control border-start-0"
                placeholder="ID, No. Anggota, Nama..."
                v-model="search"
                @keyup.enter="fetchSimpanan"
              />
            </div>
          </div>

          <!-- Filter Jenis -->
          <div class="col-6 col-md-2">
            <label class="form-label text-muted small mb-1">Jenis Simpanan</label>
            <select class="form-select" v-model="jenis" @change="fetchSimpanan">
              <option value="ALL">Semua Jenis</option>
              <option value="POKOK">Pokok</option>
              <option value="WAJIB">Wajib</option>
              <option value="SUKARELA">Sukarela</option>
            </select>
          </div>

          <!-- Filter Status (PBI-FE-KD1-13) -->
          <div class="col-6 col-md-2">
            <label class="form-label text-muted small mb-1">Status Transaksi</label>
            <select class="form-select" v-model="status" @change="fetchSimpanan">
              <option value="ALL">Semua Status</option>
              <option value="AKTIF">Aktif</option>
              <option value="DIBATALKAN">Dibatalkan</option>
            </select>
          </div>

          <!-- Filter Periode -->
          <div class="col-6 col-md-2">
            <label class="form-label text-muted small mb-1">Periode (Wajib)</label>
            <input
              type="text"
              class="form-control font-monospace"
              placeholder="YYYY-MM"
              v-model="periode"
              @keyup.enter="fetchSimpanan"
            />
          </div>

          <!-- Nominal Min -->
          <div class="col-3 col-md-1">
            <label class="form-label text-muted small mb-1">Min (Rp)</label>
            <input
              type="number"
              class="form-control"
              placeholder="Min"
              v-model.number="nominalMin"
              @keyup.enter="fetchSimpanan"
            />
          </div>

          <!-- Nominal Max -->
          <div class="col-3 col-md-1">
            <label class="form-label text-muted small mb-1">Max (Rp)</label>
            <input
              type="number"
              class="form-control"
              placeholder="Max"
              v-model.number="nominalMax"
              @keyup.enter="fetchSimpanan"
            />
          </div>

          <!-- Filter & Reset Buttons -->
          <div class="col-12 col-md-1 d-flex gap-1">
            <button
              class="btn btn-outline-secondary w-50 d-flex align-items-center justify-content-center"
              @click="resetFilter"
              title="Reset Filter"
            >
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
            <button
              class="btn btn-primary w-50 d-flex align-items-center justify-content-center"
              @click="fetchSimpanan"
              title="Terapkan Filter"
            >
              <i class="bi bi-search"></i>
            </button>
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
          <p class="mt-2 text-muted small">Memuat data transaksi simpanan...</p>
        </div>

        <!-- Empty State -->
        <div v-else-if="simpananList.length === 0" class="text-center py-5">
          <p class="mt-2 text-muted fw-semibold">
            Tidak ada transaksi simpanan yang sesuai dengan filter.
          </p>
          <button class="btn btn-sm btn-outline-primary" @click="resetFilter">Reset Filter</button>
        </div>

        <!-- Table -->
        <div v-else class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th scope="col" class="text-center" style="width: 50px">No</th>
                <th scope="col">ID Simpanan</th>
                <th scope="col">No. Anggota</th>
                <th scope="col">Nama Anggota</th>
                <th scope="col">Jenis</th>
                <th scope="col">Nominal</th>
                <th scope="col">Periode</th>
                <th scope="col">Tanggal Setor</th>
                <th scope="col" class="text-center">Status</th>
                <th scope="col" class="text-center" style="width: 90px">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(simpanan, index) in simpananList" :key="simpanan.id">
                <td class="text-center text-muted small">{{ index + 1 }}</td>
                <td class="fw-semibold text-primary font-monospace">{{ simpanan.id }}</td>
                <td>
                  <RouterLink
                    :to="`/anggota/${simpanan.anggotaId}`"
                    class="fw-semibold font-monospace text-decoration-none"
                  >
                    {{ simpanan.nomorAnggota || simpanan.anggotaId }}
                  </RouterLink>
                </td>
                <td class="fw-semibold">{{ simpanan.namaAnggota || '-' }}</td>
                <td>
                  <span
                    class="badge"
                    :class="getJenisSimpananBadge(simpanan.jenisSimpanan).bgClass"
                  >
                    {{ getJenisSimpananBadge(simpanan.jenisSimpanan).label }}
                  </span>
                </td>
                <td
                  class="fw-bold"
                  :class="
                    simpanan.status === 'DIBATALKAN'
                      ? 'text-decoration-line-through text-muted'
                      : ''
                  "
                >
                  {{ formatRupiah(simpanan.nominal) }}
                </td>
                <td class="font-monospace small">{{ simpanan.periode || '-' }}</td>
                <td class="small text-muted">{{ formatDate(simpanan.tanggalSetor) }}</td>
                <td class="text-center">
                  <span
                    class="badge"
                    :class="
                      simpanan.status === 'DIBATALKAN'
                        ? 'bg-danger text-white'
                        : 'bg-success text-white'
                    "
                  >
                    {{ simpanan.status || 'AKTIF' }}
                  </span>
                </td>
                <td class="text-center">
                  <RouterLink
                    :to="`/simpanan/${simpanan.id}`"
                    class="btn btn-sm btn-outline-primary"
                  >
                    Detail
                  </RouterLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div v-if="simpananList.length > 0" class="card-footer bg-white border-top text-muted small">
        Menampilkan <strong>{{ simpananList.length }}</strong> transaksi simpanan.
      </div>
    </div>
  </div>
</template>
