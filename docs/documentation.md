# Dokumentasi Teknis Portal Web Internity (Frontend Next.js 16)

Dokumen ini mendefinisikan panduan arsitektur komprehensif, standar gaya pengkodean, sistem keamanan RBAC 3-Lapis (`hasRole`, `hasPermission`, `hasRoleType`), arsitektur komponen UI modular, spesifikasi teknis API, serta **ALUR KERJA & PROSES BISNIS LENGKAP** untuk 16 modul utama yang **100% Selesai & Terverifikasi (Done & Clear)** pada aplikasi web **Internity - Jurnal PKL**.

Semua pengembang, AI agent, atau kontributor proyek **wajib mematuhi arsitektur, standar tipe data (Type-Safety), dan konvensi modul ini secara 100%**.

---

## 1. Arsitektur Proyek & Structure Overview Lengkap

Proyek frontend dibangun menggunakan **Next.js 16 (App Router)** dengan **TypeScript Ketat (Strict Type-Safety)** dan arsitektur komponen modular berbasis sub-modul (`_components/`).

### Structure Overview Tree
```text
frontend-jurnalpkl/
├── docs/                          # Dokumentasi Teknis Proyek
│   └── documentation.md           # Berkas Panduan Arsitektur & Modul
├── src/
│   ├── app/                       # Next.js App Router Routes
│   │   ├── (auth)/                # Public Auth Routes (Layout Bebas Sidebar)
│   │   │   ├── login/             # Halaman Masuk Akun Pengguna (/login)
│   │   │   ├── forgot-password/   # Halaman Lupa Kata Sandi (/forgot-password)
│   │   │   └── reset-password/    # Halaman Reset Kata Sandi (/reset-password)
│   │   ├── dashboard/             # Protected Dashboard Routes (Memakai Dashboard Layout)
│   │   │   ├── layout.tsx         # Root Dashboard Layout (AuthProvider & LayoutProvider)
│   │   │   ├── page.tsx           # Dashboard Main Overview (/dashboard)
│   │   │   ├── settings/          # Pengaturan Profil, Sandi, & Tanda Tangan Master (/dashboard/settings)
│   │   │   ├── users/             # Manajemen Pengguna Multi-Role (/dashboard/users)
│   │   │   ├── rbac/              # Manajemen Role & Permission System (/dashboard/rbac)
│   │   │   ├── academic-years/    # Master Tahun Ajaran & Gelombang PKL (/dashboard/academic-years)
│   │   │   ├── majors-classes/    # Master Jurusan & Kelas (/dashboard/majors-classes)
│   │   │   ├── companies/         # Manajemen Perusahaan Mitra (/dashboard/companies)
│   │   │   ├── company/
│   │   │   │   ├── profile/       # Profil Perusahaan DUDI (/dashboard/company/profile)
│   │   │   │   ├── branches/      # Cabang & Geofence Perusahaan (/dashboard/company/branches)
│   │   │   │   ├── shifts/        # Shift Kerja Cabang Perusahaan (/dashboard/company/shifts)
│   │   │   │   ├── staffs/        # Staf Pembimbing Perusahaan (/dashboard/company/staffs)
│   │   │   │   ├── schedules/     # Kalender & Libur Cabang / Jadwal Kerja (/dashboard/company/schedules)
│   │   │   │   ├── allocations/   # Plotting Alokasi Siswa PKL (/dashboard/company/allocations)
│   │   │   │   ├── assessment-templates/ # Template Evaluasi Kinerja Industri (/dashboard/company/assessment-templates)
│   │   │   │   └── questionnaires/ # Kuesioner Evaluasi Industri (/dashboard/company/questionnaires)
│   │   │   ├── school-assessment-templates/ # Rubrik Ujian/Sidang Sekolah (/dashboard/school-assessment-templates)
│   │   │   └── feedbacks/         # Kuesioner Feedback & Survei Kepuasan (/dashboard/feedbacks)
```

---

## 2. Aturan Wajib Arsitektur Kode & Penggunaan Infrastruktur Bersama (100% Strict Rules)

Seluruh pengembang dan AI Coding Assistant **WAJIB 100% Menggunakan Infrastruktur Bersama** yang telah disiapkan di bawah ini pada setiap halaman modul dashboard tanpa ada pengecualian:

### A. Wajib Menggunakan Custom Hooks (`src/hooks/`)
Setiap halaman dashboard **DILARANG KERAS** membuat state paginasi, pencarian debounce, atau modal secara manual dari nol. Wajib menggunakan:
1. **`usePagination()`**: Untuk mengelola state `currentPage`, `perPage`, `setPaginationMeta`, `goToPage`, dan sinkronisasi paginasi tabel.
2. **`useDebounce(value, delay)`**: Untuk menunda eksekusi pencarian teks (*real-time search input*) agar tidak membebani server (default 300–400ms).
3. **`useModalState<T>()`**: Untuk mengelola status pembukaan, penutupan, dan data objek yang dipilih pada Modal Dialog.
4. **`useAlertModal()`**: Untuk mengelola konfirmasi tindakan destruktif (seperti konfirmasi Hapus Data).
5. **`useAsyncFetch()`**: Untuk enkapsulasi *loading state*, *error state*, dan pemanggilan data asinkron.

### B. Wajib Menggunakan Centralized Constants (`src/constants/`)
- **Dilarang Angka Gaib (*No Magic Numbers*)**: Ukuran item per halaman **WAJIB 100% menggunakan `DEFAULT_PAGE_SIZE`** dari `@/constants`.
- **Status & Option Maps**: Semua opsi dropdown status, enum peran, dan filter wajib bersumber dari konstanta terpusat di `@/constants`.

### C. Wajib Menggunakan Centralized UI Component System (`src/components/ui/`)
Seluruh antarmuka **DILARANG KERAS menggunakan elemen HTML bawaan polos** (seperti `<button>`, `<input>`, `<select>`, atau `<table>` tanpa wrapper) untuk menjaga estetika visual premium. Wajib menggunakan:
- **Button**: `<Button variant="solid" | "outline" | "danger" | "ghost" size="sm" | "md">`
- **Form Controls**: `<Input>`, `<Select>`, `<SearchInput>`
- **Layout Headers & Cards**: `<PageHeader>`, `<SubpageHeader>`, `<StatCard>`, `<Badge>`
- **Tables & Pagination**: `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>`, dan `<TablePagination>`
- **Modals**: `<Modal>` dan `<AlertModal>`

### D. Wajib Menggunakan Toast Notification System (`src/lib/toast.ts`)
- **Dilarang `alert()` Native**: Dilarang keras menggunakan `window.alert()` atau `console.log()` untuk umpan balik pengguna.
- **Wajib Toast**: Seluruh notifikasi respon API (Sukses, Gagal, Peringatan, Informasi) **WAJIB 100% menggunakan `toast`**:
  ```typescript
  import { toast } from "@/lib/toast";

  toast.success("Data berhasil disimpan");
  toast.error(getErrorMessage(err));
  ```

---

## 3. Arsitektur Keamanan & Sistem RBAC 3-Lapis

Portal Web Internity menggunakan arsitektur otorisasi **3-Lapis (Three-Layer RBAC Architecture)** yang dikelola secara terpusat oleh **`AuthContext.tsx`** dan dapat diterapkan secara deklaratif menggunakan komponen **`<PermissionGate>`**.

```mermaid
graph TD
    A["Permintaan Hak Akses Pengguna"] --> B{"Apakah Role = 'Super Admin'?"}
    B -- YA --> C["PERMITTED (Global Bypass - Akses Penuh)"]
    B -- TIDAK --> D{"Metode Otorisasi Yang Dipanggil"}
    D -- "hasPermission('code')" --> E{"Apakah Code Ada di user.permissions?"}
    E -- YA --> C
    E -- TIDAK --> F["DENIED (Akses Ditolak)"]
    D -- "hasRoleType('type')" --> G{"Apakah backend role_type Match?"}
    G -- YA --> C
    G -- TIDAK --> F
    D -- "hasRole('name')" --> H{"Apakah Name Ada di user.roles?"}
    H -- YA --> C
    H -- TIDAK --> F
```

---

## 4. Pola Pemrograman & Arsitektur Kode Teknis

### A. Arsitektur Komunikasi API Axios & Silent Token Refresh (`src/lib/api.ts`)
- **Base Client**: Menggunakan Axios client yang terkonfigurasi dengan `withCredentials: true` untuk menangani cookie HTTP-Only Sanctum.
- **Error Normalization**: Seluruh error HTTP 422 Unprocessable Entity dari Laravel diurai menggunakan helper `getErrorMessage(err)` yang memisahkan pesan validasi utama dan pesan rinci kolom.

### B. Pola Sub-Komponen Tabel Modular (`_components/XxxTableComponent.tsx`)
Pemisahan tanggung jawab (*Separation of Concerns*):
1. **`page.tsx`**: Mengelola state pencarian (`searchTerm`), paginasi (`currentPage`, `perPage`), modal dialog, panggilan service API, dan merender `<TablePagination>`.
2. **`_components/XxxTableComponent.tsx`**: Merender markup `<Table>`, `<TableHeader>`, `<TableBody>`, ikon kustom, badge status, dan mengeksekusi callback handler (`onEdit`, `onDelete`, `onDetail`).

---

## 5. Spesifikasi Teknis & Alur Lengkap 16 Modul Terverifikasi

---

### 1. Modul Pengaturan Akun & Tanda Tangan (`/dashboard/settings`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `PUT` | `/v1/auth/profile` | `userService.updateProfile` | Memperbarui Nama Lengkap, Email, dan No HP |
| `POST` | `/v1/auth/change-password` | `userService.changePassword` | Memperbarui kata sandi pengguna saat ini |
| `GET` | `/v1/auth/signature` | `userService.getSignature` | Mengambil berkas tanda tangan master |
| `POST` | `/v1/auth/signature` | `userService.uploadSignature` | Mengunggah gambar tanda tangan master (FormData) |
| `DELETE` | `/v1/auth/signature` | `userService.deleteSignature` | Menghapus berkas tanda tangan master |

#### B. Alur Kerja & Langkah-Langkah Fitur (Step-by-Step Flow)
1. **Masuk Menu Pengaturan**: Pengguna membuka halaman `/dashboard/settings`.
2. **Tab Ubah Profil**:
   - Pengguna mengubah nama lengkap, email, atau nomor HP pada form profil.
   - Mengklik **Simpan Profil**. Frontend memanggil `userService.updateProfile`. Toast sukses muncul dan data profil di `AuthContext` ter-update seketika.
3. **Tab Ubah Kata Sandi**:
   - Pengguna mengisikan password lama, password baru (min 8 karakter), dan konfirmasi password baru.
   - Mengklik **Perbarui Kata Sandi**. Jika validasi lulus, API `changePassword` dieksekusi dan form di-reset.
4. **Tab Tanda Tangan Digital Master**:
   - Sistem menampilkan preview tanda tangan master saat ini (jika sudah ada).
   - Pengguna dapat memilih **Mode Gambar di Canvas** (menggunakan pen/mouse/touchscreen) atau **Mode Unggah Gambar** (PNG/SVG transparansi).
   - Mengklik **Simpan Tanda Tangan**. Canvas diubah menjadi `Blob` `image/png` dan dikirim via `FormData` ke API `uploadSignature`.

---

### 2. Modul Manajemen Pengguna (`/dashboard/users`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/users` | `userService.getUsers` | Memuat daftar pengguna berpaginasi & terfilter |
| `POST` | `/v1/system/users` | `userService.createUser` | Membuat akun pengguna baru beserta profilnya |
| `GET` | `/v1/system/users/{id}` | `userService.getUserById` | Memuat rincian akun & profil relasi |
| `PUT` | `/v1/system/users/{id}` | `userService.updateUser` | Memperbarui data pengguna & profil |
| `DELETE` | `/v1/system/users/{id}` | `userService.deleteUser` | Menghapus akun pengguna (Soft Delete) |

#### B. Alur Kerja & Langkah-Langkah Fitur (Step-by-Step Flow)
1. **Navigasi & Listing Data**:
   - Membuka `/dashboard/users`. Paginasi dikelola `usePagination()`, pencarian nama/email/username menggunakan `useDebounce()` (400ms).
2. **Form Tambah Pengguna (`/users/create`)**:
   - Pengguna mengisikan Username, Nama Lengkap, Email, No HP, Password, dan memilih Role.
   - **Logika Form Dinamis berdasarkan `role_type`**:
     - Jika role ber-type **`student`**: Form menampilkan field wajib NIS, Kelas (`class_id`), dan Orang Tua (`guardian_id`).
     - Jika role ber-type **`school`**: Form menampilkan field wajib NIP.
     - Jika role ber-type **`company`**: Form menampilkan field wajib Perusahaan Mitra (`company_id`), Cabang (`company_branch_ids`), dan Jabatan.
   - **Aturan Mutual Exclusion**: Sistem mencegah kombinasi role yang bertentangan (misal: Siswa tidak bisa digabung dengan Perusahaan).
3. **Penyimpanan & Redireksi**:
   - Mengklik **Simpan Pengguna**. Memanggil `userService.createUser()`. Toast sukses ditampilkan dan halaman kembali ke `/dashboard/users`.

---

### 3. Modul Role & Permission Management (`/dashboard/rbac`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/roles` | `systemService.getRoles` | Memuat daftar seluruh peran & ID permission |
| `POST` | `/v1/system/roles` | `systemService.createRole` | Membuat peran kustom baru |
| `GET` | `/v1/system/roles/{id}` | `systemService.getRoleById` | Memuat rincian peran & daftar izin aktif |
| `PUT` | `/v1/system/roles/{id}` | `systemService.updateRole` | Memperbarui peran & sync permission |
| `DELETE` | `/v1/system/roles/{id}` | `systemService.deleteRole` | Menghapus peran kustom |
| `GET` | `/v1/system/permissions` | `systemService.getPermissions` | Memuat daftar seluruh permission sistem |

#### B. Alur Kerja & Langkah-Langkah Fitur (Step-by-Step Flow)
1. **Tampilan Grid Cards (`/dashboard/rbac`)**:
   - Menampilkan daftar role dalam bentuk Grid Card (`<RbacCardComponent />`) lengkap dengan badge jumlah user dan daftar permission aktif.
2. **Form Tambah/Edit Role (`/rbac/create` & `/rbac/[id]`)**:
   - Mengisikan Nama Role (contoh: "Pembimbing Lapangan Senior") dan Kategori (`role_type`).
   - Merender kelompok Checkbox Permission yang dikelompokkan per modul (Manajemen Pengguna, PKL, Rubrik, Feedback, dll).
   - Terdapat tombol **Select All / Deselect All** per modul untuk efisiensi penugasan izin.
3. **Penyimpanan**:
   - Mengklik **Simpan Role**. Memanggil `systemService.createRole` / `updateRole`.

---

### 4. Modul Tahun Ajaran & Periode PKL (`/dashboard/academic-years`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/academic-years` | `academicService.getAcademicYears` | Memuat daftar tahun ajaran |
| `POST` | `/v1/school/academic-years` | `academicService.createAcademicYear` | Membuat tahun ajaran baru |
| `PUT` | `/v1/school/academic-years/{id}` | `academicService.updateAcademicYear` | Mengubah data & status aktif tahun ajaran |
| `DELETE` | `/v1/school/academic-years/{id}` | `academicService.deleteAcademicYear` | Menghapus data tahun ajaran |
| `GET` | `/v1/school/internship-periods` | `academicService.getInternshipPeriods` | Memuat daftar periode PKL |
| `POST` | `/v1/school/internship-periods` | `academicService.createInternshipPeriod` | Membuat gelombang periode PKL baru |
| `PUT` | `/v1/school/internship-periods/{id}` | `academicService.updateInternshipPeriod` | Mengubah data periode PKL |
| `DELETE` | `/v1/school/internship-periods/{id}` | `academicService.deleteInternshipPeriod` | Menghapus data periode PKL |

#### B. Alur Kerja & Langkah-Langkah Fitur (Step-by-Step Flow)
1. **Navigasi Tabbed Interface**:
   - Membuka `/dashboard/academic-years`. Menyediakan 2 Tab: **Tab 1: Tahun Ajaran** dan **Tab 2: Periode PKL**.
2. **Pengelolaan Tahun Ajaran**:
   - Mengisi Tahun (contoh: "2025/2026"), Tanggal Mulai & Selesai, serta Switch Status `is_active`.
3. **Pengelolaan Gelombang Periode PKL (`/period/create`)**:
   - Memilih Tahun Ajaran induk, Nama Gelombang (contoh: "Gelombang 1 - Industri IT"), serta Rentang Tanggal Pelaksanaan PKL.

---

### 5. Modul Jurusan & Kelas (`/dashboard/majors-classes`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/majors` | `academicService.getMajors` | Memuat daftar jurusan sekolah |
| `POST` | `/v1/school/majors` | `academicService.createMajor` | Membuat data jurusan baru |
| `PUT` | `/v1/school/majors/{id}` | `academicService.updateMajor` | Mengubah jurusan & Kaprog |
| `DELETE` | `/v1/school/majors/{id}` | `academicService.deleteMajor` | Menghapus data jurusan |
| `GET` | `/v1/school/classes` | `academicService.getClasses` | Memuat daftar kelas sekolah |
| `POST` | `/v1/school/classes` | `academicService.createClass` | Membuat kelas baru |
| `PUT` | `/v1/school/classes/{id}` | `academicService.updateClass` | Mengubah kelas & Assign Pembimbing/Wali |
| `DELETE` | `/v1/school/classes/{id}` | `academicService.deleteClass` | Menghapus data kelas |

#### B. Alur Kerja Fitur & Penugasan Role (Step-by-Step Code Flow)
1. **Penyajian Jumlah Kelas Presisi (`JUMLAH KELAS`)**:
   - Pada tabel `MajorsTable`, kolom **JUMLAH KELAS** dihitung secara real-time dari relasi data kelas aktif (`allClassesList`). Jumlah kelas yang ditampilkan dijamin 100% akurat sesuai data riil kelas di jurusan tersebut.
2. **Interactive Row Selection (Filter Otomatis Tabel Kelas)**:
   - Pengguna mengklik salah satu baris Jurusan pada `MajorsTable`.
   - Baris yang dipilih **menjadi ter-highlight biru soft**.
   - Secara otomatis, tabel `ClassesTable` di sebelah kanan/bawah **menyaring daftar Kelas** hanya untuk jurusan terpilih tanpa reload halaman.
3. **Alur Penugasan Role Kaprog (`[ + Tugaskan Role ]`) pada Modal Jurusan**:
   - Pada modal Tambah/Edit Jurusan (`MajorCreateModal` / `MajorEditModal`), pengguna memilih Ketua Program Keahlian (Kaprog) dari dropdown.
   - Jika staf pembimbing yang diinginkan **belum memiliki role Kaprog**, pengguna mengklik tombol **`[ + Tugaskan Role ]`** di samping dropdown.
   - Sub-modal **"Tugaskan Role Kaprog ke Staf Pembimbing"** terbuka, menampilkan daftar staf pembimbing yang belum memiliki role Kaprog.
   - Pengguna memilih staf dan mengklik **Tugaskan Role**. Sistem memanggil `userService.updateUser(user_id, { role_ids: [...existingRoles, kaprogRoleId] })`.
   - Setelah sukses, role Kaprog ditambahkan ke objek staf pada state React lokal dan ID staf tersebut **langsung terpilih secara otomatis** pada dropdown Kaprog tanpa reload.
4. **Alur Penugasan Wali Kelas / Pembimbing Sekolah pada Form Kelas**:
   - Pada form Tambah/Edit Kelas (`class/create` & `class/[id]/edit`), dropdown Wali Kelas dilengkapi tombol **`[ + Tugaskan Role ]`** untuk memberikan role Guru Pembimbing / Wali Kelas kepada staf sekolah yang belum memilikinya.

---

### 6. Modul Template Penilaian Sidang Sekolah (`/dashboard/school-assessment-templates`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/assessment-templates` | `assessmentService.getSchoolTemplates` | Memuat daftar template rubrik sekolah |
| `POST` | `/v1/school/assessment-templates` | `assessmentService.createSchoolTemplate` | Membuat rubrik penilaian sidang baru |
| `GET` | `/v1/school/assessment-templates/{id}` | `assessmentService.getSchoolTemplateById` | Memuat rincian kriteria rubrik |
| `PUT` | `/v1/school/assessment-templates/{id}` | `assessmentService.updateSchoolTemplate` | Mengubah rubrik penilaian |
| `DELETE` | `/v1/school/assessment-templates/{id}` | `assessmentService.deleteSchoolTemplate` | Menghapus rubrik penilaian |

#### B. Alur Kerja & Validasi Total Bobot 100% (Step-by-Step Flow)
1. **Form Builder Rubrik (`/create` & `/[id]/edit`)**:
   - Pengguna mengisikan Judul Rubrik (contoh: "Rubrik Sidang Laporan PKL 2025").
   - Pengguna menambah baris kriteria penilaian secara dinamis (Nama Aspek, Deskripsi, Bobot %).
2. **Auto-Validation Rule**:
   - Indikator total bobot menghitung akumulasi secara real-time. Jika total bobot `!= 100%`, tombol Simpan memberikan notifikasi toast error dan menahan submit sampai akumulasi persis 100%.

---

### 7. Modul Template Penilaian Industri DUDI (`/dashboard/company/assessment-templates`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/assessment-templates` | `assessmentService.getCompanyTemplates` | Memuat daftar template evaluasi industri |
| `POST` | `/v1/company/assessment-templates` | `assessmentService.createCompanyTemplate` | Membuat template evaluasi industri baru |
| `GET` | `/v1/company/assessment-templates/{id}` | `assessmentService.getCompanyTemplateById` | Memuat rincian aspek evaluasi DUDI |
| `PUT` | `/v1/company/assessment-templates/{id}` | `assessmentService.updateCompanyTemplate` | Mengubah template evaluasi |
| `DELETE` | `/v1/company/assessment-templates/{id}` | `assessmentService.deleteCompanyTemplate` | Menghapus template evaluasi |

#### B. Alur Kerja (Step-by-Step Flow)
1. Form builder memasukkan nama posisi pekerjaan (contoh: "Software Engineer Trainee").
2. Menyusun aspek kinerja (Kedisiplinan, Technical Skill, Soft Skill, Teamwork) dengan total bobot persis 100%.

---

### 8. Modul Kuesioner Evaluasi Industri (`/dashboard/company/questionnaires`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/questionnaires` | `questionnaireService.getQuestionnaires` | Memuat daftar kuesioner industri |
| `POST` | `/v1/company/questionnaires` | `questionnaireService.createQuestionnaire` | Membuat kuesioner industri baru |
| `GET` | `/v1/company/questionnaires/{id}` | `questionnaireService.getQuestionnaireById` | Memuat detail kuesioner & pertanyaan |
| `PUT` | `/v1/company/questionnaires/{id}` | `questionnaireService.updateQuestionnaire` | Mengubah data kuesioner |
| `DELETE` | `/v1/company/questionnaires/{id}` | `questionnaireService.deleteQuestionnaire` | Menghapus kuesioner |

#### B. Alur Kerja Pertanyaan Dinamis (Step-by-Step Flow)
1. Pengguna menentukan Judul Kuesioner & Deskripsi.
2. Menambahkan daftar pertanyaan dinamis dengan 3 pilihan tipe:
   - **Rating Scale** (Skala angka 1 s/d 5).
   - **Multiple Choice** (Pilihan ganda dengan daftar opsi dinamis).
   - **Text / Essay** (Teks naskah jawaban terbuka).

---

### 9. Modul Feedback & Kuesioner Sekolah (`/dashboard/feedbacks`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/feedbacks` | `feedbackService.getFeedbacks` | Memuat daftar kuesioner feedback |
| `POST` | `/v1/school/feedbacks` | `feedbackService.createFeedback` | Membuat kuesioner feedback baru |
| `GET` | `/v1/school/feedbacks/{id}` | `feedbackService.getFeedbackById` | Memuat rincian & metrik jawaban feedback |
| `PUT` | `/v1/school/feedbacks/{id}` | `feedbackService.updateFeedback` | Mengubah kuesioner feedback |
| `DELETE` | `/v1/school/feedbacks/{id}` | `feedbackService.deleteFeedback` | Menghapus kuesioner feedback |

---

### 10. Modul Manajemen Perusahaan Mitra (`/dashboard/companies`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/companies` | `companyService.getCompanies` | Memuat daftar perusahaan mitra berpaginasi |
| `POST` | `/v1/school/companies` | `companyService.createSchoolCompany` | Membuat perusahaan mitra baru + opsi akun Admin |
| `GET` | `/v1/school/companies/{id}` | `companyService.getSchoolCompanyById` | Memuat detail identitas & cabang perusahaan |
| `PUT` | `/v1/school/companies/{id}` | `companyService.updateSchoolCompany` | Mengubah profil & kuota siswa perusahaan |
| `DELETE` | `/v1/school/companies/{id}` | `companyService.deleteSchoolCompany` | Menghapus data perusahaan mitra |

#### B. Alur Kerja & Fitur Utama (Step-by-Step Flow)
1. **Navigasi & Listing Perusahaan**:
   - Membuka `/dashboard/companies`. Menggunakan `usePagination()` dan `useDebounce()`.
2. **Fitur Tombol Pintas Operasional**:
   - Pada kolom *Kelola Operasional*, tersedia tombol navigasi instan: `Cabang`, `Staf`, `Shift`, `Jadwal`, dan `Alokasi` untuk mengelola entitas anak dari perusahaan terkait secara presisi.
3. **Modal Ubah Kuota Penerimaan Siswa**:
   - Pengguna mengklik tombol **`[ 🎓 X Siswa ✏️ ]`** pada kolom Kuota Siswa.
   - Modal ubah kuota terbuka. Pengguna memasukkan kuota baru dan mengklik **Simpan Kuota**. `updateSchoolCompany` dipanggil dan tabel ter-update seketika.

---

### 11. Modul Profil Perusahaan DUDI (`/dashboard/company/profile`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/profile` | `companyService.getSchoolCompanyById` | Memuat profil perusahaan user aktif |
| `PUT` | `/v1/company/profile` | `companyService.updateSchoolCompany` | Memperbarui identitas & kontak perusahaan |

#### B. Alur Kerja & Technical Highlights (Step-by-Step Flow)
1. **Resolusi Dynamic `companyId` Multitenant**:
   - Sistem membaca ID perusahaan secara aman dari `user.company_id` || `user.profile.company_id` || `user.company_supervisor.company_id`.
2. **Pembaruan Profil**:
   - Admin Perusahaan mengubah nama resmi, email kantor, URL website, atau kuota siswa.
   - Mengklik **Simpan Perubahan**. `updateSchoolCompany` dieksekusi dan notifikasi toast sukses dimunculkan.

---

### 12. Modul Cabang & Geofence Perusahaan (`/dashboard/company/branches`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/branches` | `companyService.getBranches` | Memuat daftar cabang perusahaan |
| `POST` | `/v1/company/branches` | `companyService.createBranch` | Membuat cabang baru & koordinat geofence |
| `GET` | `/v1/company/branches/{id}` | `companyService.getBranchById` | Memuat detail cabang & peta geofence |
| `PUT` | `/v1/company/branches/{id}` | `companyService.updateBranch` | Memperbarui alamat, latitude, longitude, & radius |
| `DELETE` | `/v1/company/branches/{id}` | `companyService.deleteBranch` | Menghapus cabang perusahaan |

#### B. Alur Kerja Geofence Precision (Step-by-Step Flow)
1. Pengguna membuka form `/dashboard/company/branches/create`.
2. Mengisikan Nama Cabang, Alamat Lengkap, Titik `Latitude`, `Longitude`, dan `Radius Absensi Geofence` (dalam meter).
3. Memilih Kebijakan Libur Cabang (`holiday_policy`).
4. Mengklik **Simpan Cabang**. Data tersimpan dan menjadi acuan validasi jarak GPS saat siswa absen.

---

### 13. Modul Shift Kerja Cabang Perusahaan (`/dashboard/company/shifts`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/work-schedules` | `companyService.getShifts` | Memuat daftar shift kerja cabang |
| `POST` | `/v1/company/work-schedules` | `companyService.createShift` | Membuat shift kerja baru |
| `GET` | `/v1/company/work-schedules/{id}` | `companyService.getShiftById` | Memuat rincian jam kerja shift |
| `PUT` | `/v1/company/work-schedules/{id}` | `companyService.updateShift` | Mengubah konfigurasi shift |
| `DELETE` | `/v1/company/work-schedules/{id}` | `companyService.deleteShift` | Menghapus data shift kerja |

---

### 14. Modul Staf Pembimbing Perusahaan (`/dashboard/company/staffs`)

#### A. Integrasi API Endpoints (Standard Pure REST 1-to-1)
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/supervisors` | `companyService.getStaffs` | Memuat daftar staf pembimbing perusahaan |
| `POST` | `/v1/company/supervisors` | `companyService.createSupervisor` | Menugaskan user sebagai staf pembimbing |
| `GET` | `/v1/company/supervisors/{id}` | `companyService.getStaffById` | Memuat rincian penugasan staf pembimbing |
| `PUT` | `/v1/company/supervisors/{id}` | `companyService.updateStaff` | Memperbarui jabatan & penugasan cabang |
| `DELETE` | `/v1/company/supervisors/{id}` | `companyService.deleteStaff` | Menghapus record staf pembimbing |

#### B. Alur Kerja Fitur Form 2-Opsi (Step-by-Step Flow)
1. **Navigasi ke Form Tambah (`/dashboard/company/staffs/create`)**:
   - Halaman menyediakan 2 Opsi Pembuatan melalui Tab Switcher:
2. **Opsi A: `✨ Buat Akun & Profil Baru (1-Klik)` (Default)**:
   - Pengguna mengisikan Nama Lengkap, Username, Email, Phone, Password (+ Tombol Password Acak), Jabatan, dan Checkbox Cabang Penugasan.
   - Mengklik **Simpan Data Staf**. Frontend memanggil `userService.createUser()` dengan `role_ids: [Pembimbing Perusahaan]`. Backend Laravel secara 1-klik membuatkan akun User + Profil Supervisor + Penugasan Cabang dalam 1 transaksi DB.
3. **Opsi B: `🔗 Pilih Akun User Yang Sudah Ada`**:
   - Dropdown menyajikan pilihan user yang ber-role `Pembimbing Perusahaan` tetapi belum memiliki profil supervisor.
   - Mengklik **Simpan Data Staf**. Diproses via `companyService.createSupervisor()`.

---

### 15. Modul Kalender & Libur Cabang / Jadwal Kerja (`/dashboard/company/schedules`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/schedule-overrides` | `companyService.getSchedules` | Memuat kalender & override jadwal |
| `POST` | `/v1/company/branch-overrides` | `companyService.createBranchOverride` | Menambah pengecualian libur cabang |
| `POST` | `/v1/company/student-overrides` | `companyService.createStudentOverride` | Menambah pengecualian jadwal per siswa |
| `DELETE` | `/v1/company/schedule-overrides/{id}` | `companyService.deleteScheduleOverride` | Menghapus pengecualian jadwal |

---

### 16. Modul Plotting Alokasi Siswa PKL (`/dashboard/company/allocations`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/allocations` | `placementService.getAllocations` | Memuat daftar alokasi siswa magang |
| `POST` | `/v1/company/allocations` | `placementService.createAllocation` | Memetakan siswa ke cabang & pembimbing |
| `PUT` | `/v1/company/allocations/{id}` | `placementService.updateAllocation` | Mengubah penugasan alokasi siswa |
| `DELETE` | `/v1/company/allocations/{id}` | `placementService.deleteAllocation` | Menghapus data alokasi siswa |

---

## 6. Panduan Verifikasi & Quality Assurance (QA)

Sebelum melakukan deployment atau integrasi lanjutan, pengembang wajib memastikan pengujian berikut lulus 100%:

1. **TypeScript Static Check**:
   ```bash
   npx tsc --noEmit
   ```
   *Ekspektasi: 0 Errors.*

2. **Next.js Production Build**:
   ```bash
   npm run build
   ```
   *Ekspektasi: 58/58 Rute terkompilasi bersih.*
