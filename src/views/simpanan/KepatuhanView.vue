<script setup lang="ts">
import { ref } from 'vue'
import { apiService, type KepatuhanData } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { useAccess } from '@/composables/useAccess'
import { useToast } from '@/composables/useToast'
import { angkaId, periode as formatPeriode, tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const { canWrite } = useAccess()
const toast = useToast()

const bulanAcuan = ref(new Date().toISOString().substring(0, 7))
const jobLoading = ref(false)

const {
  data: dataKepatuhan,
  state,
  run,
  retry,
} = useAsync<KepatuhanData>(
  async () => {
    const res = await apiService.getKepatuhan(bulanAcuan.value)
    return res.data.data
  },
  { immediate: true, isEmpty: (d) => !d },
)

const triggerJob = async () => {
  jobLoading.value = true
  try {
    const res = await apiService.triggerKepatuhanJob()
    const job = res.data.data
    toast.success(
      'Pemeriksaan kepatuhan selesai',
      `${job.id}: ${job.jumlahDiperiksa ?? 0} diperiksa, ${job.jumlahDinonaktifkan ?? 0} dinonaktifkan.`,
    )
    await run()
  } catch {
    // ErrorDialog otomatis muncul dari interceptor api.ts
  } finally {
    jobLoading.value = false
  }
}
</script>

<template>
  <div class="kepatuhan-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon" aria-hidden="true">
          <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li><RouterLink :to="{ name: 'simpanan-list' }">Simpanan</RouterLink></li>
            <li aria-current="page">Kepatuhan Simpanan Wajib</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Kepatuhan Simpanan Wajib</h1>
          </div>
          <p class="ds-page-header__desc">
            Evaluasi 3 periode kalender selesai sebelum bulan acuan dan 5 riwayat pemeriksaan
            otomatis terakhir.
          </p>
        </div>
      </div>

      <div v-if="canWrite" class="ds-page-header__actions">
        <button
          type="button"
          class="ds-btn ds-btn--primary"
          :disabled="jobLoading"
          :aria-busy="jobLoading"
          @click="triggerJob"
        >
          <AppIcon name="check" :size="16" />
          <span>Jalankan Pemeriksaan Otomatis</span>
        </button>
      </div>
    </header>

    <div class="kepatuhan-stack">
      <!-- Bagian Atas: 5 Riwayat Pemeriksaan Otomatis Terakhir (PBI-FE-KD1-18) -->
      <section class="ds-table-card">
        <div class="ds-card__head">
          <div>
            <h2 class="ds-h3">5 Riwayat Pemeriksaan Otomatis Terakhir</h2>
            <p class="ds-caption">Ringkasan eksekusi scheduler pengecekan tunggakan simpanan wajib.</p>
          </div>
        </div>

        <div v-if="state === 'loading'" class="ds-card__body skeleton-stack">
          <span v-for="n in 3" :key="n" class="ds-skeleton" style="width: 80%; height: 16px" />
        </div>

        <div
          v-else-if="!dataKepatuhan || dataKepatuhan.ringkasanEksekusi.length === 0"
          class="ds-empty"
        >
          <div class="ds-empty__icon" aria-hidden="true">
            <AppIcon name="clock" :size="30" />
          </div>
          <h3 class="ds-h3">Belum ada riwayat pemeriksaan</h3>
          <p class="ds-body">
            Eksekusi pemeriksaan otomatis bulanan atau manual akan tercatat di bagian ini.
          </p>
        </div>

        <div v-else class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>ID Pemeriksaan</th>
                <th>Waktu Eksekusi</th>
                <th>Periode Diperiksa</th>
                <th class="is-num">Jumlah Diperiksa</th>
                <th class="is-num">Dinonaktifkan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="job in dataKepatuhan.ringkasanEksekusi" :key="job.id">
                <td class="ds-code ds-cell-main">{{ job.id }}</td>
                <td class="is-sub">{{ tanggalWaktu(job.waktuEksekusi) }}</td>
                <td class="ds-code is-sub">{{ job.periodeAwal }} s.d. {{ job.periodeAkhir }}</td>
                <td class="is-num">{{ angkaId(job.jumlahDiperiksa ?? 0) }} anggota</td>
                <td class="is-num ds-cell-main">
                  {{ angkaId(job.jumlahDinonaktifkan ?? 0) }} anggota
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Bagian Utama: Evaluasi 3 Periode -->
      <section class="ds-table-card">
        <div class="ds-toolbar">
          <div class="ds-toolbar__filters">
            <label for="bulanAcuan" class="ds-label">Bulan Acuan</label>
            <input
              id="bulanAcuan"
              v-model="bulanAcuan"
              type="month"
              class="ds-input"
              @change="run"
            />
            <button type="button" class="ds-btn ds-btn--secondary ds-btn--sm" @click="run">
              Tampilkan
            </button>
          </div>

          <div v-if="dataKepatuhan?.periodeEvaluasi?.length" class="ds-toolbar__end">
            <span class="ds-caption">
              Periode dievaluasi:
              <strong class="ds-code">{{ dataKepatuhan.periodeEvaluasi.join(', ') }}</strong>
            </span>
          </div>
        </div>

        <!-- Loading -->
        <div v-if="state === 'loading'" class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>No</th>
                <th>No. Anggota</th>
                <th>Nama</th>
                <th>Status</th>
                <th>Periode 1</th>
                <th>Periode 2</th>
                <th>Periode 3</th>
                <th>Hasil</th>
                <th class="is-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="n in 5" :key="n">
                <td v-for="c in 9" :key="c">
                  <span class="ds-skeleton" style="width: 75%" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Error -->
        <div v-else-if="state === 'error'" class="ds-empty ds-empty--error">
          <div class="ds-empty__icon" aria-hidden="true">
            <AppIcon name="cloud-slash" :size="34" />
          </div>
          <h2 class="ds-h3">Gagal memuat data kepatuhan</h2>
          <p class="ds-body">Data evaluasi kepatuhan belum dapat diambil saat ini. Silakan coba lagi.</p>
          <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
        </div>

        <!-- Empty -->
        <div
          v-else-if="!dataKepatuhan || dataKepatuhan.daftarAnggota.length === 0"
          class="ds-empty"
        >
          <div class="ds-empty__icon ds-empty__icon--3d" aria-hidden="true">
            <svg class="ds-icon3d" viewBox="0 0 64 64"><use href="#x3d-kd1" /></svg>
          </div>
          <h2 class="ds-h3">Belum ada anggota untuk dievaluasi</h2>
          <p class="ds-body">
            Evaluasi kepatuhan menampilkan anggota berstatus Aktif dan Nonaktif pada bulan acuan
            terpilih.
          </p>
        </div>

        <!-- Table -->
        <div v-else class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>No</th>
                <th>No. Anggota</th>
                <th>Nama Lengkap</th>
                <th>Status</th>
                <th v-for="p in dataKepatuhan.periodeEvaluasi" :key="p">
                  {{ formatPeriode(p) }}
                </th>
                <th>Hasil Kepatuhan</th>
                <th class="is-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(a, idx) in dataKepatuhan.daftarAnggota" :key="a.id">
                <td class="is-sub">{{ idx + 1 }}</td>
                <td>
                  <RouterLink :to="{ name: 'anggota-detail', params: { id: a.id } }" class="ds-code">
                    {{ a.nomorAnggota }}
                  </RouterLink>
                </td>
                <td class="ds-cell-main">{{ a.nama }}</td>
                <td><StatusBadge :code="a.statusKeanggotaan" /></td>

                <td v-for="p in dataKepatuhan.periodeEvaluasi" :key="p">
                  <span class="pay-status">
                    <svg
                      class="ds-status-icon"
                      :class="
                        a.statusBayarPerPeriode[p]
                          ? 'ds-status-icon--success'
                          : 'ds-status-icon--danger'
                      "
                      aria-hidden="true"
                    >
                      <use :href="a.statusBayarPerPeriode[p] ? '#s-success' : '#s-danger'" />
                    </svg>
                    <span>{{ a.statusBayarPerPeriode[p] ? 'Terbayar' : 'Belum' }}</span>
                  </span>
                </td>

                <td><StatusBadge :code="a.hasilKepatuhan" /></td>

                <td class="is-action">
                  <div class="action-links">
                    <RouterLink :to="{ name: 'anggota-detail', params: { id: a.id } }">
                      Detail
                    </RouterLink>
                    <RouterLink
                      v-if="canWrite"
                      :to="{
                        name: 'simpanan-create',
                        query: { anggotaId: a.id, jenis: 'WAJIB' },
                      }"
                    >
                      Catat Wajib
                    </RouterLink>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.kepatuhan-stack {
  display: grid;
  gap: var(--mb-space-6);
}

.skeleton-stack {
  display: grid;
  gap: var(--mb-space-3);
}

.pay-status {
  display: inline-flex;
  align-items: center;
  gap: var(--mb-space-2);
}

.action-links {
  display: inline-flex;
  gap: var(--mb-space-3);
}
</style>
