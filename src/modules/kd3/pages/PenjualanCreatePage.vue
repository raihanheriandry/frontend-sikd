<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import AppIcon from '@/components/ds/AppIcon.vue'
import { useAccess } from '@/composables/useAccess'
import { useAuthStore } from '@/stores/auth'
import {
  getDaftarGerai,
  getDaftarProduk,
  getDaftarAnggotaKD3,
  checkoutPenjualan,
  type GeraiItem,
  type ProdukItem,
  type AnggotaKD3,
} from '@/modules/kd3/api'
import { rupiah } from '@/utils/format'

const router = useRouter()
const auth = useAuthStore()
const { isScoped } = useAccess()

const gerai = ref<GeraiItem[]>([])
const produk = ref<ProdukItem[]>([])
const anggota = ref<AnggotaKD3[]>([])

const geraiId = ref('')
const metodePembayaran = ref<'TUNAI' | 'TEMPO'>('TUNAI')
const anggotaId = ref('')
const cariAnggota = ref('')
const items = ref<Array<{ produkId: string; jumlah: number }>>([
  { produkId: '', jumlah: 1 },
])

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const success = ref('')
const konfirmasi = ref(false)

const anggotaTerpilih = computed(() =>
  anggota.value.find(a => a.nomorAnggota === anggotaId.value) ?? null,
)

const anggotaAktif = computed(() =>
  anggota.value.filter(a =>
    a.aktif &&
    (a.nama ?? '').toLowerCase().includes(cariAnggota.value.toLowerCase().trim()) ||
    (a.aktif && (a.nomorAnggota ?? '').toLowerCase().includes(cariAnggota.value.toLowerCase().trim()))
  ),
)

const geraiTerpilih = computed(() =>
  gerai.value.find(g => g.id === geraiId.value),
)

const produkAktif = computed(() =>
  produk.value.filter(p => p.statusAktif),
)

const rincian = computed(() =>
  items.value.map(item => {
    const p = produkAktif.value.find(x => x.id === item.produkId)
    const harga = anggotaId.value ? (p?.hargaAnggota ?? 0) : (p?.hargaNormal ?? 0)
    const jumlah = Number(item.jumlah) || 0
    return {
      produk: p,
      jumlah,
      harga,
      subtotal: harga * jumlah,
    }
  }),
)

const total = computed(() =>
  rincian.value.reduce((sum, item) => sum + item.subtotal, 0),
)

const itemValid = computed(() =>
  items.value.length > 0 &&
  items.value.every(i =>
    !!i.produkId &&
    Number.isInteger(Number(i.jumlah)) &&
    Number(i.jumlah) > 0
  ),
)

const anggotaWajib = computed(() => metodePembayaran.value === 'TEMPO')

watch(metodePembayaran, value => {
  if (value === 'TUNAI' && !anggotaId.value) {
    cariAnggota.value = ''
  }
})

function tambahItem() {
  items.value.push({ produkId: '', jumlah: 1 })
}

function hapusItem(index: number) {
  if (items.value.length > 1) items.value.splice(index, 1)
}

function pilihAnggota(value: string) {
  anggotaId.value = value
  cariAnggota.value = ''
}

function validasi(): boolean {
  error.value = ''

  if (!geraiId.value) {
    error.value = 'Gerai wajib dipilih.'
    return false
  }

  if (metodePembayaran.value === 'TEMPO' && !anggotaId.value) {
    error.value = 'Anggota wajib dipilih untuk pembayaran TEMPO.'
    return false
  }

  if (anggotaId.value && !anggotaTerpilih.value?.aktif) {
    error.value = 'Anggota yang dipilih tidak aktif.'
    return false
  }

  if (!itemValid.value) {
    error.value = 'Pilih produk dan masukkan jumlah yang valid untuk setiap item.'
    return false
  }

  if (rincian.value.some(i => !i.produk)) {
    error.value = 'Terdapat produk yang tidak tersedia.'
    return false
  }

  return true
}

function bukaKonfirmasi() {
  if (!validasi()) return
  konfirmasi.value = true
}

async function submitCheckout() {
  if (!validasi()) {
    konfirmasi.value = false
    return
  }

  saving.value = true
  error.value = ''

  try {
    const result = await checkoutPenjualan({
      geraiId: geraiId.value,
      metodePembayaran: metodePembayaran.value,
      ...(anggotaId.value ? { anggotaId: anggotaId.value } : {}),
      items: items.value.map(i => ({
        produkId: i.produkId,
        jumlah: Number(i.jumlah),
      })),
    })

    const data = result as Record<string, unknown>
    const nested = data.data as Record<string, unknown> | undefined
    const transaksi = data.transaksi as Record<string, unknown> | undefined
    const id = String(
      data.transaksiId ??
      data.id ??
      nested?.transaksiId ??
      nested?.id ??
      transaksi?.id ??
      ''
    )

    konfirmasi.value = false
    success.value = 'Transaksi berhasil dibuat.'

    if (id && id !== 'undefined') {
      await router.push(`/penjualan/${encodeURIComponent(id)}`)
    } else {
      error.value = 'Checkout berhasil dikirim, tetapi ID transaksi tidak ditemukan pada respons server. Periksa daftar penjualan.'
      await router.push('/penjualan')
    }
  } catch (e: unknown) {
    const err = e as {
      pesan?: string
      message?: string
      response?: { data?: { message?: string } }
    }
    error.value =
      err.pesan ||
      err.response?.data?.message ||
      err.message ||
      'Checkout gagal. Periksa stok, status anggota, dan plafon belanja.'
  } finally {
    saving.value = false
  }
}

async function loadOptions() {
  loading.value = true
  error.value = ''

  try {
    const [g, p, a] = await Promise.all([
      getDaftarGerai({ status: true }),
      getDaftarProduk({ status: true }),
      getDaftarAnggotaKD3({ aktif: true }),
    ])

    gerai.value = g.filter(x => x.statusAktif)
    produk.value = p.filter(x => x.statusAktif)
    anggota.value = a.filter(x => x.aktif)

    if (isScoped.value && gerai.value.length > 0 && gerai.value[0]) {
      geraiId.value = gerai.value[0].id
    }
  } catch {
    error.value = 'Data gerai, produk, atau anggota gagal dimuat. Pastikan backend KD3 aktif.'
  } finally {
    loading.value = false
  }
}

onMounted(loadOptions)
</script>

<template>
  <div class="ds-mod ds-mod--kd3">
    <header class="ds-page-header ds-page-header--mod">
      <div class="ds-page-header__main">
        <div class="ds-page-header__icon">
          <svg class="ds-icon3d" viewBox="0 0 64 64">
            <use href="#x3d-kd3" />
          </svg>
        </div>
        <div>
          <ol class="ds-breadcrumb">
            <li>Gerai &amp; Persediaan</li>
            <li><RouterLink to="/penjualan">Penjualan</RouterLink></li>
            <li aria-current="page">Transaksi Baru</li>
          </ol>
          <h1 class="ds-h1">Transaksi Baru</h1>
          <p class="ds-page-header__desc">
            Catat transaksi penjualan produk pada gerai.
          </p>
        </div>
      </div>
    </header>

    <div v-if="loading" class="ds-empty">
      <p>Memuat data gerai, produk, dan anggota...</p>
    </div>

    <template v-else>
      <section class="ds-card">
        <div class="ds-section-heading">
          <h2 class="ds-h3">Informasi Transaksi</h2>
        </div>

        <div class="ds-form">
          <div class="ds-form-grid">
            <div class="ds-field">
              <label class="ds-field__label" for="checkout-gerai">
                Gerai <span>*</span>
              </label>
              <select
                id="checkout-gerai"
                v-model="geraiId"
                class="ds-select"
                :disabled="isScoped"
                required
              >
                <option value="">Pilih gerai</option>
                <option v-for="g in gerai" :key="g.id" :value="g.id">
                  {{ g.kodeGerai }} — {{ g.nama }}
                </option>
              </select>
              <small v-if="isScoped" class="ds-field__hint">
                Gerai mengikuti penempatan akun Kasir.
              </small>
            </div>

            <div class="ds-field">
              <label class="ds-field__label" for="checkout-metode">
                Metode Pembayaran <span>*</span>
              </label>
              <select
                id="checkout-metode"
                v-model="metodePembayaran"
                class="ds-select"
              >
                <option value="TUNAI">Tunai</option>
                <option value="TEMPO">Tempo</option>
              </select>
            </div>
          </div>

          <div class="ds-field">
            <label class="ds-field__label" for="cari-anggota">
              Anggota
              <span v-if="anggotaWajib">*</span>
              <span v-else class="ds-field__hint">(Opsional)</span>
            </label>

            <div v-if="anggotaId && anggotaTerpilih" class="ds-card">
              <div class="ds-section-heading">
                <div>
                  <strong>{{ anggotaTerpilih.nama }}</strong>
                  <p class="ds-body">
                    {{ anggotaTerpilih.nomorAnggota }} · Anggota aktif
                  </p>
                </div>
                <button
                  type="button"
                  class="ds-btn ds-btn--secondary ds-btn--sm"
                  @click="anggotaId = ''"
                >
                  Ganti
                </button>
              </div>
            </div>

            <template v-else>
              <input
                id="cari-anggota"
                v-model="cariAnggota"
                class="ds-input"
                placeholder="Cari nama atau nomor anggota..."
              />
              <select
                class="ds-select"
                :value="anggotaId"
                @change="pilihAnggota(($event.target as HTMLSelectElement).value)"
              >
                <option value="">Tidak memilih anggota</option>
                <option
                  v-for="a in anggotaAktif"
                  :key="a.nomorAnggota ?? a.nama ?? ''"
                  :value="a.nomorAnggota ?? ''"
                >
                  {{ a.nama }} — {{ a.nomorAnggota }} ({{ a.statusKeanggotaan || 'Aktif' }})
                </option>
              </select>
              <small class="ds-field__hint">
                {{ anggotaWajib ? 'Anggota wajib dipilih untuk transaksi tempo.' : 'Pilih anggota untuk menggunakan harga anggota.' }}
              </small>
            </template>
          </div>
        </div>
      </section>

      <section class="ds-table-card">
        <div class="ds-section-heading">
          <div>
            <h2 class="ds-h3">Daftar Item</h2>
            <p class="ds-body">Tambahkan produk yang dibeli anggota atau pelanggan.</p>
          </div>
          <button
            type="button"
            class="ds-btn ds-btn--secondary ds-btn--sm"
            @click="tambahItem"
          >
            <AppIcon name="plus" :size="16" />
            Tambah Item
          </button>
        </div>

        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                <th>Produk</th>
                <th>Jumlah</th>
                <th>Harga Satuan</th>
                <th>Subtotal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in items" :key="index">
                <td>
                  <select
                    v-model="item.produkId"
                    class="ds-select"
                    required
                  >
                    <option value="">Pilih produk aktif</option>
                    <option
                      v-for="p in produkAktif"
                      :key="p.id"
                      :value="p.id"
                    >
                      {{ p.kodeProduk }} — {{ p.nama }}
                    </option>
                  </select>
                </td>
                <td>
                  <input
                    v-model.number="item.jumlah"
                    class="ds-input"
                    type="number"
                    min="1"
                    step="1"
                    style="min-width: 84px"
                  />
                </td>
                <td>{{ rupiah(rincian[index]?.harga ?? 0) }}</td>
                <td><strong>{{ rupiah(rincian[index]?.subtotal ?? 0) }}</strong></td>
                <td>
                  <button
                    type="button"
                    class="ds-btn ds-btn--secondary ds-btn--sm"
                    :disabled="items.length === 1"
                    @click="hapusItem(index)"
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="ds-card" style="margin: 16px">
          <div class="ds-section-heading">
            <div>
              <span class="ds-field__label">Jenis Harga</span>
              <strong>{{ anggotaId ? 'Harga Anggota' : 'Harga Normal' }}</strong>
            </div>
            <div style="text-align: right">
              <span class="ds-field__label">Total Transaksi</span>
              <strong class="ds-h2">{{ rupiah(total) }}</strong>
            </div>
          </div>
        </div>
      </section>

      <div v-if="error" class="ds-empty ds-empty--error" role="alert">
        <AppIcon name="alert-circle" :size="24" />
        <p>{{ error }}</p>
      </div>

      <div class="ds-form-actions">
        <RouterLink to="/penjualan" class="ds-btn ds-btn--secondary">
          Batal
        </RouterLink>
        <button
          type="button"
          class="ds-btn ds-btn--primary"
          :disabled="saving || !geraiId || !produkAktif.length"
          @click="bukaKonfirmasi"
        >
          Checkout
        </button>
      </div>
    </template>

    <div
      v-if="konfirmasi"
      class="ds-overlay"
      @click.self="konfirmasi = false"
    >
      <section
        class="ds-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
      >
        <header class="ds-modal__head">
          <h2 id="checkout-title">Konfirmasi Checkout</h2>
        </header>

        <div class="ds-modal__body">
          <p>Periksa ringkasan transaksi sebelum melanjutkan.</p>

          <div class="ds-detail-grid">
            <div>
              <span class="ds-field__label">Gerai</span>
              <strong>{{ geraiTerpilih?.nama || '-' }}</strong>
            </div>
            <div>
              <span class="ds-field__label">Metode Pembayaran</span>
              <strong>{{ metodePembayaran }}</strong>
            </div>
            <div>
              <span class="ds-field__label">Anggota</span>
              <strong>{{ anggotaTerpilih?.nama || 'Pelanggan umum' }}</strong>
            </div>
            <div>
              <span class="ds-field__label">Jumlah Item</span>
              <strong>{{ items.length }} baris</strong>
            </div>
          </div>

          <div v-for="(r, i) in rincian" :key="i" class="ds-section-heading">
            <span>{{ r.produk?.nama || 'Produk belum dipilih' }} × {{ r.jumlah }}</span>
            <strong>{{ rupiah(r.subtotal) }}</strong>
          </div>

          <div class="ds-divider"></div>
          <div class="ds-section-heading">
            <strong>Total</strong>
            <strong class="ds-h2">{{ rupiah(total) }}</strong>
          </div>
        </div>

        <footer class="ds-modal__foot">
          <button
            type="button"
            class="ds-btn ds-btn--secondary"
            :disabled="saving"
            @click="konfirmasi = false"
          >
            Periksa Lagi
          </button>
          <button
            type="button"
            class="ds-btn ds-btn--primary"
            :disabled="saving"
            @click="submitCheckout"
          >
            {{ saving ? 'Memproses...' : 'Konfirmasi Checkout' }}
          </button>
        </footer>
      </section>
    </div>
  </div>
</template>