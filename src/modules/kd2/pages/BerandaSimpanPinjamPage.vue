<script setup lang="ts">
import { computed, onMounted } from 'vue'
import AppIcon from '@/components/ds/AppIcon.vue'
import StatusBadge from '@/components/ds/StatusBadge.vue'
import StatCard from '../components/StatCard.vue'
import EmptyState from '../components/EmptyState.vue'
import { useAuthStore } from '@/stores/auth'
import { rupiah, tanggal } from '@/utils/format'
import { getDashboard, type Dashboard } from '../api'
import { useAsync } from '../composables'

// PBI-FE-KD2-01 Beranda Simpan Pinjam (template: beranda modul)
const auth = useAuthStore()
const { data, error, load } = useAsync<Dashboard | null>(getDashboard, null)
onMounted(load)

const sekarang = new Date()
const tanggalHariIni = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(sekarang)
const jam = sekarang.getHours()
const sapaan = jam < 11 ? 'pagi' : jam < 15 ? 'siang' : jam < 18 ? 'sore' : 'malam'
const namaDepan = computed(() => (auth.nama || auth.username).split(' ')[0] ?? '')

const persenTerpakai = computed(() => {
  const d = data.value
  return d && d.totalLimitPlafonAktif > 0 ? Math.round((d.totalPlafonTerpakai * 100) / d.totalLimitPlafonAktif) : 0
})
// Maks. 5 item paling mendesak: yang paling lama terlambat di atas
const perluTindakan = computed(() =>
  [...(data.value?.angsuranJatuhTempoTeratas ?? [])].sort((a, b) => b.hariKeterlambatan - a.hariKeterlambatan).slice(0, 5))

const aksesCepat = [
  { to: '/plafon-pinjaman/create', icon: 'wallet', label: 'Berikan Plafon' },
  { to: '/pengajuan/create', icon: 'file-text', label: 'Ajukan Pinjaman' },
  { to: '/pengajuan?status=DIAJUKAN', icon: 'check', label: 'Putuskan Pengajuan' },
  { to: '/jadwal/jatuh-tempo', icon: 'clock', label: 'Jatuh Tempo' },
]
</script>

<template>
  <section class="kd2-greet">
    <span class="ds-overline ds-text-secondary">Simpan Pinjam · {{ tanggalHariIni }}</span>
    <h1 style="margin-top: 4px">Selamat {{ sapaan }}{{ namaDepan ? `, ${namaDepan}` : '' }}</h1>
    <p class="ds-page-header__desc">Ringkasan plafon, pengajuan, dan pinjaman koperasi.</p>
  </section>

  <div v-if="error" class="ds-card kd2-mt-6"><EmptyState error title="Data gagal dimuat" :desc="error" @retry="load" /></div>
  <template v-else>
    <div class="kd2-g kd2-g-4 kd2-mt-6">
      <template v-if="!data"><StatCard v-for="n in 4" :key="n" loading /></template>
      <template v-else>
        <StatCard to="/plafon-pinjaman?status=AKTIF" icon="wallet" label="Plafon aktif" :value="String(data.jumlahPlafonAktif)">
          Total limit {{ rupiah(data.totalLimitPlafonAktif) }}
        </StatCard>
        <StatCard to="/pinjaman?status=BERJALAN" icon="cash" label="Plafon terpakai" :value="rupiah(data.totalPlafonTerpakai)">
          {{ persenTerpakai }}% dari limit · {{ data.jumlahPinjamanBerjalan }} pinjaman berjalan
        </StatCard>
        <StatCard to="/pengajuan?status=DIAJUKAN" icon="kd2" label="Pengajuan menunggu" :value="String(data.jumlahPengajuanDiajukan)">
          Menunggu keputusan pengurus
        </StatCard>
        <StatCard to="/jadwal/jatuh-tempo" icon="clock" label="Angsuran jatuh tempo" :value="String(data.jumlahAngsuranJatuhTempo)"
                  :alert="data.jumlahAngsuranJatuhTempo > 0">
          Lewat tanggal jatuh tempo
        </StatCard>
      </template>
    </div>

    <div class="kd2-g kd2-g-main kd2-mt-6">
      <div class="ds-card">
        <div class="ds-card__head">
          <h3>Perlu tindakan</h3>
          <RouterLink to="/jadwal/jatuh-tempo" class="ds-label">Lihat semua</RouterLink>
        </div>
        <div class="ds-card__body kd2-dl-body">
          <template v-if="!data">
            <div v-for="n in 4" :key="n" class="kd2-task">
              <span class="ds-skeleton" style="width: 90px" />
              <div class="kd2-task__body"><span class="ds-skeleton" style="width: 60%" /></div>
            </div>
          </template>
          <EmptyState v-else-if="perluTindakan.length === 0" title="Semua beres"
                      desc="Tidak ada angsuran yang lewat jatuh tempo. Semua anggota membayar tepat waktu." />
          <template v-else>
            <div v-for="a in perluTindakan" :key="a.jadwalId" class="kd2-task">
              <StatusBadge :code="a.status" />
              <div class="kd2-task__body">
                <div class="ds-cell-main">{{ a.namaAnggota ?? a.pinjamanId }} · angsuran ke-{{ a.nomorAngsuran }}</div>
                <div class="ds-cell-sub">
                  Terlambat {{ a.hariKeterlambatan }} hari sejak {{ tanggal(a.tanggalJatuhTempo) }} · sisa pokok {{ rupiah(a.sisaPokok) }}
                </div>
              </div>
              <RouterLink :to="`/pinjaman/${a.pinjamanId}`" class="ds-btn ds-btn--ghost ds-btn--sm">Lihat</RouterLink>
            </div>
          </template>
        </div>
      </div>

      <div class="ds-card">
        <div class="ds-card__head"><h3>Akses cepat</h3></div>
        <div class="ds-card__body">
          <div class="kd2-qa-grid ds-mod ds-mod--kd2">
            <RouterLink v-for="q in aksesCepat" :key="q.to" :to="q.to" class="kd2-qa">
              <span class="kd2-qa__ico"><AppIcon :name="q.icon" weight="fill" :size="24" /></span>
              <span class="ds-label">{{ q.label }}</span>
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
  </template>
</template>
