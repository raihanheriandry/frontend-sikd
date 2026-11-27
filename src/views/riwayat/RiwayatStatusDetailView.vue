<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { apiService, type RiwayatStatusAnggota } from '@/services/api'
import { useAsync } from '@/composables/useAsync'
import { angkaId, periode, tanggalWaktu } from '@/utils/format'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'

const route = useRoute()
const riwayatId = computed(() => route.params.id as string)

const {
  data: riwayat,
  state,
  retry,
} = useAsync<RiwayatStatusAnggota>(
  async () => {
    const res = await apiService.getRiwayatById(riwayatId.value)
    return res.data.data
  },
  { immediate: true, isEmpty: (d) => !d },
)
</script>

<template>
  <div class="riwayat-detail-page">
    <header class="ds-page-header ds-page-header--mod ds-mod ds-mod--kd1">
      <div class="ds-page-header__main">
        <RouterLink
          :to="{ name: 'riwayat-status-list' }"
          class="ds-icon-btn"
          aria-label="Kembali ke Daftar Riwayat Status"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <div>
          <ol class="ds-breadcrumb">
            <li>Keanggotaan &amp; Simpanan</li>
            <li>
              <RouterLink :to="{ name: 'riwayat-status-list' }">Riwayat Status</RouterLink>
            </li>
            <li aria-current="page">{{ riwayat?.id || riwayatId }}</li>
          </ol>
          <div class="ds-page-header__title">
            <h1 class="ds-h1">Detail Riwayat Status</h1>
            <StatusBadge v-if="riwayat" :code="riwayat.statusBaru" />
          </div>
          <p class="ds-page-header__desc ds-code">{{ riwayat?.id || riwayatId }}</p>
        </div>
      </div>
    </header>

    <section v-if="state === 'loading'" class="ds-card detail-card">
      <div class="ds-card__body detail-skeleton">
        <span v-for="n in 6" :key="n" class="ds-skeleton" style="width: 70%; height: 18px" />
      </div>
    </section>

    <section v-else-if="state === 'error'" class="ds-card detail-card">
      <div class="ds-empty ds-empty--error">
        <div class="ds-empty__icon" aria-hidden="true">
          <AppIcon name="cloud-slash" :size="34" />
        </div>
        <h2 class="ds-h3">Gagal memuat detail riwayat</h2>
        <p class="ds-body">Data riwayat status belum dapat dimuat saat ini. Silakan coba lagi.</p>
        <button type="button" class="ds-btn ds-btn--primary" @click="retry">Coba Lagi</button>
      </div>
    </section>

    <div v-else-if="riwayat" class="detail-stack detail-card">
      <!-- Ringkasan Transisi -->
      <section class="ds-summary transition-box">
        <div class="transition-col">
          <span class="ds-caption">Status Sebelumnya</span>
          <StatusBadge v-if="riwayat.statusSebelumnya" :code="riwayat.statusSebelumnya" />
          <span v-else class="ds-body-strong ds-text-secondary">Pendaftaran Awal</span>
        </div>
        <span class="ds-caption">menjadi</span>
        <div class="transition-col">
          <span class="ds-caption">Status Baru</span>
          <StatusBadge :code="riwayat.statusBaru" />
        </div>
      </section>

      <!-- Detail Perubahan -->
      <section class="ds-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Informasi Perubahan Status</h2>
        </div>
        <div class="ds-card__body">
          <dl class="ds-dl">
            <div>
              <dt>ID Riwayat</dt>
              <dd class="ds-code">{{ riwayat.id }}</dd>
            </div>
            <div>
              <dt>Anggota</dt>
              <dd class="member-dd">
                <RouterLink
                  :to="{ name: 'anggota-detail', params: { id: riwayat.anggotaId } }"
                  class="ds-code"
                >
                  {{ riwayat.nomorAnggota || riwayat.anggotaId }}
                </RouterLink>
                <span class="ds-caption">{{ riwayat.namaAnggota || '-' }}</span>
              </dd>
            </div>
            <div>
              <dt>Waktu Perubahan</dt>
              <dd>{{ tanggalWaktu(riwayat.tanggalPerubahan) }}</dd>
            </div>
            <div>
              <dt>Diubah Oleh</dt>
              <dd>{{ riwayat.diubahOleh === 'SISTEM' ? 'Sistem (Otomatis)' : 'Pengurus' }}</dd>
            </div>
            <div>
              <dt>Alasan / Catatan</dt>
              <dd class="alasan-dd">{{ riwayat.alasan || 'Tidak ada catatan.' }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <!-- Relasi Pemeriksaan Kepatuhan (Aturan Revisi PBI-BE-KD1-25 & PBI-FE-KD1-17) -->
      <section v-if="riwayat.diubahOleh === 'SISTEM' && riwayat.pemeriksaan" class="ds-card">
        <div class="ds-card__head">
          <h2 class="ds-h3">Data Pemeriksaan Kepatuhan Otomatis</h2>
        </div>
        <div class="ds-card__body">
          <dl class="ds-dl">
            <div>
              <dt>ID Pemeriksaan</dt>
              <dd class="ds-code">{{ riwayat.pemeriksaan.id }}</dd>
            </div>
            <div>
              <dt>Waktu Eksekusi</dt>
              <dd>{{ tanggalWaktu(riwayat.pemeriksaan.waktuEksekusi) }}</dd>
            </div>
            <div>
              <dt>Periode Diperiksa</dt>
              <dd>
                {{ periode(riwayat.pemeriksaan.periodeAwal) }} –
                {{ periode(riwayat.pemeriksaan.periodeAkhir) }}
                <span class="ds-caption ds-code">
                  ({{ riwayat.pemeriksaan.periodeAwal }} s.d. {{ riwayat.pemeriksaan.periodeAkhir }})
                </span>
              </dd>
            </div>
            <div v-if="riwayat.pemeriksaan.jumlahDiperiksa !== undefined">
              <dt>Jumlah Anggota Diperiksa</dt>
              <dd class="ds-num">{{ angkaId(riwayat.pemeriksaan.jumlahDiperiksa) }} anggota</dd>
            </div>
            <div v-if="riwayat.pemeriksaan.jumlahDinonaktifkan !== undefined">
              <dt>Jumlah Dinonaktifkan</dt>
              <dd class="ds-num">{{ angkaId(riwayat.pemeriksaan.jumlahDinonaktifkan) }} anggota</dd>
            </div>
          </dl>
        </div>
      </section>

      <div class="ds-alert ds-alert--info" role="status">
        <AppIcon name="clock" />
        <div>
          <strong>Audit Trail Permanen:</strong> Catatan riwayat status tidak dapat diubah atau
          dihapus demi menjaga akuntabilitas data keanggotaan.
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-card {
  max-width: 780px;
}

.detail-stack {
  display: grid;
  gap: var(--mb-space-5);
}

.detail-skeleton {
  display: grid;
  gap: var(--mb-space-4);
}

.transition-box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--mb-space-5);
}

.transition-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mb-space-2);
}

.member-dd {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.alasan-dd {
  max-width: 40ch;
}
</style>
