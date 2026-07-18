# TEMPLAT PENGUJIAN MUTU & SKENARIO UJI END-TO-END FRONTEND
## Sistem Informasi Praktek Kerja Lapangan (Internity - Jurnal PKL)

Dokumen ini adalah daftar skenario pengujian penjaminan mutu (*Quality Assurance*) untuk seluruh modul, rute halaman, otorisasi hak akses, dan proses bisnis di frontend aplikasi **Internity**.

---

## 1. LEMBAR INFORMASI PENGUJIAN
* **Tanggal Pengujian**: ________________________
* **Nama Penguji**: ________________________
* **Versi Build Frontend**: Next.js (App Router Production Build)
* **Hasil Akhir**: [  ] Lulus / [  ] Gagal dengan Catatan

---

## 2. PENGUJIAN MODUL AUTENTIKASI & LAYOUT (AUTH & ROUTING GUARDS)

### [ ] Skenario 1.1: Login Pengguna
* **Langkah Uji**:
  1. Akses halaman `/login`.
  2. Klik login tanpa mengisi username & password.
  3. Masukkan password salah, klik login.
  4. Masukkan kredensial benar, klik login.
* **Hasil yang Diharapkan**:
  - Validasi error muncul jika field kosong.
  - Toast error merah tampil jika sandi salah.
  - Redirect berhasil ke `/dashboard` dan token tersimpan di `localStorage` jika sukses.

### [ ] Skenario 1.2: Pemulihan Password (Forgot & Reset Password)
* **Langkah Uji**:
  1. Akses `/forgot-password`, isi email terdaftar, klik kirim.
  2. Buka URL reset password di email, ketik password baru di `/reset-password`, klik reset.
* **Hasil yang Diharapkan**:
  - Toast hijau sukses terkirim.
  - Form reset password berhasil memvalidasi sandi baru dan mengalihkan kembali ke `/login`.

### [ ] Skenario 1.3: Bypass Rute Terproteksi (Dashboard Security Guard)
* **Langkah Uji**:
  1. Hapus token dari `localStorage`.
  2. Coba buka URL `/dashboard`, `/dashboard/pengaturan`, atau `/dashboard/users`.
* **Hasil yang Diharapkan**:
  - Sistem langsung mengalihkan rute kembali ke `/login`.

---

## 3. PENGUJIAN MASTER DATA SEKOLAH (ACADEMIC YEAR, ANNOUNCEMENTS, TEMPLATES)

### [ ] Skenario 2.1: Tahun Akademik & Periode PKL (Academic Year)
* **Langkah Uji**:
  1. Akses `/dashboard/academic-year`.
  2. Klik **Tambah Periode** di `/dashboard/academic-year/period/create`. Isi data form, klik simpan.
  3. Edit periode terdaftar di `/dashboard/academic-year/period/[id]/edit`, ubah tanggal selesai.
* **Hasil yang Diharapkan**:
  - Daftar tahun ajaran ter-render rapi.
  - Transaksi create & edit sukses dan terperbarui di tabel secara reaktif.

### [ ] Skenario 2.2: Manajemen Pengumuman (Announcements)
* **Langkah Uji**:
  1. Akses `/dashboard/announcements`.
  2. Klik **Buat Pengumuman** di `/dashboard/announcements/create`. Isi judul, konten editor, sasaran kelas, klik simpan.
  3. Akses halaman view `/dashboard/announcements/view` untuk membaca detail pengumuman.
  4. Edit pengumuman terdaftar di `/dashboard/announcements/[id]/edit`.
* **Hasil yang Diharapkan**:
  - Form validasi berjalan saat input kosong.
  - Pengumuman tersimpan dan langsung tampil di halaman daftar baca pengumuman.

### [ ] Skenario 2.3: Rubrik Penilaian Jurusan (Assessment Templates)
* **Langkah Uji**:
  1. Akses `/dashboard/assessment-templates`.
  2. Klik **Buat Rubrik** di `/dashboard/assessment-templates/create`. Tambahkan komponen dinamis (Disiplin, Etika, dll.), tentukan bobot (%) dan batas skor maksimal, klik simpan.
  3. Edit template di `/dashboard/assessment-templates/[id]/edit`.
* **Hasil yang Diharapkan**:
  - Total bobot komponen divalidasi tidak boleh melebihi atau kurang dari 100%.
  - Template rubrik sukses terdaftar.

---

## 4. PENGUJIAN AUDIT LOGS, CHATS, DAN RBAC

### [ ] Skenario 3.1: Jejak Audit Sistem (Audit Logs)
* **Langkah Uji**:
  1. Login sebagai **Super Admin**.
  2. Akses halaman `/dashboard/audit-logs`.
  3. Gunakan filter pencarian user atau filter event aksi.
* **Hasil yang Diharapkan**:
  - Menampilkan tabel jejak IP address dan log aktivitas sistem secara lengkap.
  - Filter pencarian dan pagination berjalan dengan lancar.

### [ ] Skenario 3.2: Konsultasi Chats & Proteksi Halaman
* **Langkah Uji**:
  1. Login sebagai **Hubin** atau **Kepala Sekolah** atau **Wali Kelas**, lalu buka `/dashboard/chats`.
  2. Login sebagai **Super Admin**, buka `/dashboard/chats`.
  3. Login sebagai **Pembimbing Perusahaan** atau **Siswa**, buka `/dashboard/chats`, kirim pesan.
* **Hasil yang Diharapkan**:
  - Peran Hubin, Kepsek, Wali Kelas secara otomatis diblokir dan diredirect ke `/dashboard`.
  - Super Admin dapat membaca chat (Read-Only) namun form kirim pesan disembunyikan.
  - Pembimbing Perusahaan dan Siswa dapat saling bertukar pesan secara realtime.

### [ ] Skenario 3.3: Hak Akses RBAC (Role-Based Access Control)
* **Langkah Uji**:
  1. Login sebagai **Super Admin**. Buka `/dashboard/rbac`.
  2. Klik **Buat Role** di `/dashboard/rbac/create`, centang kumpulan izin permissions, simpan.
  3. Akses detail role di `/dashboard/rbac/[id]`.
* **Hasil yang Diharapkan**:
  - Role baru terdaftar dan izin terpetakan dengan tepat ke dalam user yang ditugaskan role tersebut.

---

## 5. PENGUJIAN MANAGEMENT PENEMPATAN & KUESIONER

### [ ] Skenario 4.1: Alokasi Penempatan Siswa (Placements)
* **Langkah Uji**:
  1. Akses `/dashboard/placements`.
  2. Klik **Tambah Penempatan** di `/dashboard/placements/create`. Pilih siswa, instansi DUDI, guru pembimbing, dan tanggal mulai/selesai PKL, simpan.
  3. Edit detail penempatan di `/dashboard/placements/[id]/edit`.
* **Hasil yang Diharapkan**:
  - Pengecekan konflik: Siswa yang sudah ditempatkan di tempat lain tidak boleh dipilih kembali.
  - Alokasi penempatan sukses disimpan.

### [ ] Skenario 4.2: Kuesioner Evaluasi Tengah Periode (Questionnaires)
* **Langkah Uji**:
  1. Akses `/dashboard/questionnaires`.
  2. Buat form kuesioner di `/dashboard/questionnaires/create` (isi list pertanyaan umpan balik).
  3. Edit pertanyaan di `/dashboard/questionnaires/[id]/edit`.
* **Hasil yang Diharapkan**:
  - Kuesioner sukses dibuat dan dapat diisi oleh siswa atau pembimbing industri pada masa evaluasi tengah periode.

---

## 6. PENGUJIAN EVALUASI SEKOLAH (SMK301 - SMK305)

### [ ] Skenario 5.1: SMK301 - Penilaian Sidang Sekolah (Kaprog)
* **Langkah Uji**:
  1. Buka `/dashboard/penilaian/sidang`.
  2. Pilih siswa magang yang tanggal selesai PKL-nya belum terlewati.
  3. Pilih siswa magang yang PKL-nya sudah selesai. Ketik skor > `maximum_score` komponen, klik simpan.
  4. Ketik skor valid, klik simpan.
* **Hasil yang Diharapkan**:
  - Siswa dengan PKL belum selesai memicu warning Kunci Periode Global (form input dinonaktifkan).
  - Validasi batas nilai maksimal mencegah penyimpanan jika skor berlebih (Toast error merah).
  - Skor valid sukses disimpan ke database.

### [ ] Skenario 5.2: SMK302 - Validasi & TTD Sertifikat Sekolah (Kepsek)
* **Langkah Uji**:
  1. Buka `/dashboard/sertifikat`. Buat draf sertifikat baru.
  2. Cek sertifikat siswa yang nilainya belum lengkap (sidang/industri). Coba klik TTD.
  3. Login sebagai Kepala Sekolah yang belum setup tanda tangan di profil, klik TTD pada data layak rilis.
  4. Login sebagai Kepala Sekolah yang sudah setup tanda tangan, klik TTD pada data layak rilis.
* **Hasil yang Diharapkan**:
  - Tombol TTD mati jika nilai belum lengkap.
  - TTD diblokir jika master tanda tangan digital kosong di profil.
  - TTD sukses mengubah sertifikat menjadi `Active` dan PDF dapat dibuka.

### [ ] Skenario 5.3: SMK303 - Catatan Pembinaan & Tindak Lanjut
* **Langkah Uji**:
  1. Buka `/dashboard/tindak-lanjut`.
  2. Isi form pembinaan di panel kanan (kategori, siswa, isi catatan), klik simpan.
  3. Pilih item di tabel kiri, edit status menjadi `Completed` di panel kanan, klik simpan.
* **Hasil yang Diharapkan**:
  - CRUD berjalan reaktif secara inline (split-screen) tanpa modal popup.
  - Status awal otomatis `Pending`.

### [ ] Skenario 5.4: SMK304 - Rekap Nilai Akhir & Ekspor CSV
* **Langkah Uji**:
  1. Buka `/dashboard/rekap-nilai`. Filter berdasarkan Kelas dan Jurusan.
  2. Klik **Ekspor CSV / Excel**. Buka file di Microsoft Excel.
* **Hasil yang Diharapkan**:
  - Nilai akhir gabungan dihitung dengan rata-rata nilai sekolah dan industri.
  - Predikat kelulusan terpetakan dinamis sesuai rule master.
  - File CSV terbuka rapi tanpa kerusakan karakter encoding (mendukung UTF-8 BOM).

### [ ] Skenario 5.5: SMK305 - Kelulusan & Pengarsipan Alumni
* **Langkah Uji**:
  1. Buka `/dashboard/kelulusan`.
  2. Cari siswa yang sertifikat sekolahnya masih berstatus `draft`.
  3. Klik **"Finalisasi Kelulusan (Arsip)"** pada siswa dengan sertifikat `Active`.
  4. Coba login menggunakan akun siswa tersebut.
* **Hasil yang Diharapkan**:
  - Tombol finalisasi dinonaktifkan jika sertifikat belum aktif.
  - Kelulusan mengubah status penempatan menjadi `Completed`, nonaktifkan user siswa, mencabut token sesi, dan mengunci seluruh riwayat PKL menjadi read-only mutlak.

---

## 7. PENGUJIAN OPERASIONAL INDUSTRI & SERTIFIKAT (COM301 - COM302)

### [ ] Skenario 6.1: COM301 - Penilaian Kinerja Industri Perusahaan
* **Langkah Uji**:
  1. Login sebagai Pembimbing Industri, buka `/dashboard/company/assessments`.
  2. Pilih siswa magang aktif, klik **Unduh Template CSV**.
  3. Isi nilai di file CSV, klik **Unggah File CSV**, pilih file tersebut.
  4. Coba input manual skor melebihi batas maksimal, klik simpan.
* **Hasil yang Diharapkan**:
  - Warning Kunci Periode Global aktif jika periode PKL belum berakhir.
  - Unggah CSV sukses membaca data di browser (client-side) dan mengisi form secara reaktif.
  - Validasi skor maksimal memblokir submit jika ada input berlebih.

### [ ] Skenario 6.2: COM302 - Unggah Sertifikat Kelulusan Industri
* **Langkah Uji**:
  1. Buka `/dashboard/company/certificates`.
  2. Seret file JPG/PNG ke dropzone uploader.
  3. Seret file PDF (di bawah 5MB), isi nomor sertifikat visual, klik **Unggah Sertifikat**.
  4. Klik "Lihat PDF" pada tabel riwayat sertifikat terunggah.
  5. Klik ikon tong sampah (Hapus/Revoke) pada item sertifikat.
* **Hasil yang Diharapkan**:
  - File non-PDF ditolak.
  - File PDF berhasil diunggah, tersimpan di database, tampil di riwayat, dokumen PDF dapat dibuka di tab baru, serta dapat dihapus dengan konfirmasi.

### [ ] Skenario 6.3: Validasi Presensi & Jurnal Siswa Magang
* **Langkah Uji**:
  1. Masuk ke `/dashboard/company/validate-attendance`. Approve presensi siswa, lakukan checkout paksa pada siswa lupa checkout.
  2. Masuk ke `/dashboard/company/validate-journal`. Approve jurnal harian siswa, beri feedback catatan.
  3. Masuk ke `/dashboard/company/validate-weekly`. Berikan TTD digital persetujuan jurnal mingguan siswa.
* **Hasil yang Diharapkan**:
  - Seluruh status presensi dan jurnal langsung ter-update reaktif.
  - Checkout paksa berhasil mencatat jam keluar secara instan.
  - TTD digital jurnal mingguan tercatat di server.

### [ ] Skenario 6.4: Jam Kerja Shift & Geofence Kantor
* **Langkah Uji**:
  1. Buka `/dashboard/company/shifts`. Buat shift kerja baru (Jam Masuk, Jam Pulang), simpan.
  2. Buka `/dashboard/company/branches`. Daftarkan titik koordinat kantor dan radius toleransi geofence presensi, simpan.
* **Hasil yang Diharapkan**:
  - Shift kerja dan koordinat cabang geofence sukses disimpan untuk membatasi lokasi dan waktu presensi mobile siswa magang.

---

## 8. PENGUJIAN USER PROFILE & SETTINGS

### [ ] Skenario 7.1: Pengaturan Profil & Tanda Tangan Canvas
* **Langkah Uji**:
  1. Buka halaman `/dashboard/pengaturan`.
  2. Perbarui nama lengkap, email, nomor telepon, dan unggah foto profil baru.
  3. Gambar tanda tangan digital menggunakan pad coretan sentuh, klik **Simpan Tanda Tangan**.
* **Hasil yang Diharapkan**:
  - Data profil sukses disimpan.
  - Canvas merekam coretan tanda tangan dan menyimpannya sebagai file tanda tangan resmi di backend (`signature_file_id`).
