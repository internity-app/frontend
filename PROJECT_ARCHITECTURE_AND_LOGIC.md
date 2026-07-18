# DOKUMENTASI LENGKAP ARSITEKTUR & LOGIKA SISTEM FRONTEND
## Sistem Informasi Praktek Kerja Lapangan (Internity - Jurnal PKL)

Dokumen ini adalah referensi teknis komprehensif untuk pengembang (*developers*) baru maupun yang melanjutkan pemeliharaan aplikasi frontend **Internity**. Dokumen ini menjelaskan detail arsitektur, manajemen token, integrasi realtime, serta menjabarkan **seluruh rute halaman dan berkas di frontend** tanpa ada yang terlewat, lengkap dengan proteksi peran, fitur utama, dan logika datanya.

---

## 1. ARSITEKTUR UTAMA & INTEGRASI DATA

### 1.1 API Client & Autentikasi (Axios)
Pusat komunikasi data dikonfigurasi pada [api.ts](file:///d:/Code%20Programming/Internity%20-%20Jurnal%20PKL/frontend-jurnalpkl/src/lib/api.ts):
* **Base URL**: Mengambil URL endpoint dari `NEXT_PUBLIC_API_URL` (default fallback ke server staging `http://140.245.108.151`).
* **Request Interceptor**: Secara otomatis menyisipkan token Sanctum dari `localStorage` atau cookie ke dalam header permintaan sebagai `Authorization: Bearer <token>`.
* **Response Interceptor**: Mencegat respons secara global. Jika menerima respons `401 Unauthorized`, sistem secara otomatis menghapus token dari memori lokal dan mengalihkan pengguna ke halaman `/login`.

### 1.2 Sinkronisasi Realtime (Laravel Echo & Reverb WebSockets)
Konfigurasi file [echo.ts](file:///d:/Code%20Programming/Internity%20-%20Jurnal%20PKL/frontend-jurnalpkl/src/lib/echo.ts):
* Terhubung ke host Reverb di backend menggunakan port WebSocket `80` (staging) atau `6001` (lokal).
* Digunakan oleh halaman Chats untuk mendengarkan pesan masuk baru secara instan pada private channel obrolan.

### 1.3 Manajemen State Server (TanStack React Query)
Dikonfigurasi melalui [QueryProvider.tsx](file:///d:/Code%20Programming/Internity%20-%20Jurnal%20PKL/frontend-jurnalpkl/src/providers/QueryProvider.tsx):
* Mengelola caching dan siklus hidup data server secara terpusat.
* Data mutasi (`mutations`) secara otomatis memicu invalidasi kunci kueri (`queryKeys`) terkait untuk meremajakan visual tanpa muat ulang halaman (*zero-reload*).

### 1.4 Global Context State
* **AuthContext.tsx**: Menyimpan data user login, role, list permission, token, dan fungsi bantu check `hasRole` dan `hasPermission`.
* **LayoutContext.tsx**: Menyimpan status responsif layout seperti buka-tutup sidebar utama dan pengaturan mode tampilan dashboard.

---

## 2. DETAIL SELURUH FILE DAN RUTE HALAMAN FRONTEND

Di bawah ini adalah pemetaan teknis untuk seluruh file halaman dan rute di dalam proyek frontend:

### 2.1 File Utama Root (`src/app/`)
* **layout.tsx**: Root layout utama pembungkus aplikasi. Mengintegrasikan `QueryProvider`, `AuthProvider`, dan `LayoutProvider` ke seluruh aplikasi.
* **page.tsx**: Halaman landas root. Berisi logika pengalihan instan: jika token tersedia diredirect ke `/dashboard`, jika kosong diredirect ke `/login`.

### 2.2 Grup Autentikasi (`src/app/(auth)/`)
* **login/page.tsx**:
  - *Fitur*: Form autentikasi email/username dan sandi.
  - *Proteksi*: Publik (dapat diakses tanpa login).
  - *Logika*: Mengirim data login ke `/v1/auth/login`, menyimpan token ke `localStorage`, mengisi data user ke `AuthContext`, dan mengalihkan ke `/dashboard`.
* **forgot-password/page.tsx**:
  - *Fitur*: Form permintaan tautan reset kata sandi.
  - *Logika*: Mengirim email ke backend `/v1/auth/forgot-password`.
* **reset-password/page.tsx**:
  - *Fitur*: Form pengisian sandi baru menggunakan token reset.
  - *Logika*: Mengirim sandi baru beserta token unik ke `/v1/auth/reset-password`.

### 2.3 Grup Dashboard Utama (`src/app/dashboard/`)
* **layout.tsx**: Layout dashboard terproteksi. Menampilkan sidebar dinamis, header, dan area konten utama.
  - *Proteksi*: Memastikan pengguna terautentikasi (mencegat dan meredirect ke `/login` jika tidak ada token).
* **page.tsx (Dashboard Home)**:
  - *Fitur*: Panel ringkasan statistik (jumlah siswa aktif, total instansi mitra, jurnal menunggu validasi, dll.) serta grafik presensi.
  - *Proteksi*: Pengguna terautentikasi (menyesuaikan widget yang tampil berdasarkan peran login).

### 2.4 Sub-Modul Dashboard Akademik (`src/app/dashboard/academic-year/`)
* **page.tsx**:
  - *Fitur*: Menampilkan daftar tahun ajaran dan periode pelaksanaan PKL.
  - *Proteksi*: Izin `academic-years:read` (Super Admin, Hubin).
* **period/create/page.tsx**:
  - *Fitur*: Form pembuatan periode magang baru (Tanggal Mulai, Tanggal Selesai, Tahun Ajaran).
  - *Proteksi*: Izin `academic-years:create`.
* **period/[id]/edit/page.tsx**:
  - *Fitur*: Form penyuntingan detail tanggal periode PKL.
  - *Proteksi*: Izin `academic-years:update`.

### 2.5 Sub-Modul Pengumuman (`src/app/dashboard/announcements/`)
* **page.tsx**:
  - *Fitur*: Manajemen pengumuman sekolah (daftar, pencarian, dan tombol hapus).
  - *Proteksi*: Izin `announcements:read`.
* **create/page.tsx**:
  - *Fitur*: Form pembuatan pengumuman baru dilengkapi editor konten dan select target (semua kelas / jurusan).
  - *Proteksi*: Izin `announcements:create`.
* **view/page.tsx**:
  - *Fitur*: Halaman untuk membaca isi detail pengumuman bagi siswa dan guru.
  - *Proteksi*: Dapat dibaca oleh seluruh peran aktif.
* **[id]/edit/page.tsx**:
  - *Fitur*: Form edit pengumuman yang sudah terbit.
  - *Proteksi*: Izin `announcements:update`.

### 2.6 Sub-Modul Template Penilaian (`src/app/dashboard/assessment-templates/`)
* **page.tsx**:
  - *Fitur*: Menampilkan master template penilaian keahlian per jurusan.
  - *Proteksi*: Izin `assessment-templates:read` (Super Admin, Kaprog).
* **create/page.tsx**:
  - *Fitur*: Form pembuatan template rubrik baru dengan input dinamis komponen (nama rubrik, bobot %, skor maksimal).
  - *Proteksi*: Izin `assessment-templates:create`.
* **[id]/edit/page.tsx**:
  - *Fitur*: Form modifikasi rubrik penilaian (menambah/menghapus/mengedit bobot komponen).
  - *Proteksi*: Izin `assessment-templates:update`.

### 2.7 Audit System (`src/app/dashboard/audit-logs/`)
* **page.tsx**:
  - *Fitur*: Tabel jejak riwayat aktivitas sistem (siapa melakukan apa, IP address, waktu kejadian).
  - *Proteksi*: Izin `audit-logs:read` (Eksklusif Super Admin).

### 2.8 Konsultasi Chats (`src/app/dashboard/chats/`)
* **page.tsx**:
  - *Fitur*: Ruang obrolan interaktif antara pembimbing sekolah, pembimbing industri, dan siswa.
  - *Proteksi*:
    - Mengalihkan (*redirect*) peran `Hubin`, `Kepala Sekolah`, `Kaprog`, dan `Wali Kelas` kembali ke `/dashboard`.
    - Jika peran `Super Admin`, diizinkan masuk namun dalam status **Read-Only** (Form pesan disembunyikan, tombol dinonaktifkan).

### 2.9 Sub-Modul Perusahaan / Instansi Mitra (`src/app/dashboard/companies/`)
* **page.tsx**:
  - *Fitur*: Tabel daftar instansi DUDI mitra sekolah, pencarian, dan filter wilayah.
  - *Proteksi*: Izin `companies:read`.
* **create/page.tsx**:
  - *Fitur*: Form pendaftaran perusahaan mitra baru (nama, alamat, penanggung jawab).
  - *Proteksi*: Izin `companies:create`.
* **[id]/edit/page.tsx**:
  - *Fitur*: Form edit informasi detail instansi DUDI.
  - *Proteksi*: Izin `companies:update`.

### 2.10 Sub-Modul Kelulusan Alumni (`src/app/dashboard/kelulusan/`)
* **page.tsx**:
  - *Fitur*: Halaman kelulusan siswa magang.
  - *Proteksi*: Eksklusif peran **Kepala Sekolah** dan **Super Admin**.
  - *Logika*: Tombol kelulusan hanya aktif jika siswa bersangkutan memiliki sertifikat sekolah berstatus `active` (sudah TTD). Finalisasi memicu penguncian data magang siswa menjadi read-only, ubah status user menjadi nonaktif, dan ubah role menjadi Alumni.

### 2.11 Sub-Modul Jurusan & Kelas (`src/app/dashboard/major-class/`)
* **page.tsx**:
  - *Fitur*: Menampilkan daftar jurusan sekolah dan pembagian kelas.
  - *Proteksi*: Izin `major-classes:read`.
* **class/create/page.tsx**:
  - *Fitur*: Form pembuatan kelas baru dan penugasan Wali Kelas terkait.
  - *Proteksi*: Izin `classes:create`.
* **class/[id]/page.tsx**:
  - *Fitur*: Halaman detail kelas untuk melihat daftar siswa di dalamnya.
  - *Proteksi*: Izin `classes:read`.
* **class/[id]/edit/page.tsx**:
  - *Fitur*: Form edit nama kelas atau penggantian wali kelas.
  - *Proteksi*: Izin `classes:update`.

### 2.12 Pengaturan Akun (`src/app/dashboard/pengaturan/`)
* **page.tsx**:
  - *Fitur*: Pembaruan profil user (nama, kontak, foto profil) serta pad tanda tangan digital untuk Kepala Sekolah/Guru.
  - *Proteksi*: Terbuka untuk seluruh pengguna terautentikasi.

### 2.13 Evaluasi Sekolah - Penilaian Sidang (`src/app/dashboard/penilaian/sidang/`)
* **page.tsx**:
  - *Fitur*: Form input nilai sidang internal sekolah oleh Guru Penguji (Kaprog).
  - *Proteksi*: Peran **Kaprog/Kaprodi** dan **Super Admin**.
  - *Logika*: Mencegah input nilai melebihi batas maksimal rubrik. **Kunci Periode Global**: dinonaktifkan jika tanggal berjalan < tanggal selesai PKL siswa (`end_date`).

### 2.14 Manajemen Penempatan Siswa (`src/app/dashboard/placements/`)
* **page.tsx**:
  - *Fitur*: Daftar plot penempatan siswa ke perusahaan (alokasi magang).
  - *Proteksi*: Izin `placements:read`.
* **create/page.tsx**:
  - *Fitur*: Form alokasi siswa ke instansi DUDI, pemilihan pembimbing sekolah, dan tanggal periode pelaksanaan magang.
  - *Proteksi*: Izin `placements:create`.
* **[id]/edit/page.tsx**:
  - *Fitur*: Form perubahan lokasi magang atau pergantian guru pembimbing penempatan.
  - *Proteksi*: Izin `placements:update`.

### 2.15 Sub-Modul Kuesioner Evaluasi (`src/app/dashboard/questionnaires/`)
* **page.tsx**:
  - *Fitur*: Menampilkan kuesioner umpan balik tengah periode magang.
  - *Proteksi*: Izin `questionnaires:read`.
* **create/page.tsx**:
  - *Fitur*: Form pembuat kuesioner baru berisi daftar pertanyaan skala penilaian.
  - *Proteksi*: Izin `questionnaires:create`.
* **[id]/edit/page.tsx**:
  - *Fitur*: Form edit daftar pertanyaan kuesioner.
  - *Proteksi*: Izin `questionnaires:update`.

### 2.16 Hak Akses Sistem RBAC (`src/app/dashboard/rbac/`)
* **page.tsx**:
  - *Fitur*: Tabel daftar peran (Role) sistem.
  - *Proteksi*: Izin `rbac:read` (Super Admin).
* **create/page.tsx**:
  - *Fitur*: Form pembuatan role baru dan penugasan daftar izin (*permissions*).
  - *Proteksi*: Izin `rbac:create`.
* **[id]/page.tsx**:
  - *Fitur*: Tinjauan detail role beserta kumpulan hak akses izin terkait.
  - *Proteksi*: Izin `rbac:read`.

### 2.17 Rekap Nilai Akhir PKL (`src/app/dashboard/rekap-nilai/`)
* **page.tsx**:
  - *Fitur*: Tabel kompilasi nilai akhir magang gabungan sekolah & industri per jurusan/kelas dengan ekspor ke CSV berformat UTF-8 BOM.
  - *Proteksi*: Seluruh Peran Sekolah dan Super Admin.

### 2.18 Laporan Harian & Presensi (`src/app/dashboard/reports/`)
* **attendance/page.tsx**:
  - *Fitur*: Rekapitulasi kehadiran harian siswa magang (Hadir, Terlambat, Alpha, Izin).
  - *Proteksi*: Izin `reports:read`.
* **journal/page.tsx**:
  - *Fitur*: Rekap deskripsi jurnal aktivitas harian siswa magang per kelas.
  - *Proteksi*: Izin `reports:read`.

### 2.19 Pengguna Sekolah (`src/app/dashboard/school-users/`)
* **page.tsx**:
  - *Fitur*: Daftar staf sekolah (Guru, Wali Kelas, Kepala Sekolah, Hubin, Kaprog).
  - *Proteksi*: Izin `school-users:read`.
* **create/page.tsx**:
  - *Fitur*: Form registrasi akun staf sekolah baru.
  - *Proteksi*: Izin `school-users:create`.
* **[id]/edit/page.tsx**:
  - *Fitur*: Form edit data staf sekolah.
  - *Proteksi*: Izin `school-users:update`.

### 2.20 Validasi & TTD Sertifikat Sekolah (`src/app/dashboard/sertifikat/`)
* **page.tsx**:
  - *Fitur*: Validasi kelayakan nilai dan pembubuhan TTD digital oleh Kepala Sekolah pada draf sertifikat kelulusan.
  - *Proteksi*: TTD digital eksklusif hanya untuk **Kepala Sekolah** dan **Super Admin**. Hubin/Kaprog hanya bisa meninjau draf.

### 2.21 Catatan Pembinaan (`src/app/dashboard/tindak-lanjut/`)
* **page.tsx**:
  - *Fitur*: Log pembinaan dan tindak lanjut pasca kuesioner dengan panel form inline kanan (split-screen).
  - *Proteksi*: Hubin, Kaprog, Pembimbing Sekolah, Super Admin.

### 2.22 Pengguna Umum & Super Admin (`src/app/dashboard/users/`)
* **page.tsx**:
  - *Fitur*: Tabel utama daftar user sistem.
  - *Proteksi*: Izin `users:read` (Super Admin).
* **create/page.tsx**:
  - *Fitur*: Form pendaftaran user baru.
  - *Proteksi*: Izin `users:create`.
* **[id]/edit/page.tsx**:
  - *Fitur*: Form edit kata sandi atau status aktif user.
  - *Proteksi*: Izin `users:update`.

### 2.23 Operasional Industri (`src/app/dashboard/company/`)
* **allocations/page.tsx**:
  - *Fitur*: Daftar detail siswa magang yang ditempatkan pada perusahaan.
  - *Proteksi*: Izin `mentor-allocations:read`.
* **allocations/[id]/edit/page.tsx**:
  - *Fitur*: Form perubahan alokasi instansi tempat kerja siswa.
  - *Proteksi*: Izin `mentor-allocations:update`.
* **assessments/page.tsx**:
  - *Fitur*: Input nilai industri (manual & impor CSV template).
  - *Proteksi*: Admin Perusahaan, Pembimbing Perusahaan, Super Admin.
  - *Logika*: Kunci Periode Global divalidasi.
* **branches/page.tsx**:
  - *Fitur*: Tabel cabang kantor perusahaan dan jangkauan koordinat geofence (radius presensi).
  - *Proteksi*: Izin `company-branches:read`.
* **branches/create/page.tsx**:
  - *Fitur*: Form koordinat latitude/longitude cabang baru.
  - *Proteksi*: Izin `company-branches:create`.
* **branches/[id]/edit/page.tsx**:
  - *Fitur*: Form edit koordinat geofence.
  - *Proteksi*: Izin `company-branches:update`.
* **certificates/page.tsx**:
  - *Fitur*: Unggah sertifikat industri dalam format PDF (maksimal 5MB) dengan dropzone interaktif.
  - *Proteksi*: Admin Perusahaan, Pembimbing Perusahaan, Super Admin.
* **profile/page.tsx**:
  - *Fitur*: Manajemen detail profil instansi perusahaan.
  - *Proteksi*: Izin `company-profile:read`.
* **schedules/page.tsx**:
  - *Fitur*: Kalender jadwal hari kerja kerja perusahaan dan libur nasional.
  - *Proteksi*: Akses perusahaan.
* **shifts/page.tsx**:
  - *Fitur*: Pengaturan jam shift kerja masuk dan pulang siswa.
  - *Proteksi*: Izin `work-schedules:read`.
* **shifts/create/page.tsx**:
  - *Fitur*: Form setup jam kerja shift baru.
  - *Proteksi*: Izin `work-schedules:create`.
* **shifts/[id]/edit/page.tsx**:
  - *Fitur*: Form modifikasi jam kerja shift.
  - *Proteksi*: Izin `work-schedules:update`.
* **staffs/page.tsx**:
  - *Fitur*: Daftar staf pembimbing lapangan industri (mentor).
  - *Proteksi*: Izin `company-staffs:read`.
* **staffs/create/page.tsx**:
  - *Fitur*: Form tambah staf mentor pembimbing industri baru.
  - *Proteksi*: Izin `company-staffs:create`.
* **staffs/[id]/edit/page.tsx**:
  - *Fitur*: Form penyuntingan akun staf industri.
  - *Proteksi*: Izin `company-staffs:update`.
* **validate-attendance/page.tsx**:
  - *Fitur*: Tabel verifikasi kehadiran masuk/pulang harian siswa magang. Menyediakan tombol approval kehadiran, checkout paksa bagi siswa lupa clock-out, dan input presensi manual.
  - *Proteksi*: Akses perusahaan.
* **validate-journal/page.tsx**:
  - *Fitur*: Log jurnal harian siswa magang untuk disetujui/ditolak oleh pembimbing lapangan.
  - *Proteksi*: Akses perusahaan.
* **validate-weekly/page.tsx**:
  - *Fitur*: Modul validasi dan pembubuhan TTD digital pembimbing industri untuk rekap jurnal mingguan siswa.
  - *Proteksi*: Akses perusahaan.

---

## 3. ELEMEN UI UTAMA (`src/components/ui/`)
* **SignaturePad.tsx**: Canvas interaktif berbasis sentuhan/mouse untuk merekam tanda tangan digital pengguna dan mengonversinya menjadi format gambar base64 layak unggah.
* **Toast.tsx**: Alert pemberitahuan aksi terapung (*success/error/warning*) reaktif dengan pewarnaan yang elegan.
* **Table.tsx**: Komponen tabel terstandarisasi yang responsif terhadap ukuran layar mobile dan desktop.
* **StatCard.tsx**: Komponen visual kartu indikator ringkasan statistik dashboard.
* **AlertModal.tsx & Modal.tsx**: Komponen overlay dialog terstandarisasi untuk modal konfirmasi tindakan krusial.
* **Badge.tsx**: Label status berwarna harmonis (Emerald, Amber, Red, Purple) untuk membedakan kategori data.
