Nama: Raihan Maulana Heriandry (PIC KD1 & DevOps Bersama)
Kelompok: C01 — SIKopDes (KD1: Raihan · KD2: Nazwa · KD3: Nisrina · KD4: Sekar · KD5: Waldan)
Mata Kuliah: Arsitektur dan Pemrograman Aplikasi Perusahaan (APAP)

# SIKopDes — Frontend Terpadu (Vue 3 + TypeScript)

Repositori ini berisi **aplikasi frontend terpadu** (*Single Page Application*) untuk **Sistem Informasi Koperasi Desa (SIKopDes) Merah Biru** — Kelompok **C01**.

Sesuai spesifikasi arsitektur SIKopDes, seluruh lima layanan microservice backend (`KD1`–`KD5`) diakses langsung dari satu aplikasi Vue.js terpadu (port `5173`) dengan satu fondasi keamanan (JWT `HS256` + RBAC) dan satu **Design System SIKopDes Merah Biru** agar tampilan seluruh modul seragam.

---

## Gambaran umum

Frontend SIKopDes menghubungkan pengguna lintas role (`ADMIN`, `PENGURUS`, `KASIR`, `PETUGAS_GUDANG`, dan `ANGGOTA`) langsung ke kelima backend microservice melalui klien HTTP per service (`api.kd1`–`api.kd5`) tanpa API Gateway tambahan.

| Modul | Layanan Backend | Port Default | PIC Modul | Status di Branch `main` |
| --- | --- | :---: | --- | --- |
| **Umum & Auth** | Login, Profil, Ganti Password, Manajemen Akun (`KD1`) | `8081` | Raihan Maulana Heriandry | Terimplementasi |
| **KD1** | Keanggotaan, Simpanan, Kepatuhan, Riwayat Status, Penarikan, Tutup Buku & SHU | `8081` | Raihan Maulana Heriandry | Terimplementasi (23 PBI) |
| **KD2** | Simpan Pinjam (Plafon, Pengajuan, Simulasi, Pinjaman, Jadwal, Pembayaran, PDF Bukti, Skema Jasa, Denda, Statistik) | `8082` | Nazwa Zahra Sausan | Terimplementasi (15 PBI) |
| **KD3** | Gerai & Persediaan (Dashboard Gerai, Katalog Produk, Stok, Mutasi, Penjualan/Checkout, Permintaan Gudang, Pelacakan, Retur & Nota PDF, Statistik) | `8083` | Nisrina Kamilya Nisyya | Terimplementasi (16 PBI) |
| **KD4** | Gudang & Logistik (Gudang, Pemasok, Stok Gudang, Penerimaan, Permintaan Gerai, Pengiriman, Armada, Trip) | `8084` | Sekar Gandes Dianti | Siap plug-in (`src/modules/kd4`) |
| **KD5** | Tagihan & Piutang (Plafon Belanja, Klaim Alokasi, Tagihan, Pembayaran Multi-Kanal, Rekap Kas, Statistik) | `8085` | Waldan Rafid | Siap plug-in (`src/modules/kd5`) |

Isi README:
[Teknologi](#teknologi) ·
[Design principle](#design-principle-dan-pattern) ·
[Arsitektur frontend](#arsitektur-frontend) ·
[Design System Merah Biru](#design-system-sikopdes-merah-biru) ·
[Panduan Developer & Modul](#panduan-developer--menambah-modul-baru) ·
[Keamanan & RBAC](#autentikasi-otorisasi-dan-penanganan-error) ·
[Struktur proyek](#struktur-proyek) ·
[Daftar rute](#daftar-rute-terimplementasi) ·
[Quality assurance & Unit test](#quality-assurance-dan-unit-test) ·
[Deployment & CI/CD](#deployment-dan-cicd) ·
[Cara instalasi](#cara-instalasi-dan-menjalankan-lokal)

---

## Teknologi

| Bagian | Teknologi & Versi |
| --- | --- |
| Framework & Bahasa | Vue `3.5.42` (Composition API `<script setup>`), TypeScript `~6.0.0`, `vue-tsc` `3.3.11` |
| Build Tool & Dev Server | Vite `8.2.2` (`@vitejs/plugin-vue`, `@vitejs/plugin-vue-jsx`, `vite-plugin-vue-devtools`) |
| Styling & Design System | Tailwind CSS v4 (`@tailwindcss/vite` `4.3.5`) + CSS Custom Properties (`tokens.css` & `components.css`) |
| Routing & State | Vue Router `5.3.1` (Web History + Navigation Guards), Pinia `4.0.3` |
| HTTP Client | Axios `1.20.0` (instance terpisah `api.kd1`–`api.kd5` + global interceptors) |
| Visualisasi & Dokumen | Chart.js `4.5.1` (grafik statistik), jsPDF `4.2.1` (unduh bukti pembayaran & nota retur PDF di sisi klien) |
| Ikon | Phosphor Icons (`@phosphor-icons/vue` `2.2.1`) + SVG Sprite 3D & Status (`sprite.svg`) |
| Unit Test & Linting | Vitest `4.1.11`, `@vue/test-utils` `2.5.0`, `jsdom` `30.0.1`, ESLint `10.10.0`, Oxlint `~1.82.0`, Prettier `3.9.6` |
| Container & CI/CD | Nginx `1.27-alpine` (port `5173`), Docker, GitLab CI/CD (Runner `aws-fe` di AWS EC2) |

---

## Design principle dan pattern

Prinsip dan pola rekayasa perangkat lunak berikut diterapkan langsung pada arsitektur kode `kd1-fe`:

| Prinsip / Pattern | Penerapan di Kode | Manfaat |
| --- | --- | --- |
| **Open/Closed Principle (OCP) — Auto-Discovery Plugin** | `src/router/modules.ts` dan `src/config/menu.ts` memakai `import.meta.glob('./routes/*.ts')` dan `import.meta.glob('./menu/*.ts')` untuk memuat rute & menu tiap modul secara otomatis | Menambah modul baru (`kd2`–`kd5`) tidak perlu mengubah file inti (`router/index.ts`, `menu.ts`, atau `AppLayout.vue`), meminimalkan *merge conflict* 5 developer |
| **Design Token Single Source of Truth** | `src/styles/tokens.css` mendefinisikan semua warna, tipografi, spacing, radius, dan shadow (`--mb-*`), sementara `src/styles/main.css` mematikan palet bawaan Tailwind (`--color-*: initial`) | Mencegah penggunaan warna/ukuran arbitrer lintas 5 modul dan menjamin konsistensi kontras WCAG AA |
| **Separation of Concerns (Composables & Service Layer)** | Pemisahan tegas antara tampilan (`.vue`), logika state asinkron (`useAsync`), otorisasi UI (`useAccess`), notifikasi (`useToast`), konfirmasi logout (`useLogoutConfirm`), store global (`stores/auth.ts`), dan klien HTTP (`services/http.ts`, `services/api.ts`, `modules/kdX/api.ts`) | Halaman tetap ringkas, bebas duplikasi *boilerplate* loading/error/auth, dan logika murni mudah diuji dengan unit test |
| **Centralized Error Handling & Interceptor Pattern** | `src/services/http.ts` menormalkan seluruh kegagalan HTTP (`0`, `400`, `401`, `403`, `404`, `409`, `422`, `502/503/504`) menjadi `AppError` berbahasa Indonesia dan menampilkannya lewat satu `ErrorDialog` global | Halaman tidak perlu menulis handler error berulang, data form pengguna tidak pernah hilang saat gagal, dan pesan `503` langsung menyebut nama layanan |
| **Centralized Status Registry (Lookup Table Pattern)** | `src/design-system/status.ts` (`STATUS_MAP`) memetakan seluruh kode status lintas modul ke 6 tone semantik standar melalui satu komponen `<StatusBadge>` | Status bermakna sama selalu berwarna sama di KD1–KD5; perubahan gaya badge cukup dilakukan di satu file |
| **Declarative Role-Based Access Control (RBAC)** | Meta rute (`requiresAuth`, `roles`, `access`, `kind`) dibaca tunggal oleh `router.beforeEach`, `menuForRole()`, dan composable `useAccess()` | Konsistensi hak akses antara sidebar, penjagaan URL, dan tombol aksi di dalam halaman |

### Manfaat terukur & trade-off

- **Skalabilitas kolaborasi 5 developer (Zero-conflict module onboarding):** modul `KD2` (21 halaman, 23 rute) dan `KD3` (22 halaman, 25 rute) berhasil diintegrasikan ke shell utama tanpa memodifikasi `AppLayout.vue` maupun struktur inti `router/index.ts`.
- **Verifikasi otomatis lintas modul:** `vue-tsc --build`, `vite build`, dan **8 file unit test (32 test)** berjalan konsisten di lokal maupun stage `test` GitLab CI dalam waktu ~10 detik.
- **Trade-off:** pembatasan ketat token Tailwind (`--color-*: initial`) dan katalog ikon terpusat (`AppIcon.vue`) memiliki *learning curve* awal dan mengharuskan penambahan ikon/status baru didaftarkan di file bersama; namun sebanding dengan konsistensi UI dan kemudahan pemeliharaan jangka panjang.

---

## Arsitektur frontend

Aplikasi menggunakan arsitektur **Modular SPA** dengan satu *application shell* (`AppLayout.vue`) dan pemisahan folder per domain bisnis (`views/` untuk KD1 + auth/akun, `modules/kdX/` untuk KD2–KD5).

```mermaid
flowchart TB
    User(["Pengguna: Admin / Pengurus / Kasir / Petugas Gudang / Anggota"])

    subgraph FE["SIKopDes Frontend — Vue 3 + Vite (Port 5173)"]
        direction TB
        Router["Vue Router + Navigation Guard<br/>router/index.ts + auto-load router/routes/kdX.ts"]
        Shell["App.vue & AppLayout.vue<br/>Sidebar Dinamis (config/menu.ts), Topbar, ErrorDialog, Toast"]
        Pages["Halaman Modul<br/>views/ (KD1 & Umum) · modules/kd2 · modules/kd3 · (kd4/kd5)"]
        Shared["Lapisan Bersama<br/>Design System (ds-*, StatusBadge, AppIcon)<br/>Composables (useAsync, useAccess, useToast)<br/>Pinia Store (stores/auth.ts)"]
        HTTP["Klien HTTP Terpusat<br/>services/api.ts (KD1) & services/http.ts (api.kd1..kd5)<br/>Auto Bearer JWT · Auto 401 Logout · Global AppError/503"]
    end

    KD1["KD1 Backend (IdP)<br/>:8081"]
    KD2["KD2 Simpan Pinjam<br/>:8082"]
    KD3["KD3 Gerai & Persediaan<br/>:8083"]
    KD4["KD4 Gudang & Logistik<br/>:8084"]
    KD5["KD5 Tagihan & Piutang<br/>:8085"]

    User --> Router
    Router --> Shell
    Shell --> Pages
    Pages --- Shared
    Pages --> HTTP
    HTTP -->|"Bearer JWT"| KD1
    HTTP -->|"Bearer JWT"| KD2
    HTTP -->|"Bearer JWT"| KD3
    HTTP -->|"Bearer JWT"| KD4
    HTTP -->|"Bearer JWT"| KD5
```

### Lapisan utama

| Lapisan | Lokasi | Tanggung Jawab |
| --- | --- | --- |
| **Routing & Guard** | `src/router/` | Definisi rute KD1, auto-loader rute modul (`modules.ts`), guard login/role/ownership (`index.ts`), dan judul tab browser |
| **Navigation & Shell** | `src/config/menu.ts`, `src/layouts/AppLayout.vue` | Auto-loader menu modul, filter menu berbasis role & scope ID, sidebar/topbar responsif, dialog error & logout global, region toast |
| **State & Composables** | `src/stores/auth.ts`, `src/composables/` | Sesi JWT & profil pengguna, state 4-fase (`useAsync`), hak akses UI (`useAccess`), toast & dialog logout |
| **API & Error Layer** | `src/services/http.ts`, `src/services/api.ts`, `src/modules/kdX/api.ts` | Instance Axios per microservice (`VITE_KD1_URL`–`VITE_KD5_URL`), interceptor `Authorization`, normalisasi `AppError` & penanganan `401`/`503` |
| **Design System** | `src/styles/`, `src/design-system/`, `src/components/ds/`, `src/assets/` | Token CSS (`--mb-*`), komponen `ds-*`, pemetaan status global (`STATUS_MAP`), ikon Phosphor & SVG 3D |
| **Domain Views** | `src/views/` (KD1 & Umum), `src/modules/kdX/` (KD2–KD5) | Halaman beranda, daftar, detail, form, statistik Chart.js, dan generator PDF (`jsPDF`) |

---

## Design System: SIKopDes Merah Biru

**SIKopDes Merah Biru** adalah sistem desain terpadu yang digunakan seluruh 5 modul (`KD1`–`KD5`) agar aplikasi terasa seperti satu produk utuh. Sumber kebenaran tunggalnya berada di `src/styles/tokens.css`, `src/styles/components.css`, `src/styles/main.css`, dan `src/design-system/status.ts`.

### 1. Identitas visual & palet warna

| Kategori | Token CSS | Nilai | Penggunaan |
| --- | --- | --- | --- |
| **Primer (Biru)** | `--mb-primary` (`--mb-biru-700`) | `#1A3F9C` | Tombol utama, link (`#1F4FC0`), kartu hero, navigasi utama |
| **Aksen & Bahaya (Merah)** | `--mb-accent` / `--mb-danger` (`--mb-merah-600`) | `#C81E2B` | Indikator menu aktif, tombol bahaya, pesan error/validasi |
| **Permukaan & Kanvas** | `--mb-bg-canvas` / `--mb-bg-surface` | `#F5F7FB` / `#FFFFFF` | Latar aplikasi dan permukaan kartu (semua solid, tanpa gradasi) |
| **Teks** | `--mb-text-primary` / `--mb-text-secondary` | `#111827` / `#6B7280` | Teks utama (`17.7:1`) & sekunder (`4.8:1`, lolos WCAG AA) |
| **Progress Bar** | `--mb-progress-fill` / `--mb-progress-track` | `#16A34A` / `#DCFCE7` | Progres pelunasan pinjaman, kepatuhan, dan target |

#### Warna identitas per modul (hanya untuk ikon 3D, sidebar & aksen header modul)

Varian `-soft` (`12%` tint) dan `-fg` (`70%` shade) dihitung otomatis menggunakan CSS `color-mix()`.

| Modul | Token Solid | Hex | Ikon 3D (`sprite.svg`) | Makna Domain |
| --- | --- | :---: | :---: | --- |
| **KD1** | `--mb-mod-kd1-solid` | `#2F64DB` (Biru) | `#x3d-kd1` | Keanggotaan & Simpanan |
| **KD2** | `--mb-mod-kd2-solid` | `#65A30D` (Hijau Limau) | `#x3d-kd2` | Simpan Pinjam |
| **KD3** | `--mb-mod-kd3-solid` | `#EA580C` (Oranye) | `#x3d-kd3` | Gerai & Persediaan |
| **KD4** | `--mb-mod-kd4-solid` | `#4F46E5` (Indigo) | `#x3d-kd4` | Gudang & Logistik |
| **KD5** | `--mb-mod-kd5-solid` | `#D97706` (Emas) | `#x3d-kd5` | Tagihan & Piutang |
| **Umum** | `--mb-mod-umum-solid` | `#1E3A8A` (Navy) | `#x3d-umum` | Akun Pengguna & Statistik Umum |

*Ikon 3D metrik tambahan di `sprite.svg`: `#x3d-wallet` (Simpanan Saya), `#x3d-cart` (Transaksi), `#x3d-cash` (Nilai Penjualan/Pemasukan), `#x3d-box` (Barang/Pasokan), dan `#x3d-clock` (Jatuh Tempo).*

### 2. Pemetaan status semantik lintas modul (`src/design-system/status.ts`)

Seluruh badge status **wajib** memakai `<StatusBadge :code="item.status" />`. Status dengan makna sama selalu memakai tone yang sama di semua modul:

| Tone | Warna Solid / Teks | Ikon Status | Contoh Kode Status Terdaftar |
| --- | --- | :---: | --- |
| **`success`** | `#067A2E` / `#FFFFFF` | `#s-success` | `AKTIF`, `TERVERIFIKASI`, `DISETUJUI`, `LUNAS`, `DIBAYAR`, `SELESAI`, `DITERIMA`, `TERKIRIM`, `TERSEDIA`, `FINAL`, `PATUH`, `DIBAGIKAN`, `BERHASIL` |
| **`info`** | `#126FD7` / `#FFFFFF` | `#s-info` | `DIPROSES`, `DITERBITKAN`, `BERJALAN`, `DIKEMAS`, `DIKIRIM`, `DALAM_PERJALANAN`, `DIJADWALKAN`, `DIBUKA`, `DIHITUNG`, `DITETAPKAN` |
| **`warning`** | `#F2EB5A` / `#422006` | `#s-warning` | `MENUNGGU_VERIFIKASI`, `MENUNGGU_SETORAN_POKOK`, `MENUNGGU_PERSETUJUAN`, `MENUNGGU_PEMBAYARAN`, `DIAJUKAN`, `DIBAYAR_SEBAGIAN`, `STOK_MENIPIS`, `TERTUNDA` |
| **`danger`** | `#DC2626` / `#FFFFFF` | `#s-danger` | `DITOLAK`, `TERLAMBAT`, `JATUH_TEMPO`, `MENUNGGAK`, `GAGAL`, `DIKELUARKAN`, `STOK_HABIS` |
| **`frozen`** | `#B9CEFC` / `#142A61` | `#s-frozen` | `DIBEKUKAN`, `DITANGGUHKAN` |
| **`neutral`** | `#475569` / `#FFFFFF` | `#s-neutral` | `DRAF`, `DIBATALKAN`, `BATAL`, `DITUTUP`, `NONAKTIF`, `KELUAR`, `KEDALUWARSA`, `BELUM_DIEVALUASI`, `BELUM_DIBAYAR`, `DIHAPUS` |

### 3. Tipografi, spacing, radius & ikon

- **Dua keluarga font saja:**
  - **Poppins** (`--mb-font-display`): judul (`ds-h1` `24px`, `ds-h2` `20px`, `ds-h3` `16px`), angka besar (`ds-kpi` `32px`), dan `ds-overline` (`11px`).
  - **Plus Jakarta Sans** (`--mb-font-body`): seluruh teks kerja (`ds-body` `14px`), label (`13px`), caption (`12px`), tabel, badge, dan kode/ID (`ds-code`, tanpa monospace).
- **Spacing & layout:** skala kelipatan `4px` (`--mb-space-1` s.d. `--mb-space-16`), lebar sidebar `264px`, tinggi topbar `64px`, tinggi kontrol default `40px`, maks lebar konten `1440px`.
- **Radius lega:** tombol/badge/chip berbentuk pil (`--mb-radius-full: 9999px`), input `10px`, kartu/tabel `16px`, modal `20px`, kartu hero `28px`.
- **Ikon antarmuka:** memakai `@phosphor-icons/vue` lewat `<AppIcon name="..." :weight="'regular'|'fill'" />` (`src/components/ds/AppIcon.vue`). Jika membutuhkan ikon Phosphor baru di luar `MAP`, tambahkan import + entri pada `AppIcon.vue` melalui MR Tim DS.

### 4. Dua belas aturan emas UI (wajib untuk semua modul)

1. **Hanya token:** tidak menulis hex, `font-size` px, atau shadow manual di komponen. Gunakan kelas `ds-*` atau utility Tailwind hasil pemetaan `@theme inline` di `src/styles/main.css`.
2. **Dua font saja:** Poppins untuk judul/KPI/overline dan Plus Jakarta Sans untuk seluruh teks kerja & kode (`ds-code`).
3. **Badge status terpusat:** selalu pakai `<StatusBadge :code="..." />`; kode baru didaftarkan di `src/design-system/status.ts`.
4. **Tanpa emoji** di seluruh antarmuka (teks, tombol, toast, dialog, maupun data contoh).
5. **Link vs Tombol:** hyperlink bergaris bawah tanpa ikon panah (untuk berpindah halaman); tombol untuk aksi.
6. **Satu tombol kembali per halaman** (ikon bulat di kiri judul, khusus detail/form), diarahkan ke nama rute induk — bukan `history.back()`.
7. **Error selalu pop-up & isian form tidak pernah hilang:** jangan pernah memanggil `reset()` di blok `catch`. Interceptor `http.ts` otomatis membuka `ErrorDialog`; halaman cukup menampilkan `err.fieldErrors` di field terkait.
8. **Empat state data wajib (`useAsync`):** setiap halaman data menangani `loading` (skeleton), `empty` (alasan + langkah lanjut), `error` (pesan + tombol Coba Lagi), dan `success`.
9. **Hak akses = sembunyikan, bukan disable:** tombol tulis dibungkus `v-if="canWrite"` dari `useAccess()`. Menu yang tidak boleh diakses role tidak dirender sama sekali.
10. **Format angka & tanggal konsisten (`src/utils/format.ts`):** `rupiah(1250000)` → `Rp1.250.000`, `tanggalPendek(d)` → `26 Nov 2026`, `tanggalWaktu(d)` → `26 Nov 2026, 09.12 WIB`. Kolom nominal di tabel rata kanan (`is-num`).
11. **Satu tombol primary per area:** aksi berisiko memakai varian `danger` dengan dialog konfirmasi; aksi negatif (*tolak, batalkan, bekukan, keluarkan, hapus denda*) wajib disertai textarea alasan.
12. **Ikon terukur:** Phosphor (`regular` default, `fill` saat aktif); ikon 3D (`x3d-*`) hanya untuk identitas modul (sidebar, header, empty state) dan kartu statistik.

### 5. Peta file design system & komponen bersama

| File / Komponen | Isi & Kegunaan | Kelas / API Utama | Pemilik |
| --- | --- | --- | --- |
| `src/styles/tokens.css` | Palet warna, tone status, warna modul, tipografi, spacing, radius, shadow, motion, z-index | Variabel `--mb-*` | Tim DS |
| `src/styles/components.css` | Kelas komponen siap pakai lintas modul | `ds-shell`, `ds-card`, `ds-btn`, `ds-input`, `ds-select`, `ds-field`, `ds-table`, `ds-toolbar`, `ds-chip`, `ds-stat`, `ds-badge`, `ds-alert`, `ds-modal`, `ds-toast`, `ds-empty`, `ds-skeleton`, `ds-stepper`, `ds-progress` | Tim DS |
| `src/styles/main.css` | Entry Tailwind v4 (`@theme inline` terkunci) + import font, token & komponen | Layer `bootstrap, theme, base, components, utilities` | Tim DS |
| `src/assets/sprite.svg` & `icons-3d.svg` | Sprite SVG logo, ikon status `#s-*`, filter `#clay`, dan ikon 3D `#x3d-*` (tersemat di `index.html`) | `<use href="#x3d-kd1" />` | Tim DS |
| `src/design-system/status.ts` | Kamus status API → `{ label, tone }` | `STATUS_MAP`, `getStatusMeta(code)` | Tim DS + PIC Modul |
| `src/layouts/AppLayout.vue` | Shell utama (sidebar modul per role, topbar profil, `ErrorDialog`, `LogoutConfirmDialog`, toast region) | `ds-shell`, `ds-sidebar`, `ds-topbar` | Tim DS |
| `src/components/ds/AppIcon.vue` | Wrapper ikon Phosphor terstandarisasi | `<AppIcon name="plus" :size="16" />` | Tim DS |
| `src/components/ds/StatusBadge.vue` | Badge status otomatis dari `status.ts` | `<StatusBadge :code="row.status" />` | Tim DS |
| `src/components/ds/ErrorDialog.vue` | Pop-up error global yang dipicu otomatis oleh `services/http.ts` & `services/api.ts` | `errorDialog`, `showError()` | Tim DS |
| `src/components/ds/LogoutConfirmDialog.vue` | Dialog konfirmasi keluar global (`role="alertdialog"`) | `requestLogout()`, `closeLogoutConfirm()` | Tim DS |
| `src/composables/useAsync.ts` | Pengelolaan 4 state data (`loading`, `empty`, `error`, `success`) anti race-condition | `useAsync(fn, { immediate, isEmpty })` | Tim DS |
| `src/composables/useAccess.ts` | Hak akses di dalam halaman berdasarkan `route.meta.access` & role login | `canWrite`, `readOnly`, `isScoped`, `isOwn` | Tim DS |
| `src/composables/useToast.ts` | Notifikasi keberhasilan non-blocking | `useToast().success(judul, teks)` | Tim DS |
| `src/utils/format.ts` | Formatter Rupiah, angka Indonesia, dan tanggal | `rupiah()`, `angkaId()`, `tanggalPendek()`, `tanggalPanjang()`, `tanggalWaktu()` | Tim DS |
| `src/styles/legacy-bootstrap.css` | Gaya masa transisi halaman lama KD1 (hanya aktif pada `meta.legacy`; seluruh halaman KD1 kini sudah pindah ke `ds-*` sehingga siap dibersihkan) | `.legacy-bs` | Tim DS / KD1 |

---

## Panduan developer & menambah modul baru

Setiap PIC modul hanya perlu bekerja di folder/file miliknya sendiri tanpa menyentuh file bersama (`router/index.ts`, `config/menu.ts`, `AppLayout.vue`, atau `http.ts`):

1. **Buat branch modul dari `main`:** misalnya `feat/kd4` atau `feat/kd5`.
2. **Daftarkan rute di `src/router/routes/kdX.ts`** (otomatis dimuat oleh `src/router/modules.ts`):

```ts
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/gudang',
    name: 'kd4.gudang.list',
    component: () => import('@/modules/kd4/pages/GudangListPage.vue'),
    meta: {
      requiresAuth: true,
      roles: ['ADMIN', 'PENGURUS', 'PETUGAS_GUDANG'],
      title: 'Daftar Gudang',
      module: 'kd4',
      menuKey: 'kd4.gudang',
      kind: 'list',
      access: { ADMIN: 'K', PENGURUS: 'L', PETUGAS_GUDANG: 'SL' },
    },
  },
]

export default routes
```

3. **Daftarkan menu sidebar di `src/config/menu/kdX.ts`** (otomatis dimuat dan diurutkan oleh `src/config/menu.ts`):

```ts
import type { MenuGroup } from '../menu'

const menu: MenuGroup = {
  module: 'kd4',
  label: 'Gudang & Logistik',
  icon3d: 'kd4',
  items: [
    { key: 'gudang', label: 'Daftar Gudang', to: 'kd4.gudang.list', icon: 'warehouse', access: { ADMIN: 'K', PENGURUS: 'L' } },
    { key: 'gudang-saya', match: 'gudang', label: 'Gudang Saya', to: 'kd4.gudang.detail', icon: 'warehouse', access: { PETUGAS_GUDANG: 'S' }, param: 'gudangId' },
  ],
}

export default menu
```

*Pastikan `item.key` (atau `item.match`) sama dengan bagian kedua dari `meta.menuKey` (`<module>.<key>`) agar penanda menu aktif bekerja.*

4. **Tambahkan klien API dan halaman di `src/modules/kdX/`:**
   - Kumpulkan seluruh panggilan backend di `src/modules/kdX/api.ts` menggunakan `api.kdX` dari `@/services/http` (jangan membuat instance Axios sendiri).
   - Simpan halaman di `src/modules/kdX/pages/<Menu><Jenis>Page.vue` dan komponen khusus modul di `src/modules/kdX/components/`.
   - Halaman tambah dan ubah disarankan memakai satu `...FormPage.vue` (membedakan mode dari keberadaan `route.params.id`).

### Konvensi penamaan & bahasa antarmuka

| Aspek | Aturan | Contoh |
| --- | --- | --- |
| **URL** | Persis mengikuti kolom **Rute** pada `backlog-revisi.xlsx` sheet `FE` | `/plafon-pinjaman/create`, `/pengajuan/:id` |
| **Nama rute** | `<modul>.<menu>.<aksi>` (rute KD1 mempertahankan nama eksisting seperti `anggota-detail`) | `kd2.plafon.detail`, `kd3.produk.list` |
| **Komponen & Composable** | Halaman `<Menu><Jenis>Page.vue`; composable `use*`; kelas CSS Tim DS `ds-*` | `PlafonDetailPage.vue`, `useAsync` |
| **Bahasa UI** | Bahasa Indonesia baku & ramah (sapaan "kamu"), judul kata benda, tombol kata kerja Title Case | Judul: *"Daftar Pengajuan"*; Tombol: *"Ajukan Pinjaman"* |
| **Commit & Branch** | Branch `feat/kdX` dari `main`, commit konvensional per fitur | `feat(kd2): halaman detail pengajuan` |

### Checklist sebelum Merge Request (MR)

```text
[ ] Tidak ada hex / font-size / shadow manual; hanya token --mb-* dan kelas ds-*
[ ] Tidak ada emoji di seluruh antarmuka
[ ] Link bergaris bawah tanpa ikon panah; hanya satu tombol kembali menuju rute induk
[ ] Semua badge status memakai <StatusBadge>; status baru didaftarkan di src/design-system/status.ts
[ ] Rupiah & tanggal memakai src/utils/format.ts; kolom nominal rata kanan
[ ] Halaman data menangani 4 state (loading, kosong, error, sukses) lewat useAsync
[ ] Error tampil via ErrorDialog dan isian form tidak hilang saat submit gagal
[ ] Tombol tulis dibungkus v-if="canWrite" (useAccess); sudah diuji dengan role Lihat saja
[ ] Satu tombol primary per area; aksi negatif wajib dialog alasan
[ ] Rute & menu diletakkan di src/router/routes/kdX.ts dan src/config/menu/kdX.ts
[ ] npm run type-check, npm run test:unit -- --run, dan npm run build-only seluruhnya lulus
```

---

## Autentikasi, otorisasi, dan penanganan error

### Alur autentikasi & interceptor HTTP

1. **Login (`POST /api/auth/login` ke KD1):** dilakukan lewat `LoginView.vue` → `useAuthStore().login()`. Token JWT `HS256` disimpan di `localStorage` pada kunci `sikopdes_token` dan profil pengguna pada `sikopdes_user`.
2. **Penyematan Token Otomatis:** baik `src/services/api.ts` (KD1) maupun `src/services/http.ts` (`api.kd1`–`api.kd5`) menyematkan header `Authorization: Bearer <token>` pada setiap request keluar.
3. **Auto-Logout pada `401`:** jika response `401` diterima pada request selain login, interceptor otomatis membersihkan `localStorage` dan mengarahkan pengguna ke `/login?sessionExpired=true&redirect=...` dengan pesan *"Sesi berakhir, silakan login kembali"*.
4. **Penanganan Error Terpusat (`AppError`):** error jaringan (`0`), `400/409/422`, `403`, `404`, `500`, hingga **`503 Service Unavailable`** (menyebut nama layanan seperti *"Layanan Simpan Pinjam sedang tidak tersedia"*) diubah menjadi `AppError` dan ditampilkan di `ErrorDialog.vue`. Pemanggil dapat menonaktifkan pop-up otomatis (misal saat simulasi live) dengan header `{ 'x-silent-error': '1' }`.
5. **Logout Aman (`PBI-FE-KD1-03`):** tombol *Keluar* di sidebar maupun dropdown profil pojok kanan atas membuka `LogoutConfirmDialog`, membersihkan token/store, dan memanggil `router.replace('/login')` sehingga tombol *Back* tidak dapat kembali ke halaman terproteksi.
6. **Mode `/dev-login` (khusus development):** hanya dimuat saat `import.meta.env.DEV` (tidak ikut pada build produksi) untuk membantu pengujian UI per role tanpa menyalakan seluruh backend.

### Kode akses (`useAccess`) & matriks role

| Kode Akses | Arti | Efek di UI (`useAccess()`) |
| :---: | --- | --- |
| `K` | Kelola penuh | `canWrite = true`, seluruh filter & aksi tampil |
| `L` | Lihat saja | `readOnly = true`, `canWrite = false`, tombol tulis disembunyikan |
| `S` | Kelola lingkup sendiri (gerai/gudang) | `canWrite = true`, `isScoped = true` (filter gerai/gudang terkunci) |
| `SL` | Lihat lingkup sendiri | `readOnly = true`, `isScoped = true` |
| `M` | Data milik sendiri (`ANGGOTA` / profil) | `isOwn = true` (`canWrite = true` hanya pada halaman `kind: 'form'` seperti ajukan pinjaman) |

| Role | Hak Akses Utama di Frontend |
| --- | --- |
| **`ADMIN`** | Akses penuh seluruh modul + satu-satunya role yang mengelola `/akun/**`. |
| **`PENGURUS`** | Kelola penuh KD1 (Keanggotaan, Simpanan, Kepatuhan, Penarikan, Tutup Buku/SHU), KD2 (Simpan Pinjam), KD3 (Katalog Gerai/Produk, Retur, Statistik), lihat KD4 (Gudang), kelola KD5 (Tagihan). |
| **`KASIR`** | Terikat `geraiId`: beranda gerai, persediaan & mutasi stok gerainya, checkout penjualan, permintaan ke gudang, pelacakan pengiriman, dan retur. |
| **`PETUGAS_GUDANG`** | Terikat `gudangId`: pengelolaan stok gudang, pemasok, penerimaan pasokan, permintaan gerai, pengiriman, armada, dan trip (modul KD4). |
| **`ANGGOTA`** | Terikat `anggotaId` (*ownership check* di guard & backend): mode *"Keanggotaan Saya"*, simpanan, riwayat status, penarikan, `/shu-saya`, ringkasan pinjaman, ajukan/batalkan pengajuan pinjaman, serta riwayat belanja/retur miliknya. |

---

## Struktur proyek

```text
kd1-fe/
├── .env                          # konfigurasi lokal (di-gitignore, jangan di-commit)
├── .env.example                  # template URL 5 service backend (VITE_KD1_URL..VITE_KD5_URL)
├── .gitlab-ci.yml                # pipeline GitLab CI/CD: test -> build -> deploy (aws-fe)
├── Dockerfile                    # image produksi Nginx 1.27 menyajikan dist/ di port 5173
├── nginx.conf                    # konfigurasi SPA fallback (try_files) & cache aset statis
├── index.html                    # entry HTML + inline SVG sprite (#logo, #s-*, #x3d-*)
├── package.json                  # dependensi & skrip npm
├── vite.config.ts                # konfigurasi Vite + Vue + Tailwind CSS v4 + alias @
├── vitest.config.ts              # konfigurasi Vitest + jsdom
├── eslint.config.ts              # konfigurasi ESLint + TypeScript + Vue + Oxlint
├── tsconfig*.json                # konfigurasi TypeScript (app, node, vitest)
└── src/
    ├── main.ts                   # bootstrap Vue, Pinia, Router, styles/main.css
    ├── App.vue                   # pemilih tampilan bare (login/403/404) vs AppLayout
    ├── assets/                   # logo-kopdes.png, sprite.svg, icons-3d.svg
    ├── styles/                   # tokens.css, components.css, main.css, legacy-bootstrap.css
    ├── design-system/            # status.ts (kamus STATUS_MAP lintas modul)
    ├── layouts/                  # AppLayout.vue (sidebar, topbar, dialog global, toast)
    ├── components/ds/            # AppIcon, StatusBadge, ErrorDialog, LogoutConfirmDialog
    ├── composables/              # useAccess, useAsync, useToast, useLogoutConfirm
    ├── config/
    │   ├── menu.ts               # auto-loader menu + menuForRole() + menuLink()
    │   └── menu/                 # umum.ts, kd1.ts, kd2.ts, kd3.ts (+ kd4.ts, kd5.ts)
    ├── router/
    │   ├── index.ts              # rute KD1 & Umum + ...modulRoutes + navigation guard
    │   ├── modules.ts            # auto-loader src/router/routes/*.ts
    │   ├── meta.ts               # augmentasi tipe RouteMeta
    │   └── routes/               # kd2.ts, kd3.ts (+ kd4.ts, kd5.ts)
    ├── services/
    │   ├── api.ts                # klien & tipe data KD1 (apiService)
    │   └── http.ts               # klien bersama api.kd1..api.kd5 + AppError + ErrorDialog
    ├── stores/
    │   └── auth.ts               # Pinia auth store (token, user, role, getDefaultRoute)
    ├── utils/                    # format.ts (Merah Biru), formatters.ts (KD1)
    ├── views/                    # halaman Umum & KD1 (auth, errors, akun, anggota, simpanan, riwayat, statistik, tutup-buku, penarikan)
    ├── modules/
    │   ├── kd2/                  # api.ts, types.ts, composables.ts, bukti-pdf.ts, kd2.css, components/, pages/ (21 halaman)
    │   └── kd3/                  # api.ts, components/, pages/ (22 halaman)
    └── __tests__/                # 8 berkas unit & component test Vitest (32 test)
```

---

## Daftar rute terimplementasi

### 1. Umum & Autentikasi (`src/router/index.ts`)

| Rute | Halaman | Role |
| --- | --- | --- |
| `/login` | Login (`LoginView`) | Guest |
| `/profil` | Profil Saya & Ganti Password (`ProfilView`) | Semua role terautentikasi |
| `/akun`, `/akun/create`, `/akun/:id`, `/akun/:id/update` | Manajemen Akun Pengguna (`AkunList/Detail/FormView`) | `ADMIN` |
| `/forbidden`, `/:pathMatch(.*)*` | Halaman `403 Forbidden` & `404 Not Found` | Semua |
| `/dev-login` *(DEV only)* | Login simulasi pengembangan (`DevLoginView`) | Hanya mode `DEV` |

### 2. Modul KD1 — Keanggotaan & Simpanan (`src/router/index.ts`)

| Rute | Fitur | Role |
| --- | --- | --- |
| `/`, `/keanggotaan` | Beranda Keanggotaan & kartu status | `ADMIN`, `PENGURUS` |
| `/anggota`, `/anggota/create`, `/anggota/:id`, `/anggota/:id/update` | Daftar, Pendaftaran, Detail (*Keanggotaan Saya*), & Ubah Anggota | `ADMIN`, `PENGURUS` (`ANGGOTA`: detail sendiri) |
| `/simpanan`, `/simpanan/pokok/create`, `/simpanan/create`, `/simpanan/:id`, `/simpanan/:id/update` | Daftar, Catat Pokok/Wajib/Sukarela, Detail, & Koreksi Simpanan | `ADMIN`, `PENGURUS` (`ANGGOTA`: lihat sendiri) |
| `/simpanan/kepatuhan` | Ringkasan Kepatuhan Simpanan Wajib & 5 Eksekusi Terakhir | `ADMIN`, `PENGURUS` |
| `/riwayat-status`, `/riwayat-status/:id` | Daftar & Detail Riwayat Status (+ relasi `PemeriksaanKepatuhan`) | `ADMIN`, `PENGURUS`, `ANGGOTA` |
| `/statistik`, `/keanggotaan/statistik` | Statistik Keanggotaan & Simpanan (Chart.js) | `ADMIN`, `PENGURUS` |
| `/tutup-buku`, `/tutup-buku/create`, `/tutup-buku/:id` | Periode Tutup Buku & Pembagian SHU | `ADMIN`, `PENGURUS` |
| `/shu-saya`, `/tutup-buku/anggota/:anggotaId` | Riwayat Penerimaan SHU Anggota | `ANGGOTA` / `ADMIN`, `PENGURUS` |
| `/penarikan`, `/penarikan/create` | Daftar & Pencatatan Penarikan Simpanan Sukarela | `ADMIN`, `PENGURUS` (`ANGGOTA`: lihat sendiri) |

### 3. Modul KD2 — Simpan Pinjam (`src/router/routes/kd2.ts`)

| Rute | Fitur | Role |
| --- | --- | --- |
| `/simpan-pinjam` | Beranda Simpan Pinjam | `ADMIN`, `PENGURUS` |
| `/simpan-pinjam/anggota`, `/simpan-pinjam/anggota/:id` | Daftar & Detail Anggota + Plafon | `ADMIN`, `PENGURUS` (`ANGGOTA`: detail sendiri) |
| `/plafon-pinjaman`, `/plafon-pinjaman/create`, `/plafon-pinjaman/:id`, `/plafon-pinjaman/:id/update` | Kelola Plafon Pinjaman | `ADMIN`, `PENGURUS` (`ANGGOTA`: lihat sendiri) |
| `/pengajuan`, `/pengajuan/create`, `/pengajuan/:id` | Pengajuan Pinjaman + Simulasi Angsuran Live | `ADMIN`, `PENGURUS`, `ANGGOTA` |
| `/pinjaman`, `/pinjaman/:id` | Daftar & Detail Pinjaman (progress pokok, jadwal, jasa, denda) | `ADMIN`, `PENGURUS`, `ANGGOTA` |
| `/jadwal/:id`, `/jadwal/jatuh-tempo` | Detail Jadwal & Daftar Angsuran Jatuh Tempo | `ADMIN`, `PENGURUS` (`ANGGOTA`: detail jadwal) |
| `/pembayaran`, `/pembayaran/:id`, `/pembayaran/angsuran/create`, `/pembayaran/pelunasan/create` | Riwayat, Unduh Bukti PDF (`Bukti-{id}.pdf`), Bayar Angsuran & Pelunasan | `ADMIN`, `PENGURUS` (`ANGGOTA`: riwayat & bukti) |
| `/denda`, `/skema-jasa/**`, `/simpan-pinjam/statistik` | Denda Angsuran, Skema Jasa (% per bulan), & Statistik Chart.js | `ADMIN`, `PENGURUS` (`ANGGOTA`: `/denda`) |

### 4. Modul KD3 — Gerai & Persediaan (`src/router/routes/kd3.ts`)

| Rute | Fitur | Role |
| --- | --- | --- |
| `/gerai-dashboard`, `/gerai/anggota` | Beranda Gerai (omzet tunai/tempo & 5 stok terendah) & Daftar Anggota | `ADMIN`, `PENGURUS`, `KASIR` |
| `/gerai`, `/gerai/create`, `/gerai/:id`, `/gerai/:id/update` | Daftar, Detail, Tambah & Ubah Gerai | `ADMIN`, `PENGURUS` (`KASIR`: lihat) |
| `/produk`, `/produk/create`, `/produk/:id`, `/produk/:id/update` | Katalog Produk & Stok per Gerai | `ADMIN`, `PENGURUS` (`KASIR`: lihat) |
| `/persediaan`, `/mutasi-stok`, `/mutasi-stok/create` | Persediaan Gerai & Pencatatan/Riwayat Mutasi Stok | `ADMIN`, `PENGURUS`, `KASIR` |
| `/penjualan`, `/penjualan/:id`, `/penjualan/create` | Daftar, Detail, & Transaksi Checkout (Tunai/Tempo) | `ADMIN`, `PENGURUS`, `KASIR`, `ANGGOTA` (create: `ADMIN`, `KASIR`) |
| `/permintaan-gudang`, `/permintaan-gudang/create`, `/permintaan-gudang/:nomor` | Permintaan ke Gudang (KD4) & Pelacakan Pengiriman | `ADMIN`, `PENGURUS`, `KASIR` |
| `/penjualan/:id/retur`, `/retur`, `/retur/:id`, `/retur/laporan`, `/pengaturan-retur` | Retur Penjualan, Persetujuan, Unduh Nota PDF, Laporan & Pengaturan Retur | `ADMIN`, `PENGURUS`, `KASIR`, `ANGGOTA` (sesuai aksi) |
| `/penjualan/statistik` | Statistik Penjualan Tunai vs Tempo & 5 Produk Terlaris | `ADMIN`, `PENGURUS` |

---

## Quality assurance dan unit test

Pengujian otomatis frontend menggunakan **Vitest** (`4.1.11`), **Vue Test Utils** (`2.5.0`), dan **jsdom** (`30.0.1`), dijalankan secara otomatis pada stage `test` di `.gitlab-ci.yml`.

### Ringkasan hasil verifikasi saat ini

| Pemeriksaan | Perintah | Hasil |
| --- | --- | --- |
| TypeScript Type Check | `npm run type-check` (`vue-tsc --build`) | **PASS** (`0` error) |
| Unit & Component Test | `npm run test:unit -- --run` | **PASS** (`8` file, `32` test lulus, `0` gagal) |
| Production Bundle Build | `npm run build-only` (`vite build`) | **PASS** (terbangun ke `dist/`) |
| ESLint | `npx eslint . --quiet` | **PASS** (`0` error) |
| Oxlint | `npx oxlint .` | `5` error minor pada tipe `vi.fn()` di `kd2.spec.ts` |

### Daftar unit test yang tersedia (`src/__tests__/`)

| File Test | Jumlah Test | Cakupan Pengujian |
| --- | :---: | --- |
| [`App.spec.ts`](src/__tests__/App.spec.ts) | `3` | Layout sidebar Merah Biru sesuai role (menyembunyikan menu `ADMIN` bagi `PENGURUS`), dropdown profil pojok kanan atas, dan alur dialog konfirmasi logout (`Batal` vs `Ya, Keluar` → redirect `/login`) |
| [`auth.spec.ts`](src/__tests__/auth.spec.ts) | `4` | State awal unauthenticated, pembaruan profil & hak akses role (`ADMIN`, `ANGGOTA`), rute default per role (`getDefaultRoute`), dan pembersihan token/user saat logout |
| [`LoginView.spec.ts`](src/__tests__/LoginView.spec.ts) | `2` | Render elemen form login (`username`, `password`, submit) dan validasi input kosong sebelum mengirim request |
| [`kd1-foundation.spec.ts`](src/__tests__/kd1-foundation.spec.ts) | `2` | Pemetaan seluruh kode status KD1 di `STATUS_MAP` (label & tone) serta verifikasi seluruh rute terautentikasi memiliki `meta.access` dan `meta.kind` |
| [`Simpanan.spec.ts`](src/__tests__/Simpanan.spec.ts) | `2` | Render halaman daftar simpanan untuk `PENGURUS` serta penyembunyian tombol *Catat Simpanan Pokok* / *Catat Simpanan Baru* untuk role `ANGGOTA` |
| [`TutupBuku.spec.ts`](src/__tests__/TutupBuku.spec.ts) | `3` | Validasi proporsi jasa modal + jasa usaha = `100%`, kalkulasi proporsional alokasi SHU, dan urutan siklus status `DRAF` → `DIHITUNG` → `DITETAPKAN` → `DIBAGIKAN` |
| [`Penarikan.spec.ts`](src/__tests__/Penarikan.spec.ts) | `3` | Validasi nominal penarikan ≤ saldo sukarela, perhitungan sisa saldo pasca-penarikan, dan validasi sumber penarikan (`MANUAL`, `LAYANAN`) |
| [`kd2.spec.ts`](src/__tests__/kd2.spec.ts) | `13` | Logika alokasi pembayaran (`denda` → `jasa` → `pokok`), helper format (`labelKode`, `labelMetode`, `toNumberOrNull`), sinkronisasi RBAC seluruh 23 rute & menu KD2 terhadap `@PreAuthorize` BE, serta visibilitas tombol `PlafonDetailPage` untuk `ADMIN`, `PENGURUS`, dan `ANGGOTA` |
| **Total** | **`32`** | **8 berkas test — seluruhnya lulus (`PASS`)** |

### Menjalankan & menambah unit test

```bash
# Menjalankan seluruh unit test sekali jalan (mode CI)
npm run test:unit -- --run

# Menjalankan unit test dalam mode watch (saat pengembangan)
npm run test:unit

# Menjalankan satu file test tertentu
npx vitest run src/__tests__/kd2.spec.ts
```

Pola penulisan test baru di `src/__tests__/<NamaModul>.spec.ts`:
- Aktifkan Pinia di `beforeEach(() => setActivePinia(createPinia()))` dan bersihkan `localStorage.clear()`.
- Gunakan `mount(Komponen, { global: { plugins: [pinia, router] } })` dari `@vue/test-utils` untuk component test.
- Mock panggilan backend dengan `vi.mock('@/modules/kdX/api', ...)` agar unit test berjalan terisolasi tanpa backend menyala.
- *(Rekomendasi QA)*: pasang `@vitest/coverage-v8` sebagai devDependency dan jalankan `vitest run --coverage` pada CI untuk memverifikasi cakupan kode frontend secara terukur bersama penambahan test modul KD3, KD4, dan KD5.

---

## Deployment dan CI/CD

### Pipeline GitLab CI/CD (`.gitlab-ci.yml`)

Pipeline berjalan otomatis pada setiap push/merge ke repositori frontend:

```mermaid
flowchart LR
    A["Stage 1: test<br/>npm ci<br/>npm run type-check<br/>npm run test:unit -- --run"] --> B["Stage 2: build<br/>Validasi VITE_KD1_URL..KD5_URL<br/>npm run build-only → dist/"]
    B --> C["Stage 3: deploy (branch main)<br/>Runner aws-fe: docker build Nginx<br/>run port 5173 + healthcheck HTTP 200"]
```

- **Stage `test`:** menjalankan `vue-tsc --build` dan seluruh unit test Vitest (`node:22-alpine`).
- **Stage `build`:** menyuntikkan variabel lingkungan `VITE_KD1_URL`–`VITE_KD5_URL` saat build Vite dan menyimpan folder `dist/` sebagai artifact selama 1 minggu.
- **Stage `deploy` (khusus branch default `main`):** dijalankan di runner EC2 bertag `aws-fe`, membangun image Docker berbasis `nginx:1.27-alpine` ([`Dockerfile`](Dockerfile) + [`nginx.conf`](nginx.conf)), menjalankan container `sikopdes-fe` pada port `5173`, dan memverifikasi kesiapan dengan healthcheck HTTP `200` (hingga 12× percobaan × 5 detik).

### Konfigurasi Nginx SPA (`nginx.conf`)

- Mendengarkan pada port `5173`.
- Menggunakan `try_files $uri $uri/ /index.html;` agar refresh langsung pada deep-link SPA (misal `/anggota/ANG0001` atau `/pinjaman/PNJ0001`) tidak menghasilkan 404.
- Menerapkan caching 30 hari untuk aset statis (`js`, `css`, gambar, font).

### Lokasi layanan production (AWS EC2)

| Layanan | Alamat | Keterangan |
| --- | --- | --- |
| **Frontend Terpadu SIKopDes** | `http://3.234.99.17:5173/` | Container `sikopdes-fe` (Nginx `1.27-alpine`) |
| **KD1 Backend API (IdP)** | `http://54.161.218.98:8081/` | Keanggotaan, Simpanan, Auth, Akun, SHU, Penarikan |
| **KD2 Backend API** | `http://3.234.99.17:8082/` | Simpan Pinjam |
| **Monitoring KD1 (Prometheus & Grafana)** | `http://54.161.218.98:19090` · `http://54.161.218.98:13000` | Observability backend KD1 |

---

## Cara instalasi dan menjalankan lokal

### Prasyarat

| Aplikasi | Versi | Cek dengan |
| --- | --- | --- |
| Node.js | `^22.18.0` atau `>= 24.12.0` | `node -v` |
| npm | bawaan Node.js | `npm -v` |
| Git | versi terbaru | `git --version` |
| Docker *(opsional)* | versi terbaru (untuk uji image Nginx) | `docker --version` |

### 1. Clone repositori & install dependensi

```bash
git clone https://gitlab.cs.ui.ac.id/apap-gasal-2026-2027/tugas-kelompok/c01/frontend.git
cd frontend
npm install
```

### 2. Konfigurasi file `.env`

Salin `.env.example` menjadi `.env` di root repositori (jangan di-commit):

```env
VITE_API_BASE_URL=http://localhost:8081/api
VITE_KD1_URL=http://localhost:8081/api
VITE_KD2_URL=http://localhost:8082/api
VITE_KD3_URL=http://localhost:8083/api
VITE_KD4_URL=http://localhost:8084/api
VITE_KD5_URL=http://localhost:8085/api
```

*`src/services/http.ts` menormalkan akhiran `/api` secara otomatis, sehingga URL boleh ditulis dengan maupun tanpa `/api`.*

### 3. Jalankan server pengembangan

```bash
npm run dev
```

Aplikasi berjalan di `http://localhost:5173`.

- **Login dengan Backend KD1 aktif (`/login`):** gunakan akun default hasil `DataSeeder` KD1:

| Role | Username | Password | Scope ID |
| --- | --- | --- | --- |
| `ADMIN` | `admin` | `admin123` | – |
| `PENGURUS` | `pengurus` | `pengurus123` | – |
| `KASIR` | `kasir1` | `kasir123` | `geraiId: GRI0001` |
| `PETUGAS_GUDANG` | `gudang1` | `gudang123` | `gudangId: GUD0001` |
| `ANGGOTA` | `anggota1` | `anggota123` | `anggotaId: ANG0001` |

- **Pratinjau UI tanpa backend (`/dev-login`):** tersedia khusus di mode `npm run dev` untuk melihat menu dan tata letak tiap role.

### 4. Build produksi & uji container Docker lokal

```bash
# Type-check + build produksi ke dist/
npm run build

# Pratinjau hasil build secara lokal
npm run preview

# (Opsional) Bangun & jalankan image Nginx lokal di port 5173
docker build -t sikopdes-fe:local .
docker run --rm -p 5173:5173 sikopdes-fe:local
```

### Daftar perintah npm

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan Vite dev server dengan HMR di port `5173` |
| `npm run type-check` | Pemeriksaan tipe TypeScript (`vue-tsc --build`) |
| `npm run test:unit -- --run` | Menjalankan seluruh unit test Vitest sekali jalan |
| `npm run build` | Menjalankan `type-check` dan `vite build` secara paralel |
| `npm run build-only` | Hanya membangun bundle produksi ke `dist/` |
| `npm run lint` | Menjalankan Oxlint dan ESLint dengan auto-fix |
| `npm run format` | Memformat kode sumber `src/` menggunakan Prettier |

### Troubleshooting

| Gejala | Penyebab & Solusi |
| --- | --- |
| Error `Unsupported engine` saat `npm install` | Versi Node.js di bawah `22.18.0`. Perbarui Node.js (disarankan `nvm use 22`). |
| Pop-up *"Layanan ... sedang tidak tersedia"* (`503` / koneksi gagal) | Service backend tujuan pada `VITE_KDx_URL` belum menyala atau URL di `.env` salah. Pastikan backend berjalan dan port sesuai (`8081`–`8085`). |
| CORS error saat memanggil backend lokal | Pastikan `ALLOWED_ORIGINS` pada backend menyertakan `http://localhost:5173`. |
| Otomatis keluar ke `/login` dengan pesan sesi berakhir | Token JWT kedaluwarsa (TTL 8 jam) atau `JWT_SECRET` antarservice tidak sama. Login ulang di `/login` dan samakan `JWT_SECRET` di seluruh service. |
| Ikon muncul sebagai tanda tanya (`?`) | Nama ikon pada `<AppIcon name="..." />` belum terdaftar di `MAP` pada `src/components/ds/AppIcon.vue`. Daftarkan ikon Phosphor terkait lewat MR Tim DS. |
