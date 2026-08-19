# Design System — Internity

Dokumen ini adalah acuan visual untuk web app (dashboard) Internity: warna, tipografi, layout, dan komponen.

**Konteks produk:** aplikasi jurnal PKL (Praktik Kerja Lapangan) harian — dipakai siswa untuk mengisi catatan kegiatan harian, dan dipakai **pihak sekolah** (guru pembimbing) serta **pihak perusahaan** (pembimbing lapangan) untuk memonitor dan memverifikasi/approve jurnal tersebut. Karena datanya jadi dasar penilaian resmi siswa, tone visual harus terasa **kredibel dan bisa dipertanggungjawabkan**.

**Gaya yang dituju: Formal & Terstruktur** — bersih, rapi, sudut tidak terlalu membulat, informasi berjenjang jelas (siapa mengisi → siapa memverifikasi → status apa). Formal di sini bukan berarti kaku/monoton seperti web instansi lama; tetap modern, cukup napas (whitespace), dan enak dipakai harian — hanya saja elemen playful (animasi berlebihan, warna riang, bentuk sangat bulat) dikurangi supaya kesannya "laporan resmi", bukan "aplikasi konsumen".

---

## 1. Brand

**Nama:** Internity
**Logomark:** bentuk pita/loop yang saling mengait (interlocking loop) dalam warna navy `#06182B` dengan aksen teal `#0F8389` di ujungnya. Bentuk ini secara natural mengesankan *koneksi, kontinuitas, dan kesatuan* — cocok dijadikan motif signature di seluruh produk (lihat bagian 7).

**Penggunaan logo:**
- Clear space minimum di sekeliling logo = tinggi huruf "I" pada logo.
- Di atas background terang (`#FFFFFF` / `#F3F6F7`) → gunakan logo versi penuh warna (navy + teal).
- Di atas background gelap (`#06182B`) → gunakan versi mono putih.
- Jangan menaruh logo di atas background dengan kontras rendah (mis. teal di atas navy langsung).

---

## 2. Color System

Warna dasar sudah ditentukan. Di bawah ini dipetakan jadi **token semantik** supaya konsisten dipakai di komponen.

### 2.1 Primary

| Token | Hex | Peran |
|---|---|---|
| `color-primary-900` (Navy) | `#06182B` | Teks utama, sidebar/nav gelap, heading besar |
| `color-primary-600` (Teal) | `#0F8389` | Warna brand utama — tombol utama, tab aktif, highlight |
| `color-primary-500` (Blue) | `#0C49C9` | Aksi sekunder — link, info, elemen interaktif (checkbox, focus ring) |

### 2.2 Secondary / Neutral

| Token | Hex | Peran |
|---|---|---|
| `color-bg` | `#F3F6F7` | Background utama app (canvas di belakang card) |
| `color-border` | `#E6EAF0` | Border, divider, background card sekunder/hover |
| `color-text-muted` | `#5D6B80` | Teks sekunder, label, placeholder, caption |
| `color-surface` | `#FFFFFF` | Background card/panel/modal |

### 2.3 Semantic (status) — turunan yang harmonis dengan palet di atas

Dashboard butuh warna status. Ini dipilih agar tone-nya selaras (saturasi & value mirip teal/blue di atas), bukan warna generik.

| Token | Hex | Peran |
|---|---|---|
| `color-success` | `#1FA971` | Berhasil, aktif, positif |
| `color-warning` | `#E0A82E` | Peringatan, pending |
| `color-danger` | `#D64545` | Error, gagal, destructive action |
| `color-info` | `#0C49C9` | Info (pakai `color-primary-500`) |

### 2.4 Aturan kontras

- Teks di atas `#06182B` → putih (`#FFFFFF`) atau `#F3F6F7`.
- Teks di atas `#0F8389` / `#0C49C9` → putih.
- Teks body di atas `#F3F6F7` / `#FFFFFF` → `#06182B` (heading) atau `#5D6B80` (secondary).
- Semua kombinasi di atas sudah lolos WCAG AA untuk teks ≥14px.

---

## 3. Typography

Karena target user adalah pihak sekolah dan perusahaan yang memakai data ini untuk keperluan resmi/penilaian, font dipilih yang **formal, netral, dan sangat legible** — bukan rounded/playful. Tetap satu keluarga font untuk UI + satu font monospace khusus angka/data supaya tabel rekap (kehadiran, jam kerja) mudah dipindai mata.

| Role | Font | Alasan |
|---|---|---|
| **Display / Heading** | **Public Sans** (600–700) | Sans-serif humanis dengan proporsi tegas dan netral — dipakai di banyak sistem digital pemerintahan/institusional karena kesannya kredibel & jelas, tanpa terasa kaku seperti Arial/Times |
| **Body / UI text** | **Public Sans** (400–500) | Satu keluarga dengan heading → konsisten, sangat terbaca di ukuran kecil untuk form & tabel panjang |
| **Data / angka & tabel** | **IBM Plex Mono** (400–500) | Angka tabular (jam masuk-pulang, jumlah hari, nilai) — kontras dengan body sans agar data gampang dibandingkan antar baris/kolom |

Kenapa bukan serif formal (mis. Times/Georgia): serif klasik terasa "dokumen cetak", sementara ini tetap produk digital harian yang dipakai berulang — Public Sans memberi kesan formal-institusional tanpa mengorbankan kenyamanan baca di layar.

Import (Google Fonts):
```html
<link href="https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
```

### Type scale

| Token | Size / Line-height | Weight | Contoh pemakaian |
|---|---|---|---|
| `text-display` | 32px / 40px | 700 | Judul halaman utama |
| `text-h1` | 24px / 32px | 700 | Judul section/card besar |
| `text-h2` | 18px / 26px | 600 | Sub-judul, nama card |
| `text-body` | 14px / 22px | 400–500 | Isi konten, deskripsi |
| `text-caption` | 12px / 18px | 500 | Label, badge, timestamp |
| `text-data` (mono) | 14px / 20px | 500 | Angka di tabel, statistik, kode |

---

## 4. Layout & Spacing

**Spacing scale** (basis 4px): `4, 8, 12, 16, 24, 32, 48, 64`

**Grid:** 12-kolom, gutter 24px, max content width 1280px, side padding 24px (mobile) / 40px (desktop).

**Struktur dasar dashboard:**
```
┌─────────────┬──────────────────────────────────────┐
│             │  Topbar: search, notif, avatar        │
│  Sidebar    ├──────────────────────────────────────┤
│  (navy bg)  │                                        │
│  - logo     │  Content area (bg #F3F6F7)             │
│  - nav      │  ┌────────────┐ ┌────────────┐        │
│    items    │  │  Card       │ │  Card       │        │
│  - user     │  │  (white,    │ │  (white,    │       │
│    footer   │  │   rounded)  │ │   rounded)  │       │
│             │  └────────────┘ └────────────┘        │
└─────────────┴──────────────────────────────────────┘
```

Sidebar gelap (`#06182B`) memberi anchor visual yang tegas dan membuat area kerja (canvas terang `#F3F6F7`) terasa lapang — kontras ini juga langsung mengangkat identitas logo (navy+teal) tanpa perlu dekorasi tambahan.

---

## 5. Shape & Elevation (kunci gaya "formal & terstruktur")

Radius dikurangi dari draf sebelumnya — sudut tetap sedikit membulat (bukan tajam 0px yang terasa dingin), tapi tidak sebulat produk consumer, supaya kesan "laporan/administrasi resmi" tetap kuat.

| Token | Value | Pemakaian |
|---|---|---|
| `radius-sm` | 4px | Input, badge, chip |
| `radius-md` | 6px | Button, dropdown |
| `radius-lg` | 8px | Card, modal, tabel container |
| `radius-full` | 999px | Avatar foto, dipakai terbatas — hanya untuk foto profil, bukan untuk tombol/badge |

**Shadow (soft, bukan hard drop-shadow):**
```css
--shadow-sm: 0 1px 2px rgba(6, 24, 43, 0.06);
--shadow-md: 0 4px 12px rgba(6, 24, 43, 0.08);
--shadow-lg: 0 8px 24px rgba(6, 24, 43, 0.12);
```
Selalu pakai warna navy (`#06182B`) sebagai basis shadow dengan opacity rendah — bukan hitam murni — supaya shadow terasa "milik" brand, bukan generik.

---

## 6. Komponen

### Button
- **Primary:** bg `#0F8389`, teks putih, `radius-md`, hover → darken 8%, `shadow-sm` saat hover.
- **Secondary:** bg putih, border `1px solid #E6EAF0`, teks `#06182B`, hover → bg `#F3F6F7`.
- **Link/tertiary:** teks `#0C49C9`, underline saat hover.
- **Destructive:** bg `#D64545`, teks putih.
- Height standar: 40px (default), 32px (compact), padding horizontal 16px.

### Card
- Bg putih, `radius-lg`, `shadow-sm`, padding 20–24px, border `1px solid #E6EAF0` (opsional, tipis).

### Input / Form & Layouting
- Bg putih, border `1px solid #E6EAF0`, `radius-sm`, height 40px.
- Focus state: border `#0C49C9` + ring `2px rgba(12,73,201,0.15)`.
- **Form Layout Constraint**: Elemen-elemen input tunggal yang tidak memiliki pasangan alamiah (seperti input 'NIP', 'Hubungan Keluarga') ditempatkan secara lebar-penuh (*full-width*) menggunakan struktur grid (`col-span-1 md:col-span-2`), memastikan keseimbangan visual dan mencegah form terlihat bolong/asimetris.
- **Kata Sandi**: Input `Kata Sandi` dan `Konfirmasi Kata Sandi` wajib di-wrap di dalam satu grup *grid responsif* mandiri sehingga posisinya selalu sejajar (*side-by-side*) satu sama lain dan menghindari perpecahan baris.
- **RBAC Matrix / Tabel Otorisasi**: Kotak centang / state *unchecked* untuk hak akses (seperti di form Create/Edit RBAC) wajib menggunakan elemen kotak kosong yang jelas (`<div className="w-3.5 h-3.5 border-2 ... />`) alih-alih hanya sebuah *em-dash* (`—`) untuk menunjukkan interaktivitas (bisa dicentang) secara lebih intuitif dan membedakannya dari opsi yang memang tidak tersedia (*unavailable*).

### Navigation (sidebar)
- Item aktif: bg `rgba(15,131,137,0.15)` (teal transparan) + teks putih + indikator kiri teal solid `4px`.
- Item non-aktif: teks `rgba(255,255,255,0.7)`, hover → `rgba(255,255,255,0.05)`.

### Badge / Status verifikasi
- `radius-sm` (bukan pill penuh — lebih formal/kotak administratif), padding 4px 10px, `text-caption`, font-weight 600.
- **Menunggu Verifikasi** → bg `#FBF2E0`, teks `#E0A82E`.
- **Disetujui Sekolah** → bg `#E7F7EF`, teks `#1FA971` (bisa ditambah ikon centang kecil).
- **Disetujui Perusahaan** → bg `#E6F0FB`, teks `#0C49C9`.
- **Terverifikasi Penuh** (disetujui kedua pihak) → bg `#06182B`, teks putih — sengaja dibuat paling "berat" secara visual karena ini status final yang paling penting.
- **Ditolak / Perlu Revisi** → bg `#FBEAEA`, teks `#D64545`.

### Tabel data
- Header: `text-caption`, teks `#5D6B80`, uppercase, letter-spacing 0.03em.
- Sel data numerik: pakai `text-data` (IBM Plex Mono), rata kanan.
- Baris hover: bg `#F3F6F7`. Divider antar baris: `1px solid #E6EAF0`.

---

## 7. Signature element

Motif **interlocking loop** dari logomark dipakai ulang (disederhanakan jadi satu garis pita tipis, statis — bukan animasi mencolok) sebagai:
- **Watermark tipis** di header dokumen/PDF jurnal yang diekspor untuk ditandatangani/diarsipkan pihak sekolah/perusahaan — opacity rendah (~5%), tidak mengganggu keterbacaan teks.
- **Empty state** — pita loop tipis warna `#E6EAF0` di belakang ilustrasi saat data kosong (mis. "Belum ada jurnal hari ini").
- **Loading indicator** — versi sangat sederhana, gerakan halus dan singkat (durasi pendek, tanpa efek playful/bouncy).

Ini elemen identitas satu-satunya yang boleh sedikit dekoratif; sisanya (card, button, form, tabel) tetap tenang dan fungsional supaya kesan formal-nya tidak terganggu.

---

## 8. Aksesibilitas

- Semua teks interaktif minimal kontras 4.5:1 terhadap background-nya.
- Focus ring wajib terlihat (pakai `#0C49C9` ring, jangan di-hilangkan dengan `outline: none` tanpa pengganti).
- Jangan gunakan warna sebagai satu-satunya penanda status — selalu sertai label/ikon (mis. badge status pakai teks, bukan cuma titik warna).
- Hormati `prefers-reduced-motion` untuk animasi signature element di atas.

---

## 9. Ringkasan token (CSS variables)

```css
:root {
  /* Primary */
  --color-navy: #06182B;
  --color-teal: #0F8389;
  --color-blue: #0C49C9;

  /* Secondary */
  --color-bg: #F3F6F7;
  --color-border: #E6EAF0;
  --color-text-muted: #5D6B80;
  --color-surface: #FFFFFF;

  /* Semantic */
  --color-success: #1FA971;
  --color-warning: #E0A82E;
  --color-danger: #D64545;

  /* Radius */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-full: 999px;

  /* Shadow */
  --shadow-sm: 0 1px 2px rgba(6, 24, 43, 0.06);
  --shadow-md: 0 4px 12px rgba(6, 24, 43, 0.08);
  --shadow-lg: 0 8px 24px rgba(6, 24, 43, 0.12);

  /* Font */
  --font-sans: 'Public Sans', sans-serif;
  --font-mono: 'IBM Plex Mono', monospace;
}
```

---

## 10. Layout & Komponen — Gabungan Referensi

Bagian ini mendokumentasikan elemen yang diambil dari 3 referensi (invoice dashboard, project management dashboard, dan app kamu sendiri "Perkebunan TMC"), lalu digabung dan diselaraskan dengan token warna/tipografi/shape Internity di atas (formal & terstruktur). Contoh di bawah memakai konteks nyata: **aplikasi jurnal PKL**.

### 10.1 Sidebar — grouping bertingkat + active state

Diambil dari pola **Protask** (nav dikelompokkan per section) digabung dengan **Perkebunan TMC** (grouping per fungsi/role). Karena ada 2 role monitoring (sekolah & perusahaan) + siswa, sidebar sebaiknya menyesuaikan menu per role login.

```
┌───────────────────────┐
│  ⬡ Internity           │  ← logo, height 64px
├───────────────────────┤
│  MENU UTAMA             │
│  🏠 Dashboard           │
│  📔 Jurnal Harian    ●  │  ← active: bg teal 10% + left bar 4px teal, radius-sm (bukan pill)
│  👥 Data Siswa          │
│  🏢 Data Perusahaan     │
│  ✅ Verifikasi Jurnal   │  ← khusus role sekolah/perusahaan
├───────────────────────┤
│  LAPORAN                │
│  📊 Rekap Kehadiran     │
│  📄 Cetak Jurnal (PDF)  │
├───────────────────────┤
│  OTHER MENU             │
│  ❓ Bantuan              │
├───────────────────────┤
│  👤 Nama User · Role ⌄  │  ← footer, tampilkan role (Siswa/Guru/Pembimbing) biar jelas
└───────────────────────┘
```

- Background sidebar: `#06182B` (navy) — konsisten dengan logo.
- Section label: `text-caption`, warna `rgba(255,255,255,0.45)`, spacing antar section 24px.
- Item aktif: bg `rgba(15,131,137,0.10)`, teks putih, left indicator bar `4px` solid `#0F8389`, sudut `radius-sm` — lebih tegas/kotak, tidak sebulat pill.
- Item non-aktif: teks `rgba(255,255,255,0.65)`, icon outline, hover → bg `rgba(255,255,255,0.05)`.
- Footer profil menampilkan **role** eksplisit (Siswa / Guru Pembimbing / Pembimbing Perusahaan) — penting di aplikasi multi-role seperti ini supaya user selalu sadar sedang login sebagai siapa.

### 10.2 Topbar — search + shortcut + notifikasi + avatar

Diambil dari **Cmanage**.

```
[ Judul Halaman ]     [ 🔍 Search...        Ctrl+K ]     [ ⚙ ] [ 🔔 ] [ 🧑 Nama ⌄ ]
```

- Search bar: bg `#F3F6F7`, `radius-md`, ada label shortcut `Ctrl+K` di kanan input (teks `text-caption`, bg putih, border tipis).
- Icon button (settings/notif): bulat `radius-full`, 36×36px, bg transparan → hover bg `#F3F6F7`. Notifikasi punya dot merah kecil kalau ada unread.
- Avatar + nama + chevron di paling kanan → trigger dropdown user menu.

### 10.3 Page header — judul + deskripsi + aksi utama

Gabungan dari ketiga referensi.

```
Jurnal Harian                                       [ 📅 Bulan Ini ⌄ ]  [ + Isi Jurnal ]
Catatan kegiatan PKL harian siswa.
─────────────────────────────────────────────────────────────────────
[ Tabel ] [ Kalender ]     ← opsional, untuk lihat jurnal per hari
```

- Judul: `text-h1`, deskripsi di bawahnya: `text-body`, `color-text-muted`.
- Tombol aksi utama (mis. "+ Isi Jurnal" untuk siswa, atau "Verifikasi Massal" untuk guru) selalu di kanan atas, bg `#0F8389`, `radius-md`.
- View "Kalender" berguna khusus untuk guru/pembimbing memantau pola pengisian jurnal siswa per tanggal.

### 10.4 Stat cards (ringkasan angka)

Dari **Cmanage** — dipakai di dashboard ringkasan tiap role.

```
┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐
│ 📔 Jurnal Diisi│ │ ✅ Terverifikasi│ │ ⏳ Menunggu   │ │ 👥 Siswa Aktif │
│                │ │                │ │                │ │                │
│ 24/26 hari      │ │ 20             │ │ 4              │ │ 32             │
│ ▲ 92% kehadiran │ │ ▲ dari 24 hari │ │ perlu ditinjau │ │ dari 32 siswa  │
└───────────────┘ └───────────────┘ └───────────────┘ └───────────────┘
```

- Card putih, `radius-lg`, `shadow-sm`, padding 20px.
- Angka utama pakai `text-data` (IBM Plex Mono) ukuran besar (28px).
- Untuk role sekolah/perusahaan, kartu ini jadi indikator cepat "siswa mana yang perlu ditinjau" — bisa diklik untuk langsung filter tabel di bawahnya.
- Icon di pojok kiri atas dalam chip persegi (`radius-sm`, bukan bulat) warna pastel dari primary/secondary.

### 10.5 Filter bar

Gabungan **Cmanage** (dropdown inline: Status/Category/Customer) + **Perkebunan TMC** (date range + tombol Reset Filter).

```
[ 🔍 Search...     ] [ Tanggal Mulai 📅 ] [ Tanggal Akhir 📅 ] [ Lokasi ⌄ ] [ Status ⌄ ]   [ ⟲ Reset Filter ]
```

- Semua field height 40px, `radius-sm`, border `#E6EAF0`.
- Selalu ada tombol **Reset Filter** di kanan (pola TMC) — outline button, icon reset, muncul begitu ≥1 filter aktif.
- Filter bar duduk di dalam card putih terpisah dari tabel di bawahnya, dengan jarak 16px.

### 10.6 Tabel data — pola gabungan

Ini komponen paling banyak dipakai, jadi digabung paling detail.

**Kolom identitas (baris utama):**
- Avatar/foto bulat (`radius-full`, 32px) + nama + subtext kecil (email/kode) — pola Cmanage & Protask.
- Untuk data yang punya foto dokumentasi (seperti TMC), pakai thumbnail persegi `radius-sm` 40×40px, bukan avatar bulat.

**Kolom status:** badge pill (`radius-full`, padding 4px 10px) — Active/Complete/Pending dsb, warna sesuai token semantik di section 2.3. *(dari ketiga referensi, ini konsisten dipakai semua — dipertahankan)*

**Kolom assignee/people:** avatar stack bertumpuk (overlap -8px, border putih 2px) — pola Protask, dipakai kalau satu baris melibatkan banyak orang.

**Kolom priority/tag:** dot warna kecil + label teks (bukan badge penuh) — pola Protask, dipakai untuk data yang punya level (High/Medium/Low).

**Kolom angka (nominal/upah/jumlah):** rata kanan, font `text-data` (mono) — supaya gampang dibandingkan antar baris.

**Kolom aksi:** dua pola tergantung konteks:
- **Overflow menu (⋯)** — dipakai di tabel list umum (invoice, project) → buka dropdown kecil berisi Edit/Delete/dsb.
- **Icon actions langsung** (👁 lihat / ✏️ edit / 🗑 hapus, masing-masing beda warna: biru/oranye/merah) — pola TMC, dipakai kalau aksi sering dipakai berulang dan butuh 1-klik tanpa buka menu dulu (mis. tabel dokumentasi lapangan).

**Group header row / subtotal (khusus tabel rekap):**
Pola dari TMC (tabel absensi dengan baris "Status: Harian Kebun" dan subtotal) — dipertahankan untuk tabel rekap:
```
▸ Status: Harian Kebun                         ← header grup, bg tint color-bg, bold
  No | Nama | 06 | 07 | 08 | 09 | Hari Kerja | Upah/Hari | Total | Aksi
  1  | ...  | ✓  | ✓  | ✓  | ✓  |     4      |  Rp ...   | Rp ...|  ✕
  ...
  SUBTOTAL                                     |    20     |          | Rp ...
```
- Baris grup: bg `color-bg` (`#F3F6F7`) bukan kuning generik, teks bold `color-primary-900`.
- Baris subtotal: bg `#E6EAF0`, teks bold, border-top `2px solid color-border` untuk memisahkan dari data di atasnya.
- Checkbox grid (kolom tanggal) tetap dipertahankan untuk kasus presensi — checkbox `radius-sm`, checked state bg `#0F8389`.

**Hover & divider:**
- Row hover → bg `#F3F6F7`.
- Divider antar baris → `1px solid #E6EAF0`, tanpa garis vertikal antar kolom (biar tidak terasa "kotak-kotak").

### 10.7 Pagination

Pakai pola **Cmanage** sebagai default (lebih lengkap): `Showing 5 items per page` di kiri, nomor halaman bulat (`radius-full`, active state bg `#0F8389` teks putih) di tengah, input `Go to page` di kanan.

Untuk tabel sederhana (data sedikit / modul internal), boleh pakai versi ringkas ala **Protask**: `‹ Previous  1  2  3 …  Next ›` — dipakai kalau ruang horizontal terbatas atau di dalam modal/panel kecil.

### 10.8 Catatan konsistensi

Karena referensi kamu sendiri (Perkebunan TMC) sudah pakai sidebar navy dengan active-state hijau, saat migrasi ke sistem token Internity ini tinggal ganti:
- Warna active-state hijau → teal `#0F8389` (biar konsisten dengan brand baru).
- Warna kuning pada group-header tabel → tint netral `#F3F6F7`/`#E6EAF0` (biar kuning tetap eksklusif untuk status "warning" saja, tidak dipakai dekoratif).
- Tombol hijau solid ("+ Tambah Dokumentasi") → tetap teal `#0F8389`, bentuk & posisi (kanan atas) dipertahankan karena sudah sesuai pola primary button di section 6.
