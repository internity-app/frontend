# Dokumentasi Teknis Portal Web Internity (Frontend Next.js 16)

Dokumen ini mendefinisikan panduan arsitektur komprehensif, standar gaya pengkodean, sistem keamanan RBAC 3-Lapis (`hasRole`, `hasPermission`, `hasRoleType`), arsitektur komponen UI modular, spesifikasi teknis API, serta **ALUR KERJA & PROSES BISNIS LENGKAP** untuk 21 modul utama yang **100% Selesai & Terverifikasi (Done & Clear)** pada aplikasi web **Internity - Jurnal PKL**.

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
│   │   │   ├── feedbacks/         # Kuesioner Feedback & Survei Kepuasan (/dashboard/feedbacks)
│   │   │   ├── placements/        # Penempatan & Plotting Siswa Magang PKL (/dashboard/placements)
│   │   │   ├── follow-ups/        # Catatan Pembinaan & Tindak Lanjut (/dashboard/follow-ups)
│   │   │   ├── announcements/     # Pengumuman & Informasi Lowongan PKL (/dashboard/announcements)
│   │   │   ├── assessments/
│   │   │   │   └── defense/       # Penilaian Sidang & Ujian Laporan PKL (/dashboard/assessments/defense)
│   │   │   └── audit-logs/        # Pemantauan Jejak & Log Aktivitas Sistem (/dashboard/audit-logs)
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
- **Dilarang Duplicate Paginasi**: Seluruh dropdown select `per_page` di atas filter header **WAJIB DIHAPUS** karena paginasi terpusat dan ukuran item per halaman diatur penuh pada komponen `<TablePagination>` di bawah tabel.

### C. Wajib Menggunakan Centralized UI Component System (`src/components/ui/`)
Seluruh antarmuka **DILARANG KERAS menggunakan elemen HTML bawaan polos** (seperti `<button>`, `<input>`, `<select>`, atau `<table>` tanpa wrapper) untuk menjaga estetika visual premium. Wajib menggunakan:
- **Button**: `<Button variant="solid" | "outline" | "danger" | "ghost" size="sm" | "md">`
- **Form Controls**: `<Input>`, `<Select>`, `<SearchInput>`
- **Layout Headers & Cards**: `<PageHeader>`, `<SubpageHeader>`, `<StatCard>`, `<Badge>`
- **Tables & Pagination**: `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>`, dan `<TablePagination>`
- **Modals**: `<Modal>` dan `<AlertModal>`
- **Form Container Width**: Seluruh form input (`create` & `edit`) menggunakan kontainer ber-lebar **100% (`w-full`)**.

### D. Wajib Menggunakan Sub-Komponen Tabel Modular (`_components/XxxTableComponent.tsx`)
Setiap modul yang memiliki sub-komponen tabel di folder `_components/` **WAJIB 100% Menggunakan Sub-Komponen Tersebut**, dipadukan dengan komponen `<TablePagination>` di bagian bawah.

### E. Wajib Menggunakan PermissionGate untuk Akses Halaman, Tombol Aksi, & Form (`src/components/auth/PermissionGate.tsx`)
Setiap halaman modul (`page.tsx`), sub-halaman (`create/page.tsx`, `edit/page.tsx`, `view/page.tsx`), serta **seluruh tombol aksi** (seperti tombol *Buat Baru*, tombol *Edit*, tombol *Hapus*, dan tombol *Submit/Simpan*) **WAJIB 100% dibungkus menggunakan `<PermissionGate>`** atau diperiksa wewenangnya dengan `hasPermission()` / `hasRole()`:
- **Proteksi Halaman**: Bungkus seluruh kontainer root halaman dengan `<PermissionGate canAccess={canRead}>` atau permission terkait.
- **Proteksi Tombol Aksi Header**: Tombol *Buat Baru* wajib dibungkus `<PermissionGate canAccess={canCreate}>`.
- **Proteksi Tombol Aksi Tabel/Card**: Tombol *Edit* dibungkus `<PermissionGate canAccess={canUpdate}>` dan tombol *Hapus* dibungkus `<PermissionGate canAccess={canDelete}>`.
- **Proteksi Tombol Form Submit**: Tombol *Simpan / Submit* pada halaman `create` dan `edit` wajib dibungkus `<PermissionGate canAccess={canCreate}>` / `<PermissionGate canAccess={canUpdate}>`.

### F. Wajib Menggunakan Toast Notification System (`src/lib/toast.ts`)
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

## 5. Spesifikasi Teknis & Alur Lengkap 21 Modul Terverifikasi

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

---

### 11. Modul Profil Perusahaan DUDI (`/dashboard/company/profile`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/company/profile` | `companyService.getSchoolCompanyById` | Memuat profil perusahaan user aktif |
| `PUT` | `/v1/company/profile` | `companyService.updateSchoolCompany` | Memperbarui identitas & kontak perusahaan |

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

### 17. Modul Penempatan & Plotting Siswa PKL (`/dashboard/placements`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/internship-placements` | `placementService.getPlacements` | Memuat daftar penempatan siswa magang PKL |
| `POST` | `/v1/school/internship-placements` | `placementService.createPlacement` | Memetakan penempatan siswa ke DUDI |
| `GET` | `/v1/school/internship-placements/{id}` | `placementService.getPlacementById` | Memuat rincian penempatan & data siswa |
| `PUT` | `/v1/school/internship-placements/{id}` | `placementService.updatePlacement` | Mengubah data penempatan magang |
| `DELETE` | `/v1/school/internship-placements/{id}` | `placementService.deletePlacement` | Menghapus data penempatan magang |

#### B. Alur Kerja & Penyempurnaan Form (Step-by-Step Code Flow)
1. **Form Penempatan Sekolah (`/placements/create` & `/[id]/edit`)**:
   - Pihak sekolah hanya perlu memetakan **Siswa PKL**, **Periode PKL**, **Tipe Penempatan** (Industri/Mandiri), **Perusahaan Mitra (DUDI)**, **Guru Pembimbing Sekolah**, dan **Template Penilaian Sidang Sekolah**.
   - **Pembersihan Pembimbing Lapangan**: Field Pembimbing Perusahaan Lapangan (DUDI) **dihapus sepenuhnya** dari form sekolah karena penunjukan pembimbing lapangan DUDI akan ditentukan langsung oleh pihak Perusahaan Mitra.
2. **Aturan Presisi Guru Pembimbing Sekolah & Modal Tugaskan Role**:
   - Dropdown utama **Guru Pembimbing Sekolah** hanya menampilkan user yang telah memiliki role **"Pembimbing Sekolah"**.
   - Pada modal **"Tugaskan Role Pembimbing Sekolah"**, dropdown user secara ketat menyajikan pilihan pengguna ber-`role_type: 'school'` yang **belum memiliki role Pembimbing Sekolah**.
   - Saat role ditugaskan, `userService.updateUser` dipanggil dan user tersebut langsung secara otomatis terpilih di form utama.

---

### 18. Modul Catatan Pembinaan & Tindak Lanjut (`/dashboard/follow-ups`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/follow-ups` | `systemService.getFollowUps` | Memuat daftar catatan pembinaan siswa |
| `POST` | `/v1/school/follow-ups` | `systemService.createFollowUp` | Membuat catatan pembinaan & bimbingan baru |
| `GET` | `/v1/school/follow-ups/{id}` | `systemService.getFollowUpById` | Memuat detail catatan pembinaan |
| `PUT` | `/v1/school/follow-ups/{id}` | `systemService.updateFollowUp` | Mengubah data pembinaan & status tindak lanjut |
| `DELETE` | `/v1/school/follow-ups/{id}` | `systemService.deleteFollowUp` | Menghapus catatan pembinaan |

#### B. Alur Kerja & Desain Responsif 100% Width (Step-by-Step Flow)
1. **Peningkatan Tata Letak (100% Width)**:
   - Form pembuatan (`/follow-ups/create`) dan perbaikan (`/follow-ups/[id]/edit`) menggunakan lebar penuh **`w-full`** untuk visualisasi yang luas dan nyaman.
2. **Penyelarasan Search & Select Filters**:
   - Filter pencarian dan dropdown Kategori/Status pada halaman daftar diletakkan dalam baris fleksibel (`flex-col md:flex-row gap-3 items-center justify-between`) yang selaras dan teratur.

---

### 19. Modul Pengumuman & Lowongan PKL (`/dashboard/announcements`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/announcements` | `systemService.getAnnouncements` | Memuat daftar pengumuman & lowongan |
| `POST` | `/v1/system/announcements` | `systemService.createAnnouncement` | Membuat pengumuman / info lowongan baru |
| `GET` | `/v1/system/announcements/{id}` | `systemService.getAnnouncementById` | Memuat rincian pengumuman lengkap |
| `PUT` | `/v1/system/announcements/{id}` | `systemService.updateAnnouncement` | Memperbarui isi pengumuman |
| `DELETE` | `/v1/system/announcements/{id}` | `systemService.deleteAnnouncement` | Menghapus pengumuman |

---

### 20. Modul Penilaian Sidang & Ujian Laporan PKL (`/dashboard/assessments/defense`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/school/assessments/defense` | `assessmentService.getSchoolAssessments` | Memuat riwayat nilai sidang siswa |
| `POST` | `/v1/school/assessments/defense` | `assessmentService.submitSchoolAssessment` | Menyimpan input nilai sidang siswa |

---

### 21. Modul Pemantauan Jejak & Log Aktivitas Sistem (`/dashboard/audit-logs`)

#### A. Integrasi API Endpoints
| HTTP Method | API Endpoint Path | Handler Service | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/system/audit-logs` | `systemService.getAuditLogs` | Memuat Jejak Audit (Audit Logs) CRUD |
| `GET` | `/v1/system/login-histories` | `systemService.getLoginHistories` | Memuat Riwayat Login Pengguna |

#### B. Alur Kerja & Refactoring Filter Header (Step-by-Step Flow)
1. **Penyelarasan Layout Search & Select**:
   - Card pencarian dan filter aksi dibuat menggunakan `flex-col md:flex-row gap-3 items-center justify-between` agar rapi dan simetris di berbagai ukuran layar.
2. **Pembersihan Duplicate `per_page` Select**:
   - Dropdown select `per_page` di filter header atas **dihapus sepenuhnya** karena paginasi terpusat dan per-page selector diatur penuh pada komponen `<TablePagination>` di bawah tabel.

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
