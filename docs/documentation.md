# Dokumentasi Teknis Portal Web Internity (Frontend Next.js 16)

Dokumen ini mendefinisikan panduan arsitektur komprehensif, standar gaya pengkodean, sistem keamanan RBAC 3-Lapis (`hasRole`, `hasPermission`, `hasRoleType`), arsitektur komponen UI modular, spesifikasi teknis API rinci (HTTP Method, Endpoint Path, Handler Service, Parameter Query/Params, Request Body Payload, Validasi, serta Hak Akses Permission), **ALUR KERJA & SUB-KOMPONEN MODULAR**, serta **PANDUAN PENGEMBANG, STATE MANAGEMENT & PENANGANAN ERROR** untuk **36 modul utama** yang **100% Selesai & Terverifikasi (Done & Clear)** pada aplikasi web **Internity - Jurnal PKL**.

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
│   │   │   │   ├── questionnaires/ # Kuesioner Evaluasi Industri (/dashboard/company/questionnaires)
│   │   │   │   ├── assessments/   # Penilaian Siswa PKL oleh Perusahaan (/dashboard/company/assessments)
│   │   │   │   ├── certificates/  # Sertifikat Kelulusan Siswa Perusahaan (/dashboard/company/certificates)
│   │   │   │   ├── validate-attendance/ # Validasi Presensi & Lembur Perusahaan (/dashboard/company/validate-attendance)
│   │   │   │   ├── validate-journal/    # Validasi Jurnal PKL Perusahaan (/dashboard/company/validate-journal)
│   │   │   │   └── validate-weekly/     # Persetujuan Laporan Mingguan Perusahaan (/dashboard/company/validate-weekly)
│   │   │   ├── school-assessment-templates/ # Rubrik Ujian/Sidang Sekolah (/dashboard/school-assessment-templates)
│   │   │   ├── school-certificates/ # Validasi & Penerbitan Sertifikat Sekolah (/dashboard/school-certificates)
│   │   │   ├── feedbacks/         # Kuesioner Feedback & Survei Kepuasan (/dashboard/feedbacks)
│   │   │   ├── placements/        # Penempatan & Plotting Siswa Magang PKL (/dashboard/placements)
│   │   │   ├── students/          # Manajemen Siswa PKL & Impor Massal (/dashboard/students)
│   │   │   ├── guardians/         # Data Wali Murid & Orang Tua (/dashboard/guardians)
│   │   │   ├── categories/        # Master Kategori Sektor & Pemetaan (/dashboard/categories)
│   │   │   ├── follow-ups/        # Catatan Pembinaan & Tindak Lanjut (/dashboard/follow-ups)
│   │   │   ├── announcements/     # Pengumuman & Informasi Lowongan PKL (/dashboard/announcements)
│   │   │   ├── reports/
│   │   │   │   ├── attendance/    # Rekapitulasi Kehadiran Siswa PKL Terpadu (/dashboard/reports/attendance)
│   │   │   │   └── journal/       # Rekapitulasi Jurnal Harian Siswa PKL Terpadu (/dashboard/reports/journal)
│   │   │   ├── assessments/
│   │   │   │   └── defense/       # Penilaian Sidang & Ujian Laporan PKL (/dashboard/assessments/defense)
│   │   │   ├── grade-summary/     # Rekapitulasi Nilai Akhir PKL (/dashboard/grade-summary)
│   │   │   ├── graduation/        # Kelulusan & Pengarsipan Alumni (/dashboard/graduation)
│   │   │   └── audit-logs/        # Pemantauan Jejak & Log Aktivitas Sistem (/dashboard/audit-logs)
│   ├── schemas/                   # Zod Validation Schemas Terpusat & Barrel Export (index.ts)
│   ├── stores/                    # Zustand State Management & In-Memory Auth Store (useAuthStore.ts)
```,StartLine:60,TargetContent:
```

---

## 2. Aturan Wajib Arsitektur Kode & Penggunaan Infrastruktur Bersama (100% Strict Rules)

Seluruh pengembang dan AI Coding Assistant **WAJIB 100% Menggunakan Infrastruktur Bersama** yang telah disiapkan di bawah ini pada setiap halaman modul dashboard tanpa ada pengecualian:

### A. Wajib Menggunakan Custom Hooks (`src/hooks/`)
Setiap halaman dashboard **DILARANG KERAS** membuat state paginasi, pencarian debounce, atau modal secara manual dari nol. Wajib menggunakan:
1. **`usePagination()`**: Mengelola state `currentPage`, `perPage`, `setPaginationMeta`, `goToPage`, dan sinkronisasi paginasi tabel.
2. **`useDebounce(value, delay)`**: Menunda eksekusi pencarian teks (*real-time search input*) agar tidak membebani server (default 300–400ms).
3. **`useModalState<T>()`**: Mengelola status pembukaan, penutupan, dan data objek yang dipilih pada Modal Dialog.
4. **`useAlertModal()`**: Mengelola konfirmasi tindakan destruktif (seperti konfirmasi Hapus Data).
5. **`useAsyncFetch()`**: Enkapsulasi *loading state*, *error state*, dan pemanggilan data asinkron.

### B. Wajib Menggunakan Centralized Constants (`src/constants/`)
- **Dilarang Angka Gaib (*No Magic Numbers*)**: Ukuran item per halaman **WAJIB 100% menggunakan `DEFAULT_PAGE_SIZE`** dari `@/constants`.
- **Dilarang Duplicate Paginasi**: Seluruh dropdown select `per_page` di atas filter header **WAJIB DIHAPUS** karena paginasi terpusat dan ukuran item per halaman diatur penuh pada komponen `<TablePagination>` di bawah tabel melalui event `onPerPageChange`.

### C. Wajib Menggunakan Centralized UI Component System (`src/components/ui/`)
Seluruh antarmuka **DILARANG KERAS menggunakan elemen HTML bawaan polos** (seperti `<button>`, `<input>`, `<select>`, atau `<table>` tanpa wrapper) untuk menjaga estetika visual premium. Wajib menggunakan:
- **Button**: `<Button variant="solid" | "outline" | "danger" | "ghost" size="sm" | "md">`
- **Form Controls**: `<Input>`, `<Select>`, `<SearchInput>`, `<AsyncSelect>`
- **Layout Headers & Cards**: `<PageHeader>`, `<SubpageHeader>`, `<StatCard>`, `<Badge>`
- **Tables & Pagination**: `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>`, dan `<TablePagination>`
- **Modals**: `<Modal>` dan `<AlertModal>`
- **Form Container Width**: Seluruh form input (`create` & `edit`) menggunakan kontainer ber-lebar **100% (`w-full`)**.

### D. Wajib Menggunakan Sub-Komponen Tabel Modular (`_components/XxxTableComponent.tsx`)
Setiap modul yang memiliki sub-komponen tabel di folder `_components/` **WAJIB 100% Menggunakan Sub-Komponen Tersebut**, dipadukan dengan komponen `<TablePagination>` di bagian bawah.

### E. Wajib Menggunakan PermissionGate untuk Akses Halaman, Tombol Aksi, & Form (`src/components/auth/PermissionGate.tsx`)
Setiap halaman modul (`page.tsx`), sub-halaman (`create/page.tsx`, `edit/page.tsx`, `view/page.tsx`), serta **seluruh tombol aksi** (seperti tombol *Buat Baru*, tombol *Edit*, tombol *Hapus*, tombol *Validasi*, dan tombol *Submit/Simpan*) **WAJIB 100% dibungkus menggunakan `<PermissionGate>`** atau diperiksa wewenangnya dengan `hasPermission()` / `hasRole()`:
- **Proteksi Halaman**: Bungkus seluruh kontainer root halaman dengan `<PermissionGate canAccess={canRead}>` atau permission terkait.
- **Proteksi Tombol Aksi Header**: Tombol *Buat Baru* wajib dibungkus `<PermissionGate canAccess={canCreate}>`.
- **Proteksi Tombol Aksi Tabel/Card**: Tombol *Edit* dibungkus `<PermissionGate canAccess={canUpdate}>` dan tombol *Hapus* dibungkus `<PermissionGate canAccess={canDelete}>`.
- **Proteksi Tombol Form Submit**: Tombol *Simpan / Submit* pada halaman `create` dan `edit` wajib dibungkus `<PermissionGate canAccess={canCreate}>` / `<PermissionGate canAccess={canUpdate}>`.

### F. Wajib Menggunakan Toast Notification System (`src/lib/toast.ts`)
- **Dilarang `alert()` Native**: Dilarang keras menggunakan `window.alert()` atau `console.log()` untuk umpan balik pengguna.
- **Wajib Toast**: Seluruh notifikasi lokal UI (Sukses, Gagal, Peringatan) menggunakan `toast`. Namun, untuk **Respons API via useMutation**, *hardcoded strings* (`toast.success` atau `toast.error`) dilarang di dalam file `useMutation`. Pesan sukses/error dari backend API akan ditangani otomatis secara global oleh Query Client (kecuali jika ada error spesifik UI lokal).

### G. Wajib Menggunakan React Hook Form + Zod Schema Validation (`src/schemas/`)
- **Dilarang Form Polos Tanpa Validasi & Dilarang Native `required`**: Seluruh form input dan modal di aplikasi (`(auth)` dan seluruh modul `dashboard`) **WAJIB 100% menggunakan React Hook Form (`useForm`)** dan **Zod Resolver (`zodResolver`)**. Dilarang keras menambahkan atribut native HTML `required` pada komponen `<Input>`, `<Select>`, `<AsyncSelect>`, atau `<Textarea>` karena validasi dikendalikan penuh oleh skema Zod. Termasuk penggabungan grid sejajar untuk kolom sandi dan konfirmasi sandi.
- **Terpusat di Barrel Export**: Seluruh skema Zod terdefinisi secara modular di `src/schemas/` dan diekspor terpusat via `src/schemas/index.ts`:
  - `authSchema.ts`: `loginSchema`, `forgotPasswordSchema`, `resetPasswordSchema`
  - `userSchema.ts`: `userFormSchema`, `changePasswordSchema`, `profileFormSchema`
  - `academicSchema.ts`: `academicYearSchema`, `periodFormSchema`
  - `majorClassSchema.ts`: `majorFormSchema`, `classFormSchema`
  - `companySchema.ts`: `companyFormSchema`, `branchFormSchema`, `shiftFormSchema`, `staffFormSchema`
  - `categorySchema.ts`: `categoryFormSchema`, `mapCompanyCategorySchema`, `mapMajorCategorySchema`
  - `templateSchema.ts`: `schoolAssessmentTemplateSchema`, `companyAssessmentTemplateSchema`
  - `questionnaireSchema.ts`: `questionnaireFormSchema`
  - `feedbackSchema.ts`: `feedbackFormSchema`, `fillFeedbackFormSchema`
  - `placementSchema.ts`: `placementFormSchema`
  - `announcementSchema.ts`: `announcementFormSchema`
  - `followUpSchema.ts`: `followUpFormSchema`
  - `assessmentValidationSchema.ts`: `defenseAssessmentSchema`, `companyAssessmentSchema`, `attendanceValidationSchema`, `forceCheckoutSchema`, `manualAttendanceSchema`, `journalValidationSchema`, `weeklyValidationSchema`
  - `certificateSchema.ts`: `companyCertificateSchema`, `generateCertificateSchema`
- **Umpan Balik Error Instant**: Pesan error validasi dari Zod dikirimkan langsung ke prop `error={errors.field?.message}` pada komponen UI (`Input`, `Select`, `Textarea`, `AsyncSelect`) tanpa perlu re-render berat.

### H. Bebas Type Any, Unused Imports, & Kode Terbengkalai
- **Strict Type-Safety**: Dilarang keras menggunakan tipe `any`, `typeof any`, atau `as any`. Seluruh interface/tipe data wajib diimpor dari `@/types`.
- **Clean Code Standard**: Setiap file wajib dibersihkan dari import yang tidak dipakai (`unused imports`), variabel tidak terpakai, dan sisa kode terbengkalai.

### I. Integrasi Paginasi Tabel Terpusat (`TablePagination`)
- Seluruh halaman dan modal yang memiliki tabel daftar data wajib menggunakan komponen `<TablePagination>` yang dipadukan dengan hook `usePagination()`, `DEFAULT_PAGE_SIZE`, `setPaginationMeta`, dan event `onPerPageChange={setPerPage}`.

### H. Wajib Menggunakan Zustand Store & In-Memory Auth Security (`src/stores/useAuthStore.ts`)
- **In-Memory Token Storage**: Access Token JWT disimpan murni di memori melalui Zustand Store (`useAuthStore.ts`) untuk mematuhi Standar Keamanan Global 2026 (OWASP API Security & OAuth 2.0 BCP), meminimalkan risiko pencurian token via XSS.
- **Multi-Tab Real-Time Sync**: Sinkronisasi status autentikasi antar-tab browser menggunakan `BroadcastChannel("internity_auth_channel")` dan `visibilitychange` listener. Logout di Tab A otomatis mereset Zustand store di Tab B dan melakukan auto-redirect ke `/login`.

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
1. **`page.tsx`**: Mengelola state pencarian (`searchTerm`), paginasi (`currentPage`, `perPage`), modal dialog, pemanggilan service API, dan merender `<TablePagination>`.
2. **`_components/XxxTableComponent.tsx`**: Merender markup `<Table>`, `<TableHeader>`, `<TableBody>`, ikon kustom, badge status, dan mengeksekusi callback handler (`onEdit`, `onDelete`, `onDetail`, `onValidate`).

### C. Spesifikasi Pemetaan Endpoint Lookup & Options Dropdown Seluruh Sistem

Berikut adalah daftar lengkap seluruh API Endpoint yang digunakan khusus untuk mengisi komponen `<Select>`, `<AsyncSelect>`, pilihan filter, dan opsi form modal pada seluruh 31 modul:

| No | Nama Opsi Dropdown / Lookup | API Endpoint Path | Service Handler | Digunakan Pada Modul & Komponen Input |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Roles yang Dapat Ditugaskan** | `GET /v1/system/assignable-roles` | `userService.getAssignableRoles` | Modul 04 (`/dashboard/users`) - Dropdown Role Akun User |
| 2 | **Daftar Checkbox Permission** | `GET /v1/system/permissions` | `userService.getPermissions` | Modul 05 (`/dashboard/rbac`) - Matriks Permission Form Role |
| 3 | **Tahun Ajaran Master** | `GET /v1/school/academic-years?per_page=50` | `academicService.getAcademicYears` | Modul 06 (`academic-years`), Modul 25 (`placements`), Filter Laporan |
| 4 | **Gelombang Periode PKL** | `GET /v1/school/internship-periods?per_page=50` | `academicService.getInternshipPeriods` | Modul 06 (`academic-years`), Modul 25 (`placements`), Filter Laporan |
| 5 | **Master Jurusan Sekolah** | `GET /v1/school/majors?per_page=50` | `academicService.getMajors` | Modul 07 (`majors-classes`), Modul 29, 30, 31 (Filter Jurusan) |
| 6 | **Master Kelas Sekolah** | `GET /v1/school/classes?per_page=50` | `academicService.getClasses` | Modul 07 (`majors-classes`), Modul 29, 30, 31 (Filter Kelas) |
| 7 | **Guru Pembimbing & Wali Kelas** | `GET /v1/school/supervisors` | `academicService.getSupervisors` | Modul 07 (`classes`), Modul 25 (`placements`), Filter Pembimbing |
| 8 | **Siswa Magang Sekolah** | `GET /v1/school/students?per_page=50` | `academicService.getStudents` | Modul 25 (`placements`) - Dropdown Siswa PKL |
| 9 | **Perusahaan Mitra DUDI** | `GET /v1/school/companies?per_page=50` | `companyService.getCompanies` | Modul 08, 14, 25, 29, 30, 31 - Dropdown & Filter DUDI |
| 10 | **Cabang Perusahaan DUDI** | `GET /v1/company/branches` | `companyService.getBranches` | Modul 11 (`shifts`), Modul 12 (`staffs`), Modul 14 (`allocations`) |
| 11 | **Shift / Jadwal Kerja Cabang** | `GET /v1/company/work-schedules` | `companyService.getShifts` | Modul 14 (`allocations`) - Dropdown Shift Kerja Siswa |
| 12 | **Pembimbing Lapangan DUDI** | `GET /v1/company/supervisors` | `companyService.getStaffs` | Modul 14 (`allocations`), Modul 17 (`company-assessments`) |
| 13 | **Template Evaluasi Industri** | `GET /v1/company/assessment-templates?per_page=50` | `assessmentService.getCompanyTemplates` | Modul 17 (`company-assessments`) - Dropdown Rubrik Penilaian DUDI |
| 14 | **Template Rubrik Sidang Sekolah** | `GET /v1/school/assessment-templates?per_page=50` | `assessmentService.getSchoolTemplates` | Modul 21 & 22 (`defense`), Modul 25 (`placements`) - Rubrik Sidang |
| 15 | **Siswa Magang Aktif DUDI** | `GET /v1/school/internship-placements?status=Active` | `placementService.getPlacements` | Modul 14, 17, 19, 20, 23, 31 - Dropdown Penempatan Siswa |
| 16 | **Status & Kategori Pilihan** | Static Constants (`src/constants/`) | `statusLabels`, `categoryLabels` | Dropdown Filter Status & Kategori Presensi/Jurnal/Pembinaan |

---

## 5. Spesifikasi Teknis, Alur Kerja, & Panduan Pengembang 31 Modul Terverifikasi

---

### 1. Modul Pengaturan Akun & Tanda Tangan (`/dashboard/settings`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PUT` | `/v1/auth/profile` | `userService.updateProfile` | `{ full_name, email, phone_number }` | Email valid & unik, No HP numerik | Memperbarui Nama Lengkap, Email, dan No HP user aktif |
| `POST` | `/v1/auth/change-password` | `userService.changePassword` | `{ current_password, new_password, new_password_confirmation }` | Min 8 karakter, konfirmasi cocok | Memperbarui kata sandi pengguna saat ini |
| `GET` | `/v1/auth/signature` | `userService.getSignature` | None | Auth Sanctum | Mengambil data & URL berkas tanda tangan master |
| `POST` | `/v1/auth/signature` | `userService.uploadSignature` | `FormData({ signature_file: File })` | Mimes: png, jpg, jpeg. Max: 2MB | Mengunggah gambar tanda tangan master |
| `DELETE` | `/v1/auth/signature` | `userService.deleteSignature` | None | Auth Sanctum | Menghapus berkas tanda tangan master |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Pemuatan Data Profil & Tanda Tangan Master**:
   - `AuthContext` menyediakan objek `user` aktif. `useEffect` memanggil `userService.getSignature()` untuk memuat gambar tanda tangan jika pernah diunggah.
2. **Perubahan Profil & Password**:
   - Pengguna mengisi form profil atau form ubah kata sandi. Submit form memicu `updateProfile` / `changePassword`.
3. **Manajemen Tanda Tangan Master**:
   - Pengguna mengunggah gambar Tanda Tangan Digital via Input File / Canvas drag-and-drop. Sistem mengonversi file ke `FormData` dan mengirimkannya via `uploadSignature`.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Hooks & State**: `useState` untuk tab aktif (Profile / Security / Signature), `isSubmitPendingRef` untuk mencegah submit ganda.
- **Validasi Frontend**: Memeriksa `new_password === new_password_confirmation` sebelum API dipanggil.
- **Handling Error**: Menangkap error 422 Laravel via `toast.error(getErrorMessage(err))`.

---

### 2. Modul Manajemen Pengguna (`/dashboard/users`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/users` | `userService.getUsers` | `?page={N}&per_page={N}&search={S}&role={R}` | `school-users:read` \| `users:read` | Memuat daftar pengguna berpaginasi & terfilter |
| `POST` | `/v1/system/users` | `userService.createUser` | `{ username, email, full_name, role, password, ... }` | Username & email unik, role valid | Membuat akun pengguna baru beserta profilnya |
| `GET` | `/v1/system/users/{id}` | `userService.getUserById` | `id: number` | `users:read` | Memuat rincian akun & profil relasi |
| `PUT` | `/v1/system/users/{id}` | `userService.updateUser` | `{ full_name, email, phone_number, is_active, role }` | Role valid | Memperbarui data pengguna & profil |
| `DELETE` | `/v1/system/users/{id}` | `userService.deleteUser` | `id: number` | `users:delete` | Menghapus akun pengguna (Soft Delete) |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Pemuatan Daftar User**:
   - `page.tsx` memanggil `userService.getUsers(params)` dengan parameter `page`, `per_page`, `search`, dan `role`.
2. **Sub-Komponen Tabel Modular**:
   - Memakai `<UsersTableComponent>` untuk merender baris pengguna, status akun, badge role, dan tombol aksi.
3. **Standar Input UI & Grid (Create & Edit)**:
   - Form registrasi dan pembaruan sandi diintegrasikan dalam *grid 2-kolom sejajar* secara presisi untuk mengelompokkan input *Kata Sandi* dan *Konfirmasi Kata Sandi* agar saling berdampingan.
   - Paginasi dikendalikan oleh `<TablePagination>` di bawah tabel.
3. **Modal Dialog Tambah & Edit User**:
   - `useModalState` mengontrol pembukaan modal `UserFormModal.tsx`.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Hooks Utama**: `usePagination()`, `useDebounce(search, 300)`, `useModalState<User>()`, `useAlertModal()`.
- **RBAC Check**: `canRead`, `canCreate`, `canUpdate`, `canDelete` dikonfirmasi dengan `hasPermission("users:xxx")`.
- **Error Handling**: Respon 422 Unprocessable Entity di-breakdown per field input form.

---

### 3. Modul Role & Permission Management (`/dashboard/rbac`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/roles` | `systemService.getRoles` | None | `rbac:read` | Memuat daftar seluruh peran & ID permission |
| `POST` | `/v1/system/roles` | `systemService.createRole` | `{ name, role_type, description, permissions: [] }` | Name unik, role_type valid | Membuat peran kustom baru |
| `GET` | `/v1/system/roles/{id}` | `systemService.getRoleById` | `id: number` | `rbac:read` | Memuat rincian peran & daftar izin aktif |
| `PUT` | `/v1/system/roles/{id}` | `systemService.updateRole` | `{ name, description, permissions: [] }` | Name unik | Memperbarui peran & sync permission |
| `DELETE` | `/v1/system/roles/{id}` | `systemService.deleteRole` | `id: number` | `rbac:delete` | Menghapus peran kustom |
| `GET` | `/v1/system/permissions` | `systemService.getPermissions` | None | `rbac:read` | Memuat daftar seluruh permission sistem |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Matrix Pemetaan Permission**:
   - `page.tsx` memuat daftar Peran dan Permission secara paralel via `Promise.all([getRoles(), getPermissions()])`.
   - Menampilkan Grid Matrix yang memetakan Permission dari backend (`read`, `create`, `update`, `delete`, `export`, `manage-all`).
   - Fitur Bypass Scoping dengan permission `manage-all` (seperti `users:manage-all`) diimplementasikan secara eksplisit dalam kolom matrix untuk memberikan akses data global tanpa batasan scope.
2. **Sub-Komponen Modular Card/Table Role**:
   - Menampilkan card daftar role beserta badge `role_type` (school, company, student).
3. **Modal Form Matrix Checkbox Permission**:
   - Dalam `RoleFormModal.tsx` dan halaman edit, daftar permission dikelompokkan berdasarkan grup modul dengan checkbox *Select All Per Group*.
   - **Tampilan Interaktif**: Box checkbox kosong digunakan untuk state *unchecked* (`<div className="w-3.5 h-3.5 border-2 ... />`) alih-alih `—`, memastikan indikator interaktivitas yang jelas bagi pengguna.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **State Management**: `selectedPermissions` disimpan sebagai `Set<number>` untuk akselerasi O(1) toggle.
- **Proteksi Role Spesial**: Role `Super Admin` dilindungi dari pengubahan atau penghapusan di tingkat UI dan backend.

---

### 4. Modul Tahun Ajaran & Periode PKL (`/dashboard/academic-years`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/academic-years` | `academicService.getAcademicYears` | `?page={N}&per_page={N}&search={S}` | `academic-years:read` | Memuat daftar tahun ajaran |
| `POST` | `/v1/school/academic-years` | `academicService.createAcademicYear` | `{ name, start_date, end_date, is_active }` | Format tanggal YYYY-MM-DD | Membuat tahun ajaran baru |
| `PUT` | `/v1/school/academic-years/{id}` | `academicService.updateAcademicYear` | `{ name, start_date, end_date, is_active }` | Format tanggal YYYY-MM-DD | Mengubah data & status aktif tahun ajaran |
| `DELETE` | `/v1/school/academic-years/{id}` | `academicService.deleteAcademicYear` | `id: number` | `academic-years:delete` | Menghapus data tahun ajaran |
| `GET` | `/v1/school/internship-periods` | `academicService.getInternshipPeriods` | `?page={N}&per_page={N}&search={S}` | `academic-years:read` | Memuat daftar periode PKL |
| `POST` | `/v1/school/internship-periods` | `academicService.createInternshipPeriod` | `{ academic_year_id, name, start_date, end_date }` | academic_year_id valid | Membuat gelombang periode PKL baru |
| `PUT` | `/v1/school/internship-periods/{id}` | `academicService.updateInternshipPeriod` | `{ academic_year_id, name, start_date, end_date }` | academic_year_id valid | Mengubah data periode PKL |
| `DELETE` | `/v1/school/internship-periods/{id}` | `academicService.deleteInternshipPeriod` | `id: number` | `academic-years:delete` | Menghapus data periode PKL |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Pengelolaan Dual Tab**:
   - `page.tsx` menyediakan dua tab utama: *Tahun Ajaran* dan *Gelombang Periode PKL*.
2. **Sub-Komponen Sub-Tabel**:
   - Memakai `<AcademicYearsTableComponent>` dan `<InternshipPeriodsTableComponent>` untuk kejelasan UI.
3. **Pembatasan Inline PermissionGate**:
   - Tombol *Buat Baru* pada tiap section dibungkus `<PermissionGate canAccess={canCreate}>` tanpa `redirectTo` agar tidak memicu redirect 404 pada tombol inline.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Validasi Rentang Tanggal**: `start_date` harus lebih awal daripada `end_date`.
- **Reflective State Reload**: Memanggil `fetchAcademicYears()` dan `fetchPeriods()` setelah transaksi sukses.

---

### 5. Modul Jurusan & Kelas (`/dashboard/majors-classes`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/majors` | `academicService.getMajors` | `?page={N}&per_page={N}&search={S}` | `classes:read` | Memuat daftar jurusan sekolah |
| `POST` | `/v1/school/majors` | `academicService.createMajor` | `{ code, name, head_of_department_id }` | Code & Name unik | Membuat data jurusan baru |
| `PUT` | `/v1/school/majors/{id}` | `academicService.updateMajor` | `{ code, name, head_of_department_id }` | Code & Name unik | Mengubah jurusan & Kaprog |
| `DELETE` | `/v1/school/majors/{id}` | `academicService.deleteMajor` | `id: number` | `classes:delete` | Menghapus data jurusan |
| `GET` | `/v1/school/classes` | `academicService.getClasses` | `?page={N}&per_page={N}&search={S}&major_id={M}` | `classes:read` | Memuat daftar kelas sekolah |
| `POST` | `/v1/school/classes` | `academicService.createClass` | `{ major_id, name, homeroom_teacher_id }` | major_id valid | Membuat kelas baru |
| `PUT` | `/v1/school/classes/{id}` | `academicService.updateClass` | `{ major_id, name, homeroom_teacher_id }` | major_id valid | Mengubah kelas & Assign Pembimbing/Wali |
| `DELETE` | `/v1/school/classes/{id}` | `academicService.deleteClass` | `id: number` | `classes:delete` | Menghapus data kelas |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Pengaturan Jurusan & Penunjukan Kaprog/Kaprodi**:
   - `page.tsx` memuat daftar Jurusan dan Kelas. Form Jurusan memiliki dropdown `head_of_department_id` untuk menunjuk Kepala Program Keahlian.
2. **Sub-Komponen Modular Tabel**:
   - Memakai `<MajorsTableComponent>` dan `<ClassesTableComponent>`.
3. **Penunjukan Wali Kelas & Pembimbing Sekolah**:
   - Dropdown `homeroom_teacher_id` pada form Kelas menyajikan daftar guru ber-role Pembimbing/Wali Kelas.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Hooks & Filter**: Filter `selectedMajorId` memperbarui daftar kelas secara otomatis via `fetchClasses()`.
- **Integrasi Relasi**: Respon API mengembalikan relasi `headOfDepartment` dan `homeroomTeacher`.

---

### 6. Modul Template Penilaian Sidang Sekolah (`/dashboard/school-assessment-templates`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/assessment-templates` | `assessmentService.getSchoolTemplates` | `?page={N}&per_page={N}&search={S}` | `school-assessment-templates:read` | Memuat daftar template rubrik sekolah |
| `POST` | `/v1/school/assessment-templates` | `assessmentService.createSchoolTemplate` | `{ title, description, items: [{ component_name, weight, max_score }] }` | Total bobot = 100% | Membuat rubrik penilaian sidang baru |
| `GET` | `/v1/school/assessment-templates/{id}` | `assessmentService.getSchoolTemplateById` | `id: number` | `school-assessment-templates:read` | Memuat rincian kriteria rubrik |
| `PUT` | `/v1/school/assessment-templates/{id}` | `assessmentService.updateSchoolTemplate` | `{ title, description, items: [...] }` | Total bobot = 100% | Mengubah rubrik penilaian |
| `DELETE` | `/v1/school/assessment-templates/{id}` | `assessmentService.deleteSchoolTemplate` | `id: number` | `school-assessment-templates:delete` | Menghapus rubrik penilaian |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Dynamic Item Builder**:
   - Form mengizinkan pengguna menambah/menghapus kriteria aspek penilaian sidang secara dinamis.
2. **Perhitungan Otomatis Bobot (Weight Sum)**:
   - Sistem menghitung akumulasi bobot (`sum(item.weight)`). Jika `sum !== 100`, indikator peringatan muncul dan submit ditahan.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Validasi Total Bobot**: `if (totalWeight !== 100) { toast.info("Total bobot kriteria wajib 100%"); return; }`.

---

### 7. Modul Template Penilaian Industri DUDI (`/dashboard/company/assessment-templates`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/assessment-templates` | `assessmentService.getCompanyTemplates` | `?page={N}&per_page={N}&search={S}` | `company-assessment-templates:read` | Memuat daftar template evaluasi industri |
| `POST` | `/v1/company/assessment-templates` | `assessmentService.createCompanyTemplate` | `{ title, description, items: [{ aspect, weight }] }` | Total bobot = 100% | Membuat template evaluasi industri baru |
| `GET` | `/v1/company/assessment-templates/{id}` | `assessmentService.getCompanyTemplateById` | `id: number` | `company-assessment-templates:read` | Memuat rincian aspek evaluasi DUDI |
| `PUT` | `/v1/company/assessment-templates/{id}` | `assessmentService.updateCompanyTemplate` | `{ title, description, items: [...] }` | Total bobot = 100% | Mengubah template evaluasi |
| `DELETE` | `/v1/company/assessment-templates/{id}` | `assessmentService.deleteCompanyTemplate` | `id: number` | `company-assessment-templates:delete` | Menghapus template evaluasi |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Konfigurasi Rubrik Perusahaan**:
   - Pihak DUDI menyusun indikator kinerja teknis, soft skills, dan kedisiplinan.
2. **Sub-Komponen Dynamic Row Input**:
   - Baris kriteria dapat ditambah dinamis dengan kolom `aspect` dan `weight`.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Role Type Guard**: Memastikan pengguna memiliki `role_type: 'company'` atau `Super Admin`.

---

### 8. Modul Kuesioner Evaluasi Industri (`/dashboard/company/questionnaires`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/questionnaires` | `questionnaireService.getQuestionnaires` | `?page={N}&per_page={N}&search={S}` | `company-questionnaires:read` | Memuat daftar kuesioner industri |
| `POST` | `/v1/company/questionnaires` | `questionnaireService.createQuestionnaire` | `{ company_id, title, is_active, questions: [{ question_text, type, options, is_required }] }` | Minim 1 pertanyaan | Membuat kuesioner industri baru |
| `GET` | `/v1/company/questionnaires/{id}` | `questionnaireService.getQuestionnaireById` | `id: number` | `company-questionnaires:read` | Memuat detail master kuesioner & daftar pertanyaan |
| `PUT` | `/v1/company/questionnaires/{id}` | `questionnaireService.updateQuestionnaire` | `{ company_id, title, is_active, questions: [...] }` | Minim 1 pertanyaan | Mengubah data kuesioner & pertanyaan |
| `DELETE` | `/v1/company/questionnaires/{id}` | `questionnaireService.deleteQuestionnaire` | `id: number` | `company-questionnaires:delete` | Menghapus kuesioner |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Penyusunan Pertanyaan Evaluasi**:
   - Menyediakan tipe pertanyaan: Skala Likert (1-5), Pilihan Ganda, dan Essay/Isian Bebas.
2. **Master CRUD Pure Management**:
   - Pengelolaan master kuesioner DUDI (Judul, Perusahaan Target, Status Aktif, dan Butir Soal Evaluasi) yang disajikan dalam tampilan bersih 100% murni CRUD tanpa menyisakan dependensi endpoint respon eksternal.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Pure CRUD Compliance**: Murni berfokus pada manajemen master data kuesioner dan daftar butir soal sesuai skema backend Laravel.
- **Validation Check**: Minimal 1 teks pertanyaan terisi non-kosong, pilihan ganda minimal memiliki 2 opsi.

---

### 9. Modul Feedback & Kuesioner Sekolah (`/dashboard/feedbacks`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/feedbacks` | `feedbackService.getFeedbacks` | `?page={N}&per_page={N}&search={S}` | `feedbacks:read` \| `school-feedbacks:read` | Memuat daftar kuesioner feedback |
| `POST` | `/v1/school/feedbacks` | `feedbackService.createFeedback` | `{ title, target_role, questions: [...] }` | Target role valid | Membuat kuesioner feedback baru |
| `GET` | `/v1/school/feedbacks/{id}` | `feedbackService.getFeedbackById` | `id: number` | `feedbacks:read` | Memuat rincian & metrik jawaban feedback |
| `PUT` | `/v1/school/feedbacks/{id}` | `feedbackService.updateFeedback` | `{ title, target_role, questions: [...] }` | Target role valid | Mengubah kuesioner feedback |
| `DELETE` | `/v1/school/feedbacks/{id}` | `feedbackService.deleteFeedback` | `id: number` | `feedbacks:delete` | Menghapus kuesioner feedback |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Targeting Role Survei**:
   - Pilihan `target_role`: Siswa PKL, Pembimbing Industri, Orang Tua Siswa.
2. **Visualisasi Metrik Jawaban**:
   - Halaman detail merender statistik persentase kepuasan dan ringkasan jawaban.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Handling Empty States**: Mengantisipasi kuesioner yang belum memiliki rekap jawaban pengguna.

---

### 10. Modul Manajemen Perusahaan Mitra (`/dashboard/companies`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/companies` | `companyService.getCompanies` | `?page={N}&per_page={N}&search={S}` | `companies:read` | Memuat daftar perusahaan mitra berpaginasi |
| `POST` | `/v1/school/companies` | `companyService.createSchoolCompany` | `{ name, email, phone, address, student_quota, admin_user }` | Name & Email unik | Membuat perusahaan mitra baru + opsi akun Admin |
| `GET` | `/v1/school/companies/{id}` | `companyService.getSchoolCompanyById` | `id: number` | `companies:read` | Memuat detail identitas & cabang perusahaan |
| `PUT` | `/v1/school/companies/{id}` | `companyService.updateSchoolCompany` | `{ name, email, phone, address, student_quota }` | student_quota >= 0 | Mengubah profil & kuota siswa perusahaan |
| `DELETE` | `/v1/school/companies/{id}` | `companyService.deleteSchoolCompany` | `id: number` | `companies:delete` | Menghapus data perusahaan mitra |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Pendaftaran DUDI Mitra**:
   - Pihak sekolah mengaitkan nama perusahaan, kuota penerimaan siswa magang, serta opsional pembuatan akun Admin Perusahaan.
2. **Sub-Komponen Directives**:
   - Form pembuatan dan perbaikan menggunakan kontainer ber-lebar **100% (`w-full`)**.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Validation**: Kuota siswa magang tidak boleh bernilai negatif (`student_quota >= 0`).

---

### 11. Modul Profil Perusahaan DUDI (`/dashboard/company/profile`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/profile` | `companyService.getSchoolCompanyById` | None | `company-profile:read` \| RoleType `company` | Memuat profil perusahaan user aktif |
| `PUT` | `/v1/company/profile` | `companyService.updateSchoolCompany` | `{ name, email, phone, address, website, description }` | Email & Phone valid | Memperbarui identitas & kontak perusahaan |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Self-Management Profil Perusahaan**:
   - Pengguna ber-role Admin Perusahaan memperbarui deskripsi perusahaan, website, alamat pusat, dan penanggung jawab.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Auto-Sync Context**: Perubahan identitas memperbarui header dashboard secara dinamis.

---

### 12. Modul Cabang & Geofence Perusahaan (`/dashboard/company/branches`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/branches` | `companyService.getBranches` | `?page={N}&per_page={N}&search={S}` | `company-branches:read` \| RoleType `company` | Memuat daftar cabang perusahaan |
| `POST` | `/v1/company/branches` | `companyService.createBranch` | `{ name, address, latitude, longitude, radius_meters }` | Radius > 0, Lat/Long valid | Membuat cabang baru & koordinat geofence |
| `GET` | `/v1/company/branches/{id}` | `companyService.getBranchById` | `id: number` | `company-branches:read` | Memuat detail cabang & peta geofence |
| `PUT` | `/v1/company/branches/{id}` | `companyService.updateBranch` | `{ name, address, latitude, longitude, radius_meters }` | Radius > 0, Lat/Long valid | Memperbarui alamat, latitude, longitude, & radius |
| `DELETE` | `/v1/company/branches/{id}` | `companyService.deleteBranch` | `id: number` | `company-branches:delete` | Menghapus cabang perusahaan |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Penetapan Geofence Presensi Mobile**:
   - Pengguna menginput koordinat Latitude, Longitude, dan Radius Toleransi Geofence (dalam meter).
2. **Sub-Komponen Interactive Map Picker**:
   - Memasukkan visualisasi peta interaktif atau pin koordinat lokasi cabang.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Validation**: Radius harus numerik positif (`radius_meters > 0`).

---

### 13. Modul Shift Kerja Cabang Perusahaan (`/dashboard/company/shifts`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/work-schedules` | `companyService.getShifts` | `?page={N}&per_page={N}&search={S}` | `work-schedules:read` \| RoleType `company` | Memuat daftar shift kerja cabang |
| `POST` | `/v1/company/work-schedules` | `companyService.createShift` | `{ name, check_in_time, check_out_time, branch_id }` | Format HH:mm | Membuat shift kerja baru |
| `GET` | `/v1/company/work-schedules/{id}` | `companyService.getShiftById` | `id: number` | `work-schedules:read` | Memuat rincian jam kerja shift |
| `PUT` | `/v1/company/work-schedules/{id}` | `companyService.updateShift` | `{ name, check_in_time, check_out_time }` | Format HH:mm | Mengubah konfigurasi shift |
| `DELETE` | `/v1/company/work-schedules/{id}` | `companyService.deleteShift` | `id: number` | `work-schedules:delete` | Menghapus data shift kerja |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Manajemen Jam Operational**:
   - Mengonfigurasi jam masuk (misal: `08:00`) dan jam pulang (misal: `17:00`) untuk tiap cabang.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Time Format Check**: Menggunakan regex `^([01]\d|2[0-3]):[0-5]\d$` untuk validasi waktu HH:mm.

---

### 14. Modul Staf Pembimbing Perusahaan (`/dashboard/company/staffs`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/supervisors` | `companyService.getStaffs` | `?page={N}&per_page={N}&search={S}` | `company-staffs:read` \| RoleType `company` | Memuat daftar staf pembimbing perusahaan |
| `POST` | `/v1/company/supervisors` | `companyService.createSupervisor` | `{ user_id, branch_id, position }` | user_id & branch_id valid | Menugaskan user sebagai staf pembimbing |
| `GET` | `/v1/company/supervisors/{id}` | `companyService.getStaffById` | `id: number` | `company-staffs:read` | Memuat rincian penugasan staf pembimbing |
| `PUT` | `/v1/company/supervisors/{id}` | `companyService.updateStaff` | `{ branch_id, position }` | branch_id valid | Memperbarui jabatan & penugasan cabang |
| `DELETE` | `/v1/company/supervisors/{id}` | `companyService.deleteStaff` | `id: number` | `company-staffs:delete` | Menghapus record staf pembimbing |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Penugasan Pembimbing Industri**:
   - Memilih pengguna ber-role karyawan/staf dan mengalokasikannya ke Cabang Perusahaan spesifik.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Clean REST Contract**: Berinteraksi 1-to-1 dengan endpoint `/v1/company/supervisors`.

---

### 15. Modul Kalender & Libur Cabang / Jadwal Kerja (`/dashboard/company/schedules`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/schedule-overrides` | `companyService.getSchedules` | `?page={N}&per_page={N}&month={M}&year={Y}` | `schedules-override:read` \| RoleType `company` | Memuat kalender & override jadwal |
| `POST` | `/v1/company/branch-overrides` | `companyService.createBranchOverride` | `{ branch_id, date, is_holiday, notes }` | Format YYYY-MM-DD | Menambah pengecualian libur cabang |
| `POST` | `/v1/company/student-overrides` | `companyService.createStudentOverride` | `{ placement_id, date, is_holiday, notes }` | Format YYYY-MM-DD | Menambah pengecualian jadwal per siswa |
| `DELETE` | `/v1/company/schedule-overrides/{id}` | `companyService.deleteScheduleOverride` | `id: number` | `schedules-override:delete` | Menghapus pengecualian jadwal |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Kalender Override Pengecualian Presensi**:
   - Mengeset tanggal tertentu sebagai Hari Libur Perusahaan / Hari Libur Khusus Siswa agar presensi tidak dihitung Alpa.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Calendar Date Picker**: Memastikan tanggal yang diset berformat standar YYYY-MM-DD.

---

### 16. Modul Plotting Alokasi Siswa PKL (`/dashboard/company/allocations`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/allocations` | `placementService.getAllocations` | `?page={N}&per_page={N}&status=Active` | `mentor-allocations:read` \| RoleType `company` | Memuat daftar alokasi siswa magang |
| `POST` | `/v1/company/allocations` | `placementService.createAllocation` | `{ placement_id, branch_id, company_supervisor_id, work_schedule_id }` | Required fields valid | Memetakan siswa ke cabang & pembimbing |
| `PUT` | `/v1/company/allocations/{id}` | `placementService.updateAllocation` | `{ branch_id, company_supervisor_id, work_schedule_id }` | Required fields valid | Mengubah penugasan alokasi siswa |
| `DELETE` | `/v1/company/allocations/{id}` | `placementService.deleteAllocation` | `id: number` | `mentor-allocations:delete` | Menghapus data alokasi siswa |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Internal Plotting Perusahaan**:
   - Admin Perusahaan menentukan Cabang Penempatan, Pembimbing Lapangan DUDI, dan Shift Kerja untuk siswa magang yang telah disetujui sekolah.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Dependency Select**: Pembimbing Lapangan yang tampil disaring otomatis berdasarkan `branch_id` yang dipilih.

---

### 17. Modul Penempatan & Plotting Siswa PKL (`/dashboard/placements`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/internship-placements` | `placementService.getPlacements` | `?page={N}&per_page={N}&search={S}&status={ST}` | `placements:read` | Memuat daftar penempatan siswa magang PKL |
| `POST` | `/v1/school/internship-placements` | `placementService.createPlacement` | `{ student_id, internship_period_id, placement_type, company_id, school_supervisor_id, school_assessment_template_id }` | student_id & company_id valid | Memetakan penempatan siswa ke DUDI |
| `GET` | `/v1/school/internship-placements/{id}` | `placementService.getPlacementById` | `id: number` | `placements:read` | Memuat rincian penempatan & data siswa |
| `PUT` | `/v1/school/internship-placements/{id}` | `placementService.updatePlacement` | `{ placement_type, company_id, school_supervisor_id, school_assessment_template_id }` | Required fields valid | Mengubah data penempatan magang |
| `DELETE` | `/v1/school/internship-placements/{id}` | `placementService.deletePlacement` | `id: number` | `placements:delete` | Menghapus data penempatan magang |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Penempatan Sekolah**:
   - Pihak sekolah memetakan Siswa PKL, Periode PKL, Perusahaan Mitra, Guru Pembimbing Sekolah, dan Template Penilaian Sidang.
2. **Sub-Komponen Table Modular**:
   - Memakai `<PlacementsTableComponent>` dan `<TablePagination>`.
3. **Pembersihan Pembimbing Lapangan**:
   - Field Pembimbing Lapangan DUDI dihapus dari form sekolah karena menjadi wewenang perusahaan.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Modal Assign Role**: Menyediakan modal penugasan role Pembimbing Sekolah secara cepat jika guru belum memiliki role tersebut.

---

### 18. Modul Catatan Pembinaan & Tindak Lanjut (`/dashboard/follow-ups`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/follow-ups` | `systemService.getFollowUps` | `?page={N}&per_page={N}&search={S}&status={ST}` | `follow-ups:read` | Memuat daftar catatan pembinaan siswa |
| `POST` | `/v1/school/follow-ups` | `systemService.createFollowUp` | `{ internship_placement_id, follow_up_date, category, notes, status }` | category & date valid | Membuat catatan pembinaan & bimbingan baru |
| `GET` | `/v1/school/follow-ups/{id}` | `systemService.getFollowUpById` | `id: number` | `follow-ups:read` | Memuat detail catatan pembinaan |
| `PUT` | `/v1/school/follow-ups/{id}` | `systemService.updateFollowUp` | `{ follow_up_date, category, notes, status }` | category & date valid | Mengubah data pembinaan & status tindak lanjut |
| `DELETE` | `/v1/school/follow-ups/{id}` | `systemService.deleteFollowUp` | `id: number` | `follow-ups:delete` | Menghapus catatan pembinaan |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Pencatatan Monitoring & Kasus Siswa**:
   - Guru Pembimbing mencatat hasil kunjungan/monitoring, kendala siswa, dan rekomendasi tindak lanjut.
2. **Sub-Komponen Form Responsive 100% Width**:
   - Form menggunakan `w-full` dengan penataan filter header simetris.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Category Badge**: Status pembinaan (Pending / In Progress / Resolved) ditampilkan dalam badge warna.

---

### 19. Modul Pengumuman & Lowongan PKL (`/dashboard/announcements`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/announcements` | `systemService.getAnnouncements` | `?page={N}&per_page={N}&search={S}&type={T}` | `announcements:read` | Memuat daftar pengumuman & lowongan |
| `POST` | `/v1/system/announcements` | `systemService.createAnnouncement` | `{ title, type, content, is_active }` | type: 'announcement' \| 'vacancy' | Membuat pengumuman / info lowongan baru |
| `GET` | `/v1/system/announcements/{id}` | `systemService.getAnnouncementById` | `id: number` | `announcements:read` | Memuat rincian pengumuman lengkap |
| `PUT` | `/v1/system/announcements/{id}` | `systemService.updateAnnouncement` | `{ title, type, content, is_active }` | type valid | Memperbarui isi pengumuman |
| `DELETE` | `/v1/system/announcements/{id}` | `systemService.deleteAnnouncement` | `id: number` | `announcements:delete` | Menghapus pengumuman |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Publikasi Informasi**:
   - Admin merilis informasi umum atau info lowongan tempat PKL DUDI.
2. **Sub-Komponen Sub-Tabel**:
   - Memakai `<AnnouncementsTableComponent>` dengan pagination terintegrasi.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Rich Content Support**: Mengakomodasi teks deskripsi berkformat paragraf.

---

### 20. Modul Penilaian Siswa PKL Industri (`/dashboard/company/assessments`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/assessments` | `assessmentService.getCompanyAssessments` | `?page={N}&per_page={N}&search={S}` | `industry-assessments:read` \| RoleType `company` | Memuat daftar riwayat penilaian industri yang telah dibuat |
| `GET` | `/v1/company/assessments/{id}` | `assessmentService.getCompanyAssessmentById` | `id: number` | `industry-assessments:read` \| RoleType `company` | Memuat rincian skor per kriteria aspek penilaian industri |
| `POST` | `/v1/company/assessments` | `assessmentService.createCompanyAssessment` | `{ internship_placement_id, company_assessment_template_id, scores: [{ template_item_id, score }] }` | `industry-assessments:create` \| Score 0-100 per kriteria | Menyimpan input nilai evaluasi industri siswa baru |
| `GET` | `/v1/company/assessment-templates` | `assessmentService.getCompanyTemplates` | `?search={S}&per_page=10` | `company-assessment-templates:read` | Memuat daftar template rubrik penilaian industri |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Daftar Penilaian Industri**:
   - Memuat riwayat nilai industri (`GET /v1/company/assessments`) dan menyajikannya dalam tabel penilaian.
2. **Penilaian Siswa Baru (Form / Modal Create)**:
   - Pembimbing Industri memilih siswa magang aktif, memilih template rubrik industri (`GET /v1/company/assessment-templates`), lalu memasukkan skor per kriteria (0-100) dan menyimpannya via `POST /v1/company/assessments`.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Validation**: Seluruh kriteria aspek wajib diisi skornya (0–100) sebelum submit form/modal penilaian.

---

### 21. Modul Penilaian Sidang & Ujian Laporan PKL (`/dashboard/assessments/defense`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/assessments` | `assessmentService.getSchoolAssessments` | `?page={N}&per_page={N}&search={S}` | `sidang-assessments:read` | Memuat daftar riwayat penilaian sidang sekolah yang telah dibuat |
| `GET` | `/v1/school/assessments/{id}` | `assessmentService.getSchoolAssessmentById` | `id: number` | `sidang-assessments:read` | Memuat rincian skor per kriteria aspek penilaian sidang |
| `POST` | `/v1/school/assessments` | `assessmentService.createSchoolAssessment` | `{ internship_placement_id, school_assessment_template_id, scores: [{ template_item_id, score }] }` | `sidang-assessments:create` \| Score 0-100 per kriteria | Menyimpan input nilai evaluasi sidang siswa baru |
| `GET` | `/v1/school/assessment-templates` | `assessmentService.getSchoolTemplates` | `?search={S}&per_page=10` | `school-assessment-templates:read` | Memuat daftar template rubrik penilaian sidang sekolah |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Daftar Penilaian Sidang Sekolah**:
   - Memuat riwayat nilai sidang (`GET /v1/school/assessments`) dan menyajikannya via `<DefenseAssessmentsTableComponent>`.
2. **Penilaian Sidang Baru (Form / Page Create)**:
   - Penguji Sekolah memilih siswa magang aktif, memilih template rubrik sekolah (`GET /v1/school/assessment-templates`), lalu memasukkan skor per kriteria (0-100) dan menyimpannya via `POST /v1/school/assessments`.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Validation**: Seluruh kriteria aspek wajib diisi skornya (0–100) sebelum submit form penilaian sidang.

---

### 22. Modul Sertifikat Kelulusan Siswa Perusahaan (`/dashboard/company/certificates`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/certificates` | `certificateService.getCompanyCertificates` | `?page={N}&per_page={N}&search={S}` | `industry-certificates:read` \| RoleType `company` | Memuat daftar sertifikat industri terbitan DUDI |
| `POST` | `/v1/company/certificates` | `certificateService.uploadCompanyCertificate` | `FormData({ placement_id, certificate_number, issue_date, certificate_file: File })` | File PDF/Gambar Max 5MB, certificate_number wajib | Mengunggah & merilis sertifikat industri siswa |
| `DELETE` | `/v1/company/certificates/{id}` | `certificateService.deleteCompanyCertificate` | `id: number` | `industry-certificates:delete` | Menghapus / mereset sertifikat industri siswa |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Rilis Sertifikat Industri**:
   - Memakai `<CompanyCertificatesTableComponent>` untuk merender daftar sertifikat terbitan DUDI.
2. **Sub-Komponen Upload Form**:
   - Drag & Drop area untuk mengunggah sertifikat cetak industri (PDF/Gambar).

#### C. Panduan Pengembang, State Management & Penanganan Error
- **File Validation**: Memeriksa ekstensi file dan batas ukuran maksimal 5MB.

---

### 23. Modul Validasi & Penerbitan Sertifikat Sekolah (`/dashboard/school-certificates`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/certificates` | `certificateService.getSchoolCertificates` | `?page={N}&per_page={N}&internship_placement_id={PID}&status=draft\|active&search={S}` | `certificates:read` | Memuat daftar sertifikat digital sekolah berpaginasi |
| `POST` | `/v1/school/certificates/generate` | `certificateService.generateCertificate` | `{ placement_id: number }` | `certificates:create` \| `alumni-archive:update` | **Generasi Draf Sertifikat Baru**: Menghitung akumulasi nilai akhir dan menerbitkan draf sertifikat digital sekolah dengan status awal **`draft`** |
| `GET` | `/v1/school/certificates/{id}` | `certificateService.downloadCertificate` | `id: number` | `certificates:read` | Memuat rincian detail sertifikat sekolah atau mengunduh berkas fisik PDF sertifikat |
| `POST` | `/v1/school/certificates/{id}/sign` | `certificateService.signSchoolCertificate` | None | `certificates:update` \| `alumni-archive:update` | **Penandatanganan Digital (Digital Signature)**: Kepala Sekolah menandatangani draf sertifikat secara digital berbasis berkas tanda tangan master (`signature_file_id`), mengubah status draf dari **`draft`** menjadi **`active`** (Resmi & Sah) |
| `DELETE` | `/v1/school/certificates/{id}` | `certificateService.deleteSchoolCertificate` | `id: number` | `certificates:delete` | **Penghapusan / Pembatalan Draf**: Menghapus atau membatalkan draf sertifikat sekolah yang belum ditandatangani secara permanen |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Generasi & Pemantauan Draf Sertifikat**:
   - Tampilan *Header/Filter* (Search Input & Status Dropdown) disesuaikan secara proporsional menggunakan *grid full-width* berdampingan, tanpa pembatasan lebar mutlak statis (tidak ada *fixed width* manual).
   - Memakai `<SchoolCertificatesTableComponent>` untuk merender daftar sertifikat sekolah beserta status draf (`draft`) atau terverifikasi (`active`).
   - Tombol **Generate Draf Sertifikat** diklik untuk menerbitkan draf berkas bagi siswa yang telah menyelesaikan masa PKL.
2. **Proses Penandatanganan Digital (Kepala Sekolah)**:
   - Kepala sekolah meninjau rincian nilai akhir dan predikat siswa.
   - Kepala sekolah melakukan tanda tangan digital instan (`certificateService.signSchoolCertificate(id)`). Sistem memvalidasi keberadaan `signature_file_id` master, lalu mengubah status sertifikat menjadi **`active`** (resmi & sah).

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Master Signature Guard**: Memastikan `signature_file_id` Kepala Sekolah sudah diunggah di Pengaturan Profil sebelum proses tanda tangan digital dilakukan.
- **Handling Exception**: Jika Tanda Tangan Master belum ada, sistem menghentikan aksi dan menampilkan notifikasi `toast.error("Tanda tangan master Kepala Sekolah belum diunggah.")`.

---

### 24. Modul Validasi Presensi & Lembur Perusahaan (`/dashboard/company/validate-attendance`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/student/attendance` | `attendanceService.getAttendances` | `?date={YYYY-MM-DD}&per_page={N}` | `validate-attendances:read` \| RoleType `company` | Memuat data presensi harian siswa magang real-time |
| `POST` | `/v1/student/attendance/manual` | `attendanceService.manualCheckin` | `{ student_id: number, date: string }` | student_id & date wajib | Pencatatan absensi manual otomatis oleh pembimbing perusahaan |
| `POST` | `/v1/student/attendance/{id}/verify` | `attendanceService.verifyAttendance` | `{ verification_status: 'Approved' \| 'Rejected', notes?: string }` | verification_status valid | Menyetujui atau menolak catatan presensi/lembur |
| `POST` | `/v1/student/attendance/{id}/verify` (Force Out) | `attendanceService.forceCheckout` | `{ check_out_time: string, notes: string, verification_status: 'Approved' }` | `check_out_time` (HH:mm) & notes wajib | Pengisian jam pulang paksa jika siswa kemarin lupa checkout |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Parallel Attendance Fetching & Dual Actions**:
   - Memakai `<AttendanceTableComponent>` dari folder `_components/` yang secara paralel memuat data presensi hari ini dan kemarin.
   - **Aksi Berdampingan**: Jika siswa belum check-out kemarin DAN belum check-in hari ini, tombol **🟠 Force Out Kemarin** dan **🔵 Absen Manual** muncul secara bersamaan tanpa saling mengunci.
2. **Pencatatan Absensi Manual & Penanganan Jam Shift**:
   - `handleManualAbsenSubmit` memanggil `attendanceService.manualCheckin({ student_id, date })` yang secara otomatis menetapkan status disetujui.
   - Deskripsi modal `ManualAttendanceModal.tsx` menjelaskan aturan margin shift dinamis (-10 menit jadwal masuk, +10 menit jadwal pulang).
3. **Format Waktu Presensi Tanpa Offset Shift**:
   - Helper `formatTime` mengekstrak string `HH:mm` langsung dari format timestamp backend tanpa mengonversi `new Date()`, menjaga akurasi tampilan WIB (07:50 & 17:05).

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Refresh Data Real-Time**: Menggunakan `attendanceService.getAttendances` sehingga tabel langsung memperbarui status jam masuk & pulang tanpa perlu reload halaman.

---

### 25. Modul Validasi Jurnal Harian PKL (`/dashboard/company/validate-journal`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/student/daily-reports` | `journalService.getJournalValidationList` | `?start_date={YYYY-MM-DD}&end_date={YYYY-MM-DD}&page={N}&per_page={N}&search={S}` | `validate-daily-reports:read` \| RoleType `company` | Memuat daftar jurnal harian siswa magang |
| `POST` | `/v1/student/daily-reports/{id}/verify` | `journalService.validateDailyReport` | `{ report_status: 'Approved' \| 'Rejected', feedback?: string }` | report_status valid | Menyetujui/menolak jurnal harian & memberi umpan balik |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Verifikasi Kegiatan Harian**:
   - Memakai `<ValidateJournalTableComponent>` untuk menampilkan ringkasan kegiatan.
2. **Detail & Feedback Dialog**:
   - Pembimbing memeriksa deskripsi foto kegiatan dan memberikan masukan ulasan.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Async Handling**: Pemuatan berkas gambar dokumentasi menggunakan preview terenkapsulasi.

---

### 26. Modul Persetujuan Laporan Mingguan (`/dashboard/company/validate-weekly`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/student/weekly-approvals` | `journalService.getWeeklyValidationList` | `?page={N}&per_page={N}&class_id={C}&major_id={M}&company_status={CS}` | `weekly-approvals:read` \| RoleType `company` | Memuat daftar ringkasan laporan mingguan siswa |
| `POST` | `/v1/student/weekly-approvals/{id}/sign` | `journalService.validateWeeklyApproval` | `{ company_status: 'Approved' \| 'Rejected', company_notes?: string }` | company_status valid | Menyetujui/menolak berkas laporan mingguan siswa |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Approval Lap Mingguan**:
   - Memakai `<ValidateWeeklyTableComponent>`, `WeeklyDetailModal.tsx`, dan `WeeklyVerifyModal.tsx`.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Status Badging**: Menampilkan status verifikasi tingkat sekolah dan industri secara terpisah.

---

### 27. Modul Pemantauan Jejak & Log Aktivitas Sistem (`/dashboard/audit-logs`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/audit-logs` | `systemService.getAuditLogs` | `?page={N}&per_page={N}&search={S}&action={A}` | `audit-logs:read` | Memuat Jejak Audit (Audit Logs) CRUD |
| `GET` | `/v1/system/login-histories` | `systemService.getLoginHistories` | `?page={N}&per_page={N}&search={S}` | `audit-logs:read` | Memuat Riwayat Login Pengguna |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Audit Security Trail**:
   - Menampilkan aktivitas CRUD seluruh pengguna dan riwayat alamat IP saat login.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Paginasi Terpusat**: Seluruh paginasi dikendalikan oleh `<TablePagination>`.

---

---

### 28. Modul Rekapitulasi Kehadiran Siswa (`/dashboard/reports/school/attendance` & `/dashboard/reports/company/attendance`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/reports/attendances` | `attendanceService.getAttendanceReport` | `?page={N}&per_page={N}&start_date={YYYY-MM-DD}&end_date={YYYY-MM-DD}&class_id={C}&major_id={M}&company_id={CP}&search={S}` | `isSuperAdmin` \| (`hasRoleType("school")` && `rekap-attendances:read`) | Memuat data kumulatif presensi geofencing siswa magang sekolah |
| `GET` | `/v1/company/reports/attendances` | `companyService.getCompanyAttendanceReports` | `?page={N}&per_page={N}&start_date={YYYY-MM-DD}&end_date={YYYY-MM-DD}&search={S}` | `isSuperAdmin` \| `hasRoleType("company")` | Memuat data kumulatif presensi geofencing siswa magang cabang perusahaan |
| `GET` | `/v1/school/reports/attendance/export` | `attendanceService.exportAttendanceReport` | `?format=excel\|pdf&start_date={YYYY-MM-DD}&end_date={YYYY-MM-DD}&class_id={C}&major_id={M}&company_id={CP}&search={S}` | `isSuperAdmin` \| (`hasRoleType("school")` && `rekap-attendances:export`) | Memicu background export job rekap presensi sekolah via `handleAsyncExport` (HTTP 202) |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Laporan Kehadiran Sekolah (`/dashboard/reports/school/attendance`)**:
   - Memuat data rekapitulasi kehadiran seluruh siswa magang dengan filter Jurusan, Kelas, Perusahaan, Tanggal, dan Pencarian.
   - Menyediakan fitur Ekspor Excel & PDF via `handleAsyncExport()` yang dilindungi permission `rekap-attendances:export`.
2. **Laporan Kehadiran Perusahaan (`/dashboard/reports/company/attendance`)**:
   - Khusus untuk role Perusahaan (`hasRoleType("company")`), memuat data rekapitulasi siswa magang cabang perusahaan aktif.
   - Murni data tabular tanpa tombol ekspor.
3. **Auto-Routing (`/dashboard/reports/attendance`)**:
   - Mengalihkan pengguna otomatis: pengguna Perusahaan ke `/reports/company/attendance` dan pengguna Sekolah ke `/reports/school/attendance`.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Paginasi Terpusat**: Terintegrasi dengan hook `usePagination()`, `DEFAULT_PAGE_SIZE`, dan `<TablePagination onPerPageChange={setPerPage}>`.

---

### 29. Modul Rekap Jurnal Harian Siswa (`/dashboard/reports/school/journal` & `/dashboard/reports/company/journal`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/reports/daily-reports` | `journalService.getJournalReport` | `?page={N}&per_page={N}&start_date={YYYY-MM-DD}&end_date={YYYY-MM-DD}&class_id={C}&major_id={M}&company_id={CP}&report_status={ST}&search={S}` | `isSuperAdmin` \| (`hasRoleType("school")` && `rekap-daily-reports:read`) | Memuat data rekapitulasi massal aktivitas jurnal harian siswa magang sekolah |
| `GET` | `/v1/company/reports/daily-reports` | `companyService.getCompanyDailyReports` | `?page={N}&per_page={N}&start_date={YYYY-MM-DD}&end_date={YYYY-MM-DD}&report_status={ST}&search={S}` | `isSuperAdmin` \| `hasRoleType("company")` | Memuat data rekapitulasi massal aktivitas jurnal harian siswa magang cabang perusahaan |
| `GET` | `/v1/school/reports/daily-reports/export` | `journalService.exportJournalReport` | `?format=excel\|pdf&start_date={YYYY-MM-DD}&end_date={YYYY-MM-DD}&class_id={C}&major_id={M}&company_id={CP}&report_status={ST}&search={S}` | `isSuperAdmin` \| (`hasRoleType("school")` && `rekap-daily-reports:export`) | Memicu background export job rekap jurnal sekolah via `handleAsyncExport` (HTTP 202) |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Laporan Jurnal Sekolah (`/dashboard/reports/school/journal`)**:
   - Memuat data rekapitulasi aktivitas pekerjaan harian siswa magang dengan filter Jurusan, Kelas, Perusahaan, Status, Tanggal, dan Pencarian.
   - Menyediakan fitur Ekspor Excel & PDF via `handleAsyncExport()` yang dilindungi permission `rekap-daily-reports:export`.
2. **Laporan Jurnal Perusahaan (`/dashboard/reports/company/journal`)**:
   - Khusus untuk role Perusahaan (`hasRoleType("company")`), memuat data rekapitulasi jurnal harian siswa magang cabang perusahaan aktif.
   - Murni data tabular tanpa tombol ekspor.
3. **Auto-Routing (`/dashboard/reports/journal`)**:
   - Mengalihkan pengguna otomatis: pengguna Perusahaan ke `/reports/company/journal` dan pengguna Sekolah ke `/reports/school/journal`.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Paginasi Terpusat**: Terintegrasi dengan hook `usePagination()`, `DEFAULT_PAGE_SIZE`, dan `<TablePagination onPerPageChange={setPerPage}>`.

---

### 30. Modul Rekapitulasi Nilai Akhir PKL (`/dashboard/grade-summary`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/reports/assessments` | `assessmentService.getGradeSummary` | `?page={N}&per_page={N}&major_id={M}&class_id={C}&search={S}` | `final-scores:read` | Memuat data rekapitulasi nilai akhir siswa beserta predikat dari server |
| `GET` | `/v1/school/reports/assessments/export` | `assessmentService.exportAssessmentsReport` | `?format=excel\|pdf&major_id={M}&class_id={C}&search={S}` | `final-scores:export` | Memicu background job ekspor rekapitulasi nilai akhir (HTTP 202 Accepted) lalu diproses via Polling Helper `handleAsyncExport` (`GET /v1/system/exports/{batchId}`) |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Pemuatan Rekapitulasi Nilai Akhir**:
   - Memakai `<GradeSummaryTableComponent>` dari folder `_components/` untuk merender tabel rekapitulasi *Nama Siswa*, *Perusahaan PKL*, *Nilai Industri (DUDI)*, *Nilai Sekolah (Guru)*, *Nilai Akhir (Kombinasi)*, dan *Badge Predikat Kelulusan*.
2. **Filtering & Ekspor Berkas Async**:
   - Menyediakan filter Jurusan, Kelas, dan Pencarian Siswa.
   - Tombol **Ekspor Excel** dan **Ekspor PDF** terlindungi `canExport` menggunakan helper `handleAsyncExport()` untuk menangani ekspor background job Laravel (HTTP 202) secara mulus.

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Sub-Komponen Table**: `GradeSummaryTableComponent.tsx` disajikan dengan interface strictly-typed `GradeSummaryItem`.
- **Paginasi Terpusat**: Terintegrasi dengan hook `usePagination()`, `DEFAULT_PAGE_SIZE`, dan `<TablePagination onPerPageChange={setPerPage}>`.

---

### 31. Modul Kelulusan & Pengarsipan Alumni (`/dashboard/graduation`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/placements` | `placementService.getPlacements` | `?page={N}&per_page={N}&status=Active\|Completed&search={S}` | `alumni-archive:read` | Memuat daftar penempatan magang siswa yang menunggu kelulusan (`Active`) atau telah diarsipkan (`Completed`) |
| `GET` | `/v1/school/certificates` | `certificateService.getSchoolCertificates` | `?internship_placement_id={PID}&per_page=1` | `alumni-archive:read` | **Targeted Cert Query**: Memuat detail sertifikat digital spesifik milik siswa yang terpilih untuk verifikasi status penandatanganan Kepala Sekolah (`active`/`signed`) |
| `POST` | `/v1/school/certificates/generate` | `certificateService.generateCertificate` | `{ placement_id: number }` | `certificates:create` \| `alumni-archive:update` | Membuat draf sertifikat digital sekolah jika siswa belum memiliki sertifikat |
| `POST` | `/v1/school/placements/{id}/finalize` | `placementService.finalizeGraduation` | None | `alumni-archive:update` | Memfinalisasi kelulusan PKL siswa: mengubah status penempatan menjadi `Completed`, menonaktifkan akun pengguna, mencabut sesi token login, dan mengunci data arsip secara permanen |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Daftar Penempatan & Kelulusan**:
   - Tampilan *Header/Filter* (Search Input & Status Dropdown) disesuaikan menggunakan *grid full-width* (kiri-kanan sejajar penuh) secara seragam dan harmonis tanpa batasan lebar absolut.
   - Memakai `<GraduationTableComponent>` dari folder `_components/` untuk merender daftar penempatan siswa magang beserta status PKL.
2. **Panel Tinjauan Kelayakan Kelulusan Terarah**:
   - Ketika siswa diklik, sistem memanggil `certificateService.getSchoolCertificates({ internship_placement_id: selectedPlacement.id, per_page: 1 })` secara presisi untuk memverifikasi keabsahan TTD Kepala Sekolah (`status === "active"`).
   - Menyediakan tombol **Generate Sertifikat** jika draf sertifikat belum tersedia.
3. **Finalisasi & Pengarsipan Alumni**:
   - Pengguna menekan tombol **Luluskan Siswa Sekarang** (terlindungi `canUpdate` dan modal konfirmasi `useAlertModal`).
   - Sistem mengirim payload `{ action: "finalize" }` ke backend, menonaktifkan akun siswa, dan mengubah status penempatan menjadi terkunci (`Completed`).

#### C. Panduan Pengembang, State Management & Penanganan Error
- **Targeted Precision Query**: Memeriksa kelulusan sertifikat secara terarah per ID penempatan siswa, menghindari masalah data terpotong akibat paginasi massal.
- **Sub-Komponen Table**: `GraduationTableComponent.tsx` disajikan secara modular dengan pengaksesan data yang aman dari `any` type.
- **Paginasi Terpusat**: Terintegrasi dengan hook `usePagination()`, `DEFAULT_PAGE_SIZE`, dan `<TablePagination onPerPageChange={setPerPage}>`.

---

### 32. Modul Manajemen Siswa PKL & Impor Massal (`/dashboard/students`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/students` | `studentService.getStudents` | `?page={N}&per_page={N}&search={S}&major_id={M}&class_id={C}&status={ST}` | `students:read` | Memuat daftar siswa terpaginasi dengan filter pencarian NIS/Nama, Jurusan (`major_id`), Kelas (`class_id`), dan Status |
| `GET` | `/v1/school/students/{id}` | `studentService.getStudentById` | `{ id: number }` | `students:read` | Memuat detail data profil siswa, kelas, dan akun wali murid (mengembalikan struktur bertingkat `class.id` & `class.major.id`) |
| `POST` | `/v1/school/students` | `studentService.createStudent` | `CreateStudentPayload` | `students:create` | Mendaftarkan akun & profil siswa baru secara eksplisit |
| `PUT` | `/v1/school/students/{id}` | `studentService.updateStudent` | `UpdateStudentPayload` | `students:update` | Memperbarui profil, NIS, kelas, dan data orang tua siswa |
| `DELETE` | `/v1/school/students/{id}` | `studentService.deleteStudent` | `{ id: number }` | `students:delete` | Menghapus akun & profil siswa dari sistem |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Daftar & Filtering Siswa**: Menggunakan `<StudentTableComponent>` dan `<TablePagination>` untuk merender tabel data siswa (lengkap dengan Nama Kelas & Kode Jurusan). Filter pencarian ter-debounce via `useDebounce`, serta mendukung filter mandiri berdasar Jurusan (`major_id`) maupun Kelas (`class_id`).
2. **Form Tambah & Edit Siswa**: Mengisi NIS, Username, Nama, Email, Password, Konfirmasi Kata Sandi, Jurusan, Kelas, dan Wali Murid. Tampilan dioptimalkan dengan grid responsif di mana Kata Sandi dan Konfirmasi Kata Sandi dibuat bersebelahan. Halaman Edit secara otomatis membaca objek bertingkat (`student.class.id` & `student.class.major.id`) sehingga Jurusan dan Kelas otomatis terpilih (*auto-selected*).
3. **Impor Massal Excel/CSV**: Menggunakan tombol **Impor Excel** (yang diotorisasi melalui permission `canCreate`). Mengunduh template format `student_import_template.xlsx`, lalu mengunggah berkas Excel. Modal `<ImportStudentModal>` melakukan polling progress status impor secara *real-time* via `systemService.getImportStatus(batchId)`.

---

### 33. Modul Data Wali Murid & Orang Tua (`/dashboard/guardians`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/guardians` | `guardianService.getGuardians` | `?page={N}&per_page={N}&search={S}` | `guardians:read` | Memuat daftar akun orang tua / wali murid terpaginasi |
| `GET` | `/v1/school/guardians/{id}` | `guardianService.getGuardianById` | `{ id: number }` | `guardians:read` | Memuat detail data wali murid |
| `GET` | `/v1/school/guardians/{id}/students` | `guardianService.getGuardianStudents` | `{ id: number }` | `guardians:read` | Memuat daftar siswa/anak bimbingan yang dinaungi wali murid terpilih |
| `POST` | `/v1/school/guardians` | `guardianService.createGuardian` | `CreateGuardianPayload` | `guardians:create` | Mendaftarkan akun & profil wali murid baru |
| `PUT` | `/v1/school/guardians/{id}` | `guardianService.updateGuardian` | `UpdateGuardianPayload` | `guardians:update` | Memperbarui profil dan kontak wali murid |
| `DELETE` | `/v1/school/guardians/{id}` | `guardianService.deleteGuardian` | `{ id: number }` | `guardians:delete` | Menghapus akun & profil wali murid |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Daftar Wali Murid**: Menggunakan `<GuardianTableComponent>` untuk merender data wali murid, kontak, alamat, dan jumlah anak bimbingan.
2. **Lihat Anak Bimbingan**: Mengklik tombol jumlah siswa pada baris tabel membuka modal `<GuardianStudentsModal>` untuk menampilkan daftar anak terhubung.
3. **Standar Input UI & Grid**: Pengisian elemen mandiri `Hubungan Keluarga` dikhususkan menempati *grid full-width* (`col-span-1 md:col-span-2`). Field *Kata Sandi* dan *Konfirmasi Kata Sandi* selalu digabungkan berpasangan dalam grid sejajar (*side-by-side*).

---

### 34. Modul Master Kategori Sektor & Pemetaan (`/dashboard/categories`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/categories` | `categoryService.getCategories` | `?page={N}&per_page={N}&search={S}` | `categories:read` | Memuat daftar master kategori sektor keahlian/industri |
| `POST` | `/v1/school/categories` | `categoryService.createCategory` | `CreateCategoryPayload` | `categories:create` | Membuat master kategori sektor baru (`name` required, `slug` & `description` optional, tanpa field `code`) |
| `PUT` | `/v1/school/categories/{id}` | `categoryService.updateCategory` | `UpdateCategoryPayload` | `categories:update` | Memperbarui nama, slug, dan deskripsi kategori |
| `DELETE` | `/v1/school/categories/{id}` | `categoryService.deleteCategory` | `{ id: number }` | `categories:delete` | Menghapus master kategori |
| `POST` | `/v1/school/categories/{majorId}/map-majors` | `categoryService.mapMajorCategories` | `{ category_ids: number[] }` | `categories:update` | Memetakan kelompok kategori sektor ke jurusan (`POST /v1/school/categories/{majorId}/map-majors`) |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Daftar Kategori**: Menggunakan `<CategoryTableComponent>` untuk menampilkan nama, slug, dan deskripsi sektor industri (sesuai skema tabel `m_categories`).
---

### 35. Modul Pengguna Staf Sekolah & Guru (`/dashboard/school-users`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/users` | `userService.getUsers` | `?page={N}&per_page={N}&search={S}&role={R}` | `school-users:read` \| `users:read` | Memuat daftar pengguna staf sekolah & guru berpaginasi |
| `POST` | `/v1/system/users` | `userService.createUser` | `CreateUserPayload` | `school-users:create` | Mendaftarkan akun staf/guru sekolah baru |
| `PUT` | `/v1/system/users/{id}` | `userService.updateUser` | `UpdateUserPayload` | `school-users:update` | Memperbarui data akun staf/guru sekolah |
| `DELETE` | `/v1/system/users/{id}` | `userService.deleteUser` | `{ id: number }` | `school-users:delete` | Menghapus akun staf/guru sekolah |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Daftar Staf Sekolah**: Menggunakan `<SchoolUsersTableComponent>` dan `<TablePagination>` untuk merender daftar pengguna ber-role staf sekolah (Kepala Sekolah, Hubin, Kaprog, Wali Kelas, Pembimbing Sekolah).
2. **Detail & Manajemen**: Mengklik tombol detail membuka modal `<SchoolUserDetailModal>` untuk menampilkan rincian akun dan tanggal bergabung.
3. **Standar Input UI & Grid**: Pengisian dan edit `NIP` dikhususkan menempati *grid full-width* secara proporsional. Field *Kata Sandi* dan *Konfirmasi Kata Sandi* (bila diganti) diikat dalam sebuah *grid* 2-kolom sejajar. Identitas tunggal `NUPTK` tidak lagi digunakan dan sepenuhnya diseragamkan dengan *NIP*.

---

### 36. Modul Konsultasi Chat Realtime (`/dashboard/chats`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Query Params / Payload Body | Validasi & Otorisasi | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/v1/chats` | `chatService.getChatRooms` | `?search={S}` | `chat-messenger:read` | Memuat daftar ruang obrolan/konsultasi pengguna |
| `POST` | `/v1/chats` | `chatService.createChatRoom` | `{ recipient_id: number, title?: string }` | `chat-messenger:create` | Membuka ruang obrolan/konsultasi baru |
| `GET` | `/v1/chats/{id}/messages` | `chatService.getChatMessages` | `{ id: number }` | `chat-messenger:read` | Memuat riwayat pesan pada ruang obrolan terpilih |
| `POST` | `/v1/chats/{id}/messages` | `chatService.sendMessage` | `FormData { message: string, attachment?: File }` | `chat-messenger:create` | Mengirim pesan teks atau lampiran berkas ke ruang obrolan |

#### B. Alur Kerja & Sub-Komponen Modular (Step-by-Step Flow)
1. **Chat Sidebar & Search**: Menggunakan `<ChatSidebar>` untuk menampilkan daftar ruang obrolan beserta pencarian nama kontak/ruangan.
2. **Chat Window & Websocket Echo**: Menggunakan `<ChatWindow>` dengan integrasi Laravel Echo WebSockets via `getEcho()` untuk menerima dan merender pesan balasan secara *real-time*.
3. **Mode Monitoring Super Admin**: Jika dikunjungi oleh Super Admin (`isReadOnly`), antarmuka beralih ke Read-Only Mode untuk pengawasan komunikasi tanpa opsi mengirim pesan.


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
   *Ekspektasi: Seluruh rute terkompilasi bersih.*


