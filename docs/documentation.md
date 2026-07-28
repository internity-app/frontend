# Dokumentasi Teknis Portal Web Internity (Frontend Next.js 16)

Dokumen ini mendefinisikan panduan arsitektur komprehensif, standar gaya pengkodean, sistem keamanan RBAC 3-Lapis (`hasRole`, `hasPermission`, `hasRoleType`), arsitektur komponen UI modular, serta spesifikasi teknis 9 modul utama yang **100% Selesai & Terverifikasi (Done & Clear)** pada aplikasi web **Internity - Jurnal PKL**.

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
│   │   │   │   ├── page.tsx       # State Orchestration & User List
│   │   │   │   ├── create/        # Form Tambah User Dinamis & Mutual Exclusion Validation
│   │   │   │   ├── [id]/edit/     # Form Edit User & Profil Relasi
│   │   │   │   └── _components/   # UsersTableComponent, UserDetailModal
│   │   │   ├── rbac/              # Manajemen Role & Permission System (/dashboard/rbac)
│   │   │   │   ├── page.tsx       # Roles Grid Overview (RbacCardComponent)
│   │   │   │   ├── create/        # Form Tambah Role & Granular Permission Checkboxes
│   │   │   │   ├── [id]/          # Rincian Hak Access Role & Daftar Permission Active
│   │   │   │   └── _components/   # RbacCardComponent, RbacTableComponent
│   │   │   ├── academic-years/    # Master Tahun Ajaran & Gelombang PKL (/dashboard/academic-years)
│   │   │   │   ├── page.tsx       # Tabbed Interface (Tahun Ajaran & Periode PKL)
│   │   │   │   ├── period/create/ # Form Buat Gelombang Periode PKL
│   │   │   │   ├── period/[id]/edit/ # Form Edit Gelombang Periode PKL
│   │   │   │   └── _components/   # AcademicYearsTables (AcademicYearTable & InternshipPeriodTable)
│   │   │   ├── majors-classes/    # Master Jurusan & Rombel Kelas (/dashboard/majors-classes)
│   │   │   │   ├── page.tsx       # Tabbed Interface (Jurusan & Kelas Rombel)
│   │   │   │   ├── class/create/  # Form Tambah Rombel Kelas
│   │   │   │   ├── class/[id]/    # Detail Rombel Kelas & List Member Siswa
│   │   │   │   ├── class/[id]/edit/ # Form Edit Rombel Kelas & Assign Wali Kelas
│   │   │   │   └── _components/   # MajorsClassesTables (MajorsTable & ClassesTable)
│   │   │   ├── school-assessment-templates/ # Rubrik Ujian/Sidang Sekolah (/dashboard/school-assessment-templates)
│   │   │   │   ├── page.tsx       # Daftar Rubrik Penilaian Sidang
│   │   │   │   ├── create/        # Form Builder Rubrik Sidang (Dynamic Criteria & Weight 100%)
│   │   │   │   ├── [id]/edit/     # Form Edit Rubrik Sidang
│   │   │   │   └── _components/   # SchoolTemplatesTableComponent
│   │   │   ├── company/
│   │   │   │   ├── assessment-templates/ # Template Evaluasi Kinerja Industri (/dashboard/company/assessment-templates)
│   │   │   │   │   ├── page.tsx   # Daftar Template Evaluasi DUDI
│   │   │   │   │   ├── create/    # Form Builder Evaluasi Industri (Weight 100% Validation)
│   │   │   │   │   ├── [id]/edit/ # Form Edit Template Evaluasi DUDI
│   │   │   │   │   └── _components/ # AssessmentTemplatesTableComponent
│   │   │   │   └── questionnaires/ # Kuesioner Evaluasi Industri (/dashboard/company/questionnaires)
│   │   │   │       ├── page.tsx   # Daftar Kuesioner Industri
│   │   │   │       ├── create/    # Form Builder Dynamic Question Types
│   │   │   │       ├── [id]/      # Detail Preview Pertanyaan Kuesioner
│   │   │   │       └── [id]/edit/ # Form Edit Kuesioner Industri
│   │   │   └── feedbacks/         # Kuesioner Feedback & Survei Kepuasan (/dashboard/feedbacks)
│   │   │       ├── page.tsx       # Daftar Feedback Surveys
│   │   │       ├── create/        # Form Builder Kuesioner Feedback Sekolah
│   │   │       ├── fill-supervisor/ # Form Pengisian Feedback Pembimbing Sekolah
│   │   │       ├── fill-industry/   # Form Pengisian Feedback Pembimbing Industri
│   │   │       ├── [id]/          # Detail Laporan & Metrik Jawaban Feedback
│   │   │       └── _components/   # FeedbacksTableComponent
│   │   ├── api/[...path]/         # Proxy API Rewrite Handler (Next.js Route Handler)
│   │   └── middleware.ts          # Next.js Route Protection Proxy
│   ├── components/                # UI Component System
│   │   ├── auth/                  # PermissionGate & Protected Views
│   │   ├── layout/                # Sidebar, Header, SubpageHeader, MobileNav
│   │   └── ui/                    # Atomic UI Components (Button, Input, Select, Table, Modal, AlertModal, Badge, StatCard, TablePagination, SearchInput)
│   ├── config/                    # Environment Configuration & API Centralized Paths
│   ├── constants/                 # Shared App Constants (DEFAULT_PAGE_SIZE, Status Enums)
│   ├── context/                   # React Context Providers
│   │   ├── AuthContext.tsx        # Bootstrapping Token, User State, & 3-Layer RBAC Logic
│   │   └── LayoutContext.tsx      # Sidebar Collapse State & Mobile Navigation
│   ├── hooks/                     # Custom React Hooks
│   │   ├── usePagination.ts       # Server-side & Client-side Pagination State Hook
│   │   ├── useModalState.ts       # Modal Dialog Toggle & Data Handler Hook
│   │   ├── useDebounce.ts         # Real-time Search Debouncing Hook
│   │   ├── useAlertModal.ts       # Confirmation Dialog Helper Hook
│   │   └── useAsyncFetch.ts       # Data Fetching State Abstraction Hook
│   ├── lib/                       # Utility Functions & API Instance
│   │   ├── api.ts                 # Axios Instance with Sanctum Refresh Token Interceptors
│   │   ├── authToken.ts           # In-Memory & Secure Storage Token Helpers
│   │   ├── toast.ts               # Toast Notification System (Hot Toast)
│   │   └── utils.ts               # Classnames merger (clsx/tailwind-merge) & Date Formatters
│   ├── services/                  # API Domain Service Client Modules
│   │   ├── userService.ts         # API Calls untuk Auth Profile, Password, Signature, User CRUD
│   │   ├── systemService.ts       # API Calls untuk System Roles & Granular Permissions
│   │   ├── academicService.ts     # API Calls untuk Master Tahun Ajaran & Periode PKL
│   │   ├── assessmentService.ts   # API Calls untuk School & Company Assessment Templates
│   │   ├── questionnaireService.ts# API Calls untuk Company Questionnaires
│   │   ├── feedbackService.ts     # API Calls untuk School & Industry Feedbacks
│   │   └── companyService.ts      # API Calls untuk Company, Branch, Staff, Shift, Allocation
│   └── types/                     # TypeScript Interfaces
│       ├── auth.ts                # User, Role, Permission Interfaces
│       ├── academic.ts            # AcademicYear, InternshipPeriod, Major, Class Interfaces
│       ├── company.ts             # Company, CompanyBranch, WorkSchedule, Staff Interfaces
│       ├── assessment.ts          # AssessmentTemplate, AssessmentCriterion Interfaces
│       └── feedback.ts            # Feedback, FeedbackQuestion, FeedbackResponse Interfaces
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
- **Layout Headers & Cards**: `<PageHeader>`, `<StatCard>`, `<Badge>`
- **Tables & Pagination**: `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>`, dan `<TablePagination>`
- **Modals**: `<Modal>` dan `<AlertModal>`

### D. Wajib Menggunakan Toast Notification System (`src/lib/toast.ts`)
- **Dilarang `alert()` Native**: Dilarang keras menggunakan `window.alert()` atau `console.log()` untuk umpan balik pengguna.
- **Wajib Toast**: Seluruh notifikasi respon API (Sukses, Gagal, Peringatan, Informasi) **WAJIB 100% menggunakan `toast`**:
  ```typescript
  import { toast } from "@/lib/toast";

  toast.success("Data berhasil disimpan");
  toast.error(getErrorMessage(err));
  toast.warning("Total bobot harus 100%");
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

### A. Lapis 1: Global Bypass Role (`hasRole("Super Admin")`)
- Role **`Super Admin`** merupakan role administrator tingkat tertinggi.
- Pengguna dengan role `Super Admin` secara otomatis mendapatkan **bypass universal** pada seluruh pengecekan izin dan tombol aksi tanpa perlu mengecek kode permission individual.

### B. Lapis 2: Otorisasi Kode Izin Granular (`hasPermission("module:action")`)
- Pada saat bootstrap autentikasi (setelah pengguna login atau me-refresh halaman), `AuthContext` memanggil `GET /v1/system/roles` secara *lazy cached* untuk memetakan nama role pengguna ke daftar `permissionCodes`.
- Kode permission menggunakan format namespace berstruktur `[modul]:[aksi]` (contoh: `users:read`, `users:create`, `users:update`, `users:delete`, `rbac:manage`, `academic:update`).
- Fungsi `hasPermission("users:create")` akan memeriksa apakah kode permission tersebut terdapat dalam array `user.permissions`.

### C. Lapis 3: Otorisasi Kategori Peran (`hasRoleType("category")`)
- Digunakan untuk mengelompokkan logika antarmuka pengguna secara fleksibel tanpa terikat pada string nama role human-readable.
- Nilai `role_type` bersumber dari enum backend Laravel (`m_roles.role_type`):
  - **`admin`**: Administrator Sistem.
  - **`school`**: Personel Sekolah (Kepala Sekolah, Hubin, Kaprog, Wali Kelas, Pembimbing Sekolah).
  - **`company`**: Personel Industri (Admin Perusahaan, Pembimbing Lapangan/DUDI).
  - **`student`**: Siswa Magang.
  - **`guardian`**: Orang Tua / Wali Siswa.

### D. Komponen Deklaratif `PermissionGate`
Digunakan untuk menyembunyikan atau memperlihatkan bagian UI/tombol aksi secara bersih di dalam JSX:
```tsx
import PermissionGate from "@/components/auth/PermissionGate";

<PermissionGate permission="users:create" fallback={null}>
  <Button onClick={handleCreateUser}>Tambah Pengguna</Button>
</PermissionGate>

<PermissionGate roleType="school">
  <SchoolSpecificBadge />
</PermissionGate>
```

---

## 4. Pola Pemrograman & Arsitektur Kode Teknis

### A. Arsitektur Komunikasi API Axios & Silent Token Refresh (`src/lib/api.ts`)
- **Base Client**: Menggunakan Axios client yang terkonfigurasi dengan `withCredentials: true` untuk menangani cookie HTTP-Only Sanctum.
- **Silent Refresh Interceptor**: Jika request mengembalikan status HTTP `401 Unauthorized`, interceptor akan secara otomatis mencoba memperbarui token melalui cookie refresh sebelum mengulang kembali permintaan asli secara transparan tanpa mengganggu pengalaman pengguna.
- **Error Normalization**: Seluruh error HTTP 422 Unprocessable Entity dari Laravel diurai menggunakan helper `getErrorMessage(err)` yang memisahkan pesan validasi utama dan pesan rinci kolom.

### B. Pola Sub-Komponen Tabel Modular (`_components/XxxTableComponent.tsx`)
Setiap halaman modul daftar data mematuhi pemisahan tanggung jawab (*Separation of Concerns*):
1. **`page.tsx`**: Mengelola state pencarian (`searchTerm`), paginasi (`currentPage`, `perPage`), modal dialog, panggilan service API, dan merender `<TablePagination>`.
2. **`_components/XxxTableComponent.tsx`**: Merender markup `<Table>`, `<TableHeader>`, `<TableBody>`, ikon kustom, badge status, dan mengeksekusi callback handler (`onEdit`, `onDelete`, `onDetail`).

### C. Logika Form Builder & Validasi Otomatis Total Bobot 100%
Pada modul Template Penilaian (`school-assessment-templates` dan `company/assessment-templates`), pengguna menyusun kriteria penilaian secara dinamis.
- **Auto-Validation Rule**:
  ```typescript
  const totalWeight = criteria.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
  const isValidTotal = Math.abs(totalWeight - 100) < 0.01;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidTotal) {
      toast.error(`Total bobot aspek penilaian harus persis 100%. Total saat ini: ${totalWeight}%`);
      return;
    }
    // Lanjutkan simpan data ke API
  };
  ```

### D. Logika Canvas Tanda Tangan Master & Multipart Upload (`src/app/dashboard/settings/`)
- **Canvas Interactive Drawing**: Menggunakan HTML5 Canvas API untuk menangani event `onMouseDown`, `onMouseMove`, `onMouseUp`, `onTouchStart`, `onTouchMove`, dan `onTouchEnd` untuk menangkap rekaman tanda tangan digital secara presisi.
- **Multipart Upload**: Mengonversi hasil gambar canvas atau berkas yang diunggah pengguna menjadi objek `FormData` dengan header `Content-Type: multipart/form-data` untuk dikirimkan ke endpoint `POST /v1/auth/signature`.

---

## 5. Spesifikasi Teknis 9 Modul Terverifikasi (Done & Clear)

---

### 1. Modul Pengaturan Akun & Tanda Tangan (`/dashboard/settings`)

Modul untuk mengelola profil mandiri pengguna, perubahan kata sandi, serta pengunggahan tanda tangan master digital.

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `PUT` | `/v1/auth/profile` | `userService.updateProfile` | Memperbarui Nama Lengkap, Email, dan No HP |
| `POST` | `/v1/auth/change-password` | `userService.changePassword` | Memperbarui kata sandi pengguna saat ini |
| `GET` | `/v1/auth/signature` | `userService.getSignature` | Mengambil berkas tanda tangan master |
| `POST` | `/v1/auth/signature` | `userService.uploadSignature` | Mengunggah gambar tanda tangan master (FormData) |
| `DELETE` | `/v1/auth/signature` | `userService.deleteSignature` | Menghapus berkas tanda tangan master |

#### B. Rincian Teknis & UI Flow
- **Form Ubah Profil**: Input nama lengkap, email, dan nomor telepon dengan feedback toast seketika.
- **Form Ubah Sandi**: Memeriksa kesesuaian sandi baru dan konfirmasi sandi baru (minimal 8 karakter).
- **Tab Tanda Tangan Digital**:
  - Menyediakan 2 Mode: **Gambar di Canvas** (pen canvas interaktif) atau **Unggah Berkas Gambar** (PNG/SVG transparansi).
  - Gambar canvas diubah menjadi Blob image `image/png` sebelum dimasukkan ke dalam `FormData`.

---

### 2. Modul Manajemen Pengguna (`/dashboard/users`)

Modul terpusat untuk mengelola seluruh akun pengguna dalam sistem (Siswa, Staff Sekolah, Staff Industri, dan Orang Tua).

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/users` | `userService.getUsers` | Memuat daftar pengguna berpaginasi & terfilter |
| `POST` | `/v1/system/users` | `userService.createUser` | Membuat akun pengguna baru beserta profilnya |
| `GET` | `/v1/system/users/{id}` | `userService.getUserById` | Memuat rincian akun & profil relasi |
| `PUT` | `/v1/system/users/{id}` | `userService.updateUser` | Memperbarui data pengguna & profil |
| `DELETE` | `/v1/system/users/{id}` | `userService.deleteUser` | Menghapus akun pengguna (Soft Delete) |

#### B. Sub-Komponen & Interface Data
- **Sub-Komponen**: `<UsersTableComponent />` di `_components/UsersTableComponent.tsx` dan `<UserDetailModal />` di `_components/UserDetailModal.tsx`.
- **Form Dynamic Profiles (`/users/create` & `/users/[id]/edit`)**:
  - Pengguna memilih role terlebih dahulu. Berdasarkan `role.role_type`, form akan menampilkan input opsional spesifik:
    - **Tipe `student`**: Wajib mengisi NIS, Pilihan Kelas (`class_id`), dan Pilihan Orang Tua/Wali (`guardian_id`).
    - **Tipe `school`**: Wajib mengisi NIP.
    - **Tipe `company`**: Wajib mengisi Perusahaan Mitra (`company_id`), Cabang (`company_branch_id`), dan Jabatan Kerja.
  - **Rule Mutual Exclusion**: Menghambat pemilihan role yang kontradiktif secara real-time.

---

### 3. Modul Role & Permission Management (`/dashboard/rbac`)

Modul pengelolaan Role-Based Access Control (RBAC) dinamis untuk mengatur hak akses dan permission granular.

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/roles` | `systemService.getRoles` | Memuat daftar seluruh peran & ID permission |
| `POST` | `/v1/system/roles` | `systemService.createRole` | Membuat peran kustom baru |
| `GET` | `/v1/system/roles/{id}` | `systemService.getRoleById` | Memuat rincian peran & daftar izin aktif |
| `PUT` | `/v1/system/roles/{id}` | `systemService.updateRole` | Memperbarui peran & sync permission |
| `DELETE` | `/v1/system/roles/{id}` | `systemService.deleteRole` | Menghapus peran kustom |
| `GET` | `/v1/system/permissions` | `systemService.getPermissions` | Memuat daftar seluruh permission sistem |

#### B. Sub-Komponen & Interface Data
- **Sub-Komponen**: `<RbacCardComponent />` di `_components/RbacCardComponent.tsx` (tampilan Grid per peran) dan `<RbacTableComponent />`.
- **Form Checkbox Permission (`/rbac/create` & `/rbac/[id]`)**:
  - Daftar permission dikelompokkan secara rapi berdasarkan modul (misal: "Manajemen Pengguna", "Penempatan PKL", "Kuis & Feedback").
  - Fitur *Select All Per Module* untuk memudahkan pemilihan izin massal.

---

### 4. Modul Tahun Ajaran & Periode PKL (`/dashboard/academic-years`)

Modul pengelolaan kalender akademik sekolah dan gelombang/periode pelaksanaan PKL siswa.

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

#### B. Sub-Komponen & UI Flow
- **Sub-Komponen**: `<AcademicYearTable />` dan `<InternshipPeriodTable />` di `_components/AcademicYearsTables.tsx`.
- **Tabbed Interface**: Navigasi mulus antara Tab "Tahun Ajaran" dan Tab "Periode Gelombang PKL" dengan state terpisah.

---

### 5. Modul Jurusan & Rombel Kelas (`/dashboard/majors-classes`)

Modul pengelolaan Program Keahlian (Jurusan) dan Rombel Kelas siswa di SMK.

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/majors` | `academicService.getMajors` | Memuat daftar jurusan sekolah |
| `POST` | `/v1/school/majors` | `academicService.createMajor` | Membuat data jurusan baru |
| `PUT` | `/v1/school/majors/{id}` | `academicService.updateMajor` | Mengubah jurusan & Kaprog |
| `DELETE` | `/v1/school/majors/{id}` | `academicService.deleteMajor` | Menghapus data jurusan |
| `GET` | `/v1/school/classes` | `academicService.getClasses` | Memuat daftar rombel kelas |
| `POST` | `/v1/school/classes` | `academicService.createClass` | Membuat rombel kelas baru |
| `PUT` | `/v1/school/classes/{id}` | `academicService.updateClass` | Mengubah rombel kelas & Wali Kelas |
| `DELETE` | `/v1/school/classes/{id}` | `academicService.deleteClass` | Menghapus rombel kelas |
| `GET` | `/v1/school/classes/{id}` | `academicService.getClassById` | Memuat detail kelas & siswa anggota |

#### B. Sub-Komponen & UI Flow
- **Sub-Komponen**: `<MajorsTable />` dan `<ClassesTable />` di `_components/MajorsClassesTables.tsx`.
- **Detail Rombel Kelas (`/class/[id]`)**: Menampilkan ringkasan Wali Kelas, Jumlah Siswa, dan tabel anggota siswa dalam rombel.

---

### 6. Modul Template Penilaian Sidang Sekolah (`/dashboard/school-assessment-templates`)

Modul pembuatan instruksional instrumen rubrik penilaian untuk ujian/sidang laporan PKL oleh pihak sekolah.

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/assessment-templates` | `assessmentService.getSchoolTemplates` | Memuat daftar template rubrik sekolah |
| `POST` | `/v1/school/assessment-templates` | `assessmentService.createSchoolTemplate` | Membuat rubrik penilaian sidang baru |
| `GET` | `/v1/school/assessment-templates/{id}` | `assessmentService.getSchoolTemplateById` | Memuat rincian kriteria rubrik |
| `PUT` | `/v1/school/assessment-templates/{id}` | `assessmentService.updateSchoolTemplate` | Mengubah rubrik penilaian |
| `DELETE` | `/v1/school/assessment-templates/{id}` | `assessmentService.deleteSchoolTemplate` | Menghapus rubrik penilaian |

#### B. Sub-Komponen & Form Builder
- **Sub-Komponen**: `<SchoolTemplatesTableComponent />` di `_components/SchoolTemplatesTableComponent.tsx`.
- **Form Builder Rubrik (`/create` & `/[id]/edit`)**: Penambahan aspek kriteria dan validasi total akumulasi bobot persis 100%.

---

### 7. Modul Template Penilaian Industri DUDI (`/dashboard/company/assessment-templates`)

Modul pembuatan template evaluasi kinerja berkala siswa yang diisi oleh Pembimbing Lapangan/Mentor Perusahaan.

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/assessment-templates` | `assessmentService.getCompanyTemplates` | Memuat daftar template evaluasi industri |
| `POST` | `/v1/company/assessment-templates` | `assessmentService.createCompanyTemplate` | Membuat template evaluasi industri baru |
| `GET` | `/v1/company/assessment-templates/{id}` | `assessmentService.getCompanyTemplateById` | Memuat rincian aspek evaluasi DUDI |
| `PUT` | `/v1/company/assessment-templates/{id}` | `assessmentService.updateCompanyTemplate` | Mengubah template evaluasi |
| `DELETE` | `/v1/company/assessment-templates/{id}` | `assessmentService.deleteCompanyTemplate` | Menghapus template evaluasi |

#### B. Sub-Komponen & Form Builder
- **Sub-Komponen**: `<AssessmentTemplatesTableComponent />` di `_components/AssessmentTemplatesTableComponent.tsx`.
- **Form Builder Evaluasi DUDI**: Menentukan posisi pekerjaan (posisi trainee), aspek kinerja, dan validasi bobot 100%.

---

### 8. Modul Kuesioner Evaluasi Industri (`/dashboard/company/questionnaires`)

Modul pembuatan instrumen survei & kuesioner evaluasi yang diterbitkan oleh instansi perusahaan.

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/questionnaires` | `questionnaireService.getQuestionnaires` | Memuat daftar kuesioner industri |
| `POST` | `/v1/company/questionnaires` | `questionnaireService.createQuestionnaire` | Membuat kuesioner industri baru |
| `GET` | `/v1/company/questionnaires/{id}` | `questionnaireService.getQuestionnaireById` | Memuat detail kuesioner & pertanyaan |
| `PUT` | `/v1/company/questionnaires/{id}` | `questionnaireService.updateQuestionnaire` | Mengubah data kuesioner |
| `DELETE` | `/v1/company/questionnaires/{id}` | `questionnaireService.deleteQuestionnaire` | Menghapus kuesioner |

#### B. Form Builder Pertanyaan Dinamis
Mendukung 3 pilihan tipe pertanyaan:
1. **Rating Scale**: Skala angka 1 s/d 5.
2. **Multiple Choice**: Pilihan ganda dengan daftar opsi dinamis.
3. **Text / Essay**: Jawaban berbentuk teks narasi terbuka.

---

### 9. Modul Feedback & Kuesioner Sekolah (`/dashboard/feedbacks`)

Modul pengelolaan survei kepuasan & umpan balik berkala yang ditujukan untuk Siswa, Pembimbing Sekolah, maupun Pembimbing Lapangan DUDI.

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/feedbacks` | `feedbackService.getFeedbacks` | Memuat daftar kuesioner feedback |
| `POST` | `/v1/school/feedbacks` | `feedbackService.createFeedback` | Membuat kuesioner feedback baru |
| `GET` | `/v1/school/feedbacks/{id}` | `feedbackService.getFeedbackById` | Memuat rincian & metrik jawaban feedback |
| `PUT` | `/v1/school/feedbacks/{id}` | `feedbackService.updateFeedback` | Mengubah kuesioner feedback |
| `DELETE` | `/v1/school/feedbacks/{id}` | `feedbackService.deleteFeedback` | Menghapus kuesioner feedback |

#### B. Sub-Komponen & Halaman Pengisian
- **Sub-Komponen**: `<FeedbacksTableComponent />` di `_components/FeedbacksTableComponent.tsx`.
- **Form Fill Views (`/fill-supervisor` & `/fill-industry`)**: Menggunakan komponen penilai respons untuk merekam masukan pembimbing sekolah dan pembimbing industri secara langsung.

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
