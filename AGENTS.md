<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Tailwind Color Shades Rule
Dalam proyek ini, hanya akhiran numerik warna Tailwind CSS berikut yang boleh digunakan pada seluruh berkas:
- **Diperbolehkan**: `50`, `100`, `200`, `300`, `400`, `500`, `600`, `700`, `800`, `900`, `950`.
- **Dilarang**: Semua akhiran selain di atas (seperti `555`, `250`, `150`, dll.).
- **Petunjuk**: Nilai `900` dengan `950` (untuk warna gelap) atau `700` (untuk warna sedang).

# CRUD Forms Layout Rule
- **Dilarang keras** menggunakan dialog/modal popup untuk form **Create** dan **Edit** pada seluruh modul CRUD kecuali jika diperintahkan secara eksplisit oleh USER.
- **Rekomendasi**: Defaultnya harus beda page (halaman tersendiri dengan rute khusus / dedicated route). Opsi lainnya adalah menggunakan panel inline / split-screen di halaman utama tanpa memicu popup modal.

# Global Typography & Font Size Rules
- **Sistem Hierarki Ukuran Font Standar**:
  Untuk menghindari teks terlalu besar (memakan ruang layout) atau terlalu kecil (sulit dibaca), gunakan skala hierarki berikut pada seluruh halaman proyek:
  1. **Judul Utama Halaman (`h1` / Page Title)**: Gunakan ukuran **`text-xl md:text-2xl`** dengan font bold (`font-bold` atau `font-extrabold`).
  2. **Judul Sekunder / Card Header (`h2` / `h3`)**: Gunakan ukuran **`text-base md:text-lg`** (maksimal `text-lg md:text-xl`).
  3. **Teks Utama, Tabel, Tombol, & Isian Form (`p`, `span`, `input`, `select`, `button`, `TableCell`)**:
     * Pada desktop (`md:`): Wajib menggunakan **`text-base`** (16px).
     * Pada mobile: Wajib menggunakan **`text-sm`** (14px).
  4. **Teks Deskripsi Pembantu / Sub-text Sekunder**:
     * Pada desktop (`md:`): Gunakan **`text-sm`** atau **`text-base`** dengan warna abu-abu (e.g. `text-zinc-500`).
     * Pada mobile: Gunakan **`text-sm`** dengan warna abu-abu.
     * **Dilarang keras** menggunakan ukuran font yang lebih kecil dari ketentuan ini (seperti `text-xs` atau `text-[10px]`) untuk teks pembantu/keterangan penjelas.
  5. **Tag Badge / Pill Label**: Gunakan ukuran **`text-sm`** dengan font bold/semibold untuk menjaga estetika visual.
- **Ukuran Teks Minimum (Seluruh Proyek)**: Besarkan teks agar tidak terlihat kekecilan di seluruh halaman:
  - Pada desktop (`md:`), ukuran font terkecil yang diperbolehkan adalah **`text-base`** (16px) untuk teks konten biasa, dan **`text-sm`** (14px) eksklusif untuk deskripsi pembantu sekunder, penanggalan, dan badge kecil.
  - Pada mobile, ukuran font terkecil yang diperbolehkan adalah **`text-sm`** (14px).
  - **Dilarang keras** menggunakan ukuran font yang lebih kecil dari ketentuan di atas (seperti `text-xs` atau `text-[10px]` / `text-[11px]`) di seluruh bagian proyek kecuali saya yang mengedit dan membuat hal tersebut secara manual.

# Performance, Scalability, & Reliability Rules (Scale: Max 1000 Users)
- **Zero Heavy Calculations in Render**: Hindari pemrosesan data berat (seperti filter besar, pengurutan, array matching bertingkat) di dalam siklus render React langsung. Gunakan `useMemo` untuk proses komparasi data statis atau memproses array dari backend.
- **Efficient API Calls (Debouncing & Request Controls)**:
  - Untuk input pencarian data dinamis (search input), wajib menerapkan **debouncing** (min. 300ms) sebelum memicu pemanggilan API ke backend guna menghindari banjir request (*API flooding*) dari browser.
  - Hindari *redundant API calls* di dalam loop `useEffect`. Selalu sertakan dependency array yang tepat dan gunakan cleanup function untuk mencegah memory leak.
- **Paginasi Sisi Server (Server-side Pagination & Sorting)**:
  - Untuk modul dengan potensi pertumbuhan data yang besar (seperti log audit, daftar siswa, guru, wali murid), dilarang melakukan pemfilteran atau pengurutan secara penuh di sisi klien. Gunakan paginasi, pencarian, dan pengurutan terintegrasi langsung ke query backend (`per_page`, `page`, `search`, `sort_by`, `order`).
- **Pemuatan Aset Optimal**:
  - Batasi ukuran berkas upload (seperti foto profil maks 2MB, dokumen import maks 5MB) di sisi frontend sebelum dikirim ke backend. Tampilkan feedback ukuran jika melebihi batas.
- **Reliability & Error Handling**:
  - Setiap API call wajib dibungkus di dalam blok `try-catch` dengan penanganan error yang jelas dan ramah pengguna (Toast Alert sukses/gagal yang intuitif).
  - Sediakan loader visual yang jelas (spinner / skeleton screen) selama data dimuat dari backend dan nonaktifkan (*disable*) tombol aksi saat submit berjalan untuk mencegah klik ganda (*double-submission*).

# State Management Rules
- **Server-State Management (TanStack Query / React Query)**:
  - Wajib menggunakan **TanStack Query** untuk mengambil, menyimpan sementara (*caching*), mensinkronisasi, dan mengupdate data server.
  - Setup Provider utama berada di [QueryProvider.tsx](file:///D:/Code%20Programming/Internity%20-%20Jurnal%20PKL/frontend-jurnalpkl/src/providers/QueryProvider.tsx). Default `staleTime` diatur ke 1 menit untuk menjamin load cepat (fast render).
  - Caching, refetching, dan prefetching data harus diselesaikan menggunakan hook `useQuery` dan `useMutation` alih-alih `useEffect` dan `useState` manual.
  - **Isolasi Query Hooks**: Seluruh deklarasi `useQuery` wajib dipisahkan ke dalam berkas-berkas custom hooks di bawah folder `src/hooks/queries/` (misalnya: `useAcademicQueries.ts`, `useClassQueries.ts`, `useUserQueries.ts`, dll.). Hal ini penting untuk mengisolasi *Query Keys* secara terpusat demi memudahkan perluasan fitur (skalabilitas ke multi-branch/perusahaan/sekolah) dan pemeliharaan jangka panjang jika terdapat perubahan URL API backend.
- **Data Consistency & Cache Invalidation Rule (PENTING)**:
  - Untuk mencegah masalah "Data Stale" atau data terlambat tampil setelah aksi Create/Edit/Delete, setiap pemanggilan `useMutation` yang berhasil (**onSuccess**) **WAJIB** secara eksplisit menghapus cache (*invalidate queries*) yang berhubungan menggunakan `queryClient.invalidateQueries({ queryKey: ["keyTerkait"] })`.
  - Pastikan menggunakan *Query Key* yang konsisten di seluruh aplikasi agar invalidasi pada satu tempat berdampak pada seluruh halaman yang menggunakan data tersebut.
- **Debounce Timer**: Untuk search input, dilarang menulis timer debounce manual menggunakan `useEffect` berulang di setiap file halaman. Wajib menggunakan custom hook `useDebounce` dari `@/hooks/useDebounce`.
- **Client-State Management (Zustand)**:
  - Wajib menggunakan **Zustand** untuk mengelola status klien global yang bersifat ringan (seperti status sidebar dashboard, notifikasi toast global, preferensi UI, dll.).
  - File store global berada di [useAppStore.ts](file:///D:/Code%20Programming/Internity%20-%20Jurnal%20PKL/frontend-jurnalpkl/src/store/useAppStore.ts).

# Business Process & Workflow Rules
- **Alur Bisnis End-to-End**:
  - Seluruh agen dan pengembang **WAJIB** merujuk pada alur end-to-end dan proses bisnis PKL yang terdokumentasi di dalam folder:
    - [Dokumentasi Alur Sistem Jurnal PKL Final.pdf](file:///c:/Users/ridho/Downloads/Jurnal%20PKL%20-%20Antigravity/Dokumentasi%20Alur%20Sistem%20Jurnal%20PKL%20Final.pdf) (Alur Sistem & Studi Kasus)
    - [Dokumentasi Alur Sistem Jurnal PKL.md](file:///c:/Users/ridho/Downloads/Jurnal%20PKL%20-%20Antigravity/Dokumentasi%20Alur%20Sistem%20Jurnal%20PKL.md) (Salinan MD Alur Sistem)
    - **Digitalisasi Jurnal PKL.xlsx** (Sheet Bisnis Proses) di folder [Jurnal PKL - Antigravity](file:///c:/Users/ridho/Downloads/Jurnal%20PKL%20-%20Antigravity)
  - Desain dan fungsi modul di frontend Next.js harus sinkron dengan tahapan operasional Pra-PKL, Pelaksanaan Harian, Perizinan, Rekapitulasi Mingguan, Penilaian Akhir, Kuesioner, Feedback, dan Penerbitan Sertifikat yang tertulis di dalam dokumen di atas.

# User Manual Override Rule
- **Dilarang keras** mengubah kembali, menghapus, atau mengembalikan (revert) kode, penyesuaian gaya visual (seperti ukuran font kecil `text-xs` / `text-[10px]`, margin, padding, border khusus), atau modifikasi fungsionalitas apa pun yang telah diubah secara manual oleh **USER** di seluruh file proyek. 
- Agen wajib menganggap perubahan manual dari USER sebagai instruksi final yang tidak boleh diganggu gugat atau diselaraskan ulang secara sepihak ke aturan default global, kecuali atas instruksi eksplisit dari USER untuk merapikannya kembali.
# Server-Side vs Client-Side Responsibilities Rule
- **Dilarang memaksakan implementasi *Client-Side Workaround*** untuk logika yang secara konseptual dan arsitektural merupakan tanggung jawab backend (Server-Side).
- Contoh kasus: Validasi integritas data kompleks, proses *Database Transaction* (seperti mengaitkan banyak tabel dalam satu request), paginasi skala besar, dan *rollback* data gagal.
- Jika agen menemukan masalah di frontend yang disebabkan oleh kekurangan API endpoint atau desain sistem backend yang tidak ideal, agen **WAJIB** memberi tahu USER secara tertulis bahwa masalah tersebut seharusnya diselesaikan di sisi backend, beserta penjelasan konsep teknisnya. Jangan secara sepihak memanipulasi *frontend* (misal: menembak API hapus setelah API buat gagal untuk mensimulasikan transaksi) kecuali USER telah secara tegas menginstruksikan untuk membuat *workaround* di *frontend* saja.

# Component Modularity Rule
- Jika file `page.tsx` mulai melebihi 300 baris, atau memiliki elemen UI yang kompleks (seperti Modal, Tabel, Form panjang), **AGEN WAJIB** memecahnya ke dalam sub-komponen terpisah (misalnya membuat folder `_components/` atau `components/` di dalam direktori modul tersebut). Hal ini untuk mencegah *Spaghetti Code* dan mempercepat *rendering*.

# Strict TypeScript Rule
- **Dilarang keras** menggunakan tipe data `any` secara sembarangan saat mengambil data dari backend.
- **AGEN WAJIB** mendefinisikan `interface` atau `type` untuk response API dari backend. Hal ini krusial agar editor dapat memberikan peringatan (*autocompletion*) secara otomatis jika ada struktur data yang berubah atau salah ketik variabel, sehingga meminimalisir *runtime error*.

# Naming Convention Rule
Agar proyek seragam dan rapi, seluruh pengembangan wajib mematuhi standar penamaan berikut:
- Nama file komponen React wajib menggunakan **PascalCase** (contoh: `UserModal.tsx`, `TableFilter.tsx`).
- Nama folder/URL routing wajib menggunakan **kebab-case** (contoh: `app/dashboard/school-users`).
- Nama fungsi, custom hooks, dan variabel wajib menggunakan **camelCase** (contoh: `useCompanyMutations`, `handleSubmit`, `userData`).
