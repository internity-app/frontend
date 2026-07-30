# 📊 Data Scope per Role — Backend API

> Dokumen ini mendefinisikan aturan isolasi data (Data Scoping) berdasarkan hierarki role pengguna yang sedang login.
> Dianalisa dari: `routes/api.php`, semua Controller, Repository, dan `RolePermissionSeeder.php`.
>
> **Terakhir diperbarui:** 2026-07-29

---

## 🏗️ Struktur Role & Entitas

| Role | RoleType | Scope Identifier |
|---|---|---|
| Super Admin | `ADMIN` | Full access — tidak perlu scope |
| Kepala Sekolah | `SCHOOL` | Full read — tidak perlu scope |
| Hubin | `SCHOOL` | Full CRUD — tidak perlu scope |
| **Kaprog/Kaprodi** | `SCHOOL` | `schoolSupervisor->majors` (pivot `supervisor_major`) |
| **Wali Kelas** | `SCHOOL` | `schoolSupervisor->homeroomClass->id` |
| **Pembimbing Sekolah** | `SCHOOL` | `schoolSupervisor->id` → filter `school_supervisor_id` |
| **Admin Perusahaan** | `COMPANY` | `companySupervisor->company_id` |
| **Pembimbing Perusahaan** | `COMPANY` | `companySupervisor->company_id` |
| Orang Tua | `GUARDIAN` | `guardian->student_id` (scope ke 1 siswa) |
| Siswa | `STUDENT` | `student->id` (scope ke diri sendiri) |

> **Catatan Kaprog**: Menggunakan model `SchoolSupervisor` (bukan model tersendiri). Relasi ke jurusan via tabel pivot `supervisor_major`. Method `getAssociatedMajorIds()` tersedia di `EloquentSchoolSupervisorRepository`.

---

## 📋 Daftar Lengkap Endpoint & Status Data Scope

### 🔵 A — Rekap & Laporan (Reports)

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| A1 | `GET /v1/school/reports/attendances` | `AttendanceReportController@index` | ⚠️ Sebagian | Pembimbing Sekolah ✅, Wali Kelas ✅, Company ✅ | **Kaprog** belum auto-inject `major_id` dari `supervisor->majors` |
| A2 | `GET /v1/school/reports/daily-reports` | `School\Report\DailyReportController@index` | ⚠️ Sebagian | Pembimbing Sekolah ✅, Wali Kelas ✅, Company ✅ | **Kaprog** belum auto-inject `major_id` dari `supervisor->majors` |
| A3 | `GET /v1/company/reports/attendances` | `CompanyReportController@attendanceReport` | ✅ Lengkap | Auto-inject `company_id` dari `companySupervisor` | — |
| A4 | `GET /v1/company/reports/daily-reports` | `CompanyReportController@dailyReport` | ✅ Lengkap | Auto-inject `company_id` dari `companySupervisor` | — |
| A5 | `GET /v1/school/reports/assessments` | `AssessmentReportController@report` | ❌ Belum Ada | Hanya cek permission `sidang-assessments:read` | Semua role dengan permission bisa lihat data semua siswa |

---

### 🔵 B — Penempatan (Placements)

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| B1 | `GET /v1/school/placements` | `PlacementController@index` | ❌ Belum Ada | Filter tersedia tapi tidak ada auto-inject dari user login | Semua role perlu auto-scope (Wali Kelas, Kaprog, Pembimbing, Company) |
| B2 | `GET /v1/company/allocations` | `MentorAllocationController@index` | ✅ Lengkap | Auto-inject `company_id` dari `companySupervisor` | — |

---

### 🔵 C — Kehadiran, Jurnal, Izin, Persetujuan Mingguan (Student Level)

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| C1 | `GET /v1/student/attendance` | `AttendanceController@index` | ❌ Sebagian | Siswa ✅ (lock ke `student_id`) | **Pembimbing Sekolah, Wali Kelas, Kaprog, Company** tidak ada auto-scope |
| C2 | `GET /v1/student/daily-reports` | `Student\DailyReportController@index` | ❌ Sebagian | Siswa ✅ (lock ke `student_id`) | **Pembimbing Sekolah, Wali Kelas, Kaprog, Company** tidak ada auto-scope |
| C3 | `GET /v1/student/leaves` | `LeaveController@index` | ❌ Sebagian | Siswa ✅ (lock ke `student_id`) | **Pembimbing Sekolah, Wali Kelas, Kaprog, Company** tidak ada auto-scope |
| C4 | `GET /v1/student/weekly-approvals` | `WeeklyApprovalController@index` | ❌ Sebagian | Siswa ✅ (jika tidak punya `weekly-approvals:read`) | **Pembimbing Sekolah, Wali Kelas, Company** tidak ada auto-scope |

---

### 🔵 D — Penilaian (Assessments)

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| D1 | `GET /v1/school/assessments` | `School\AssessmentController@index` | ❌ Belum Ada | Repository mendukung `school_supervisor_id` tapi Controller tidak inject | Pembimbing Sekolah, Wali Kelas, Kaprog perlu auto-scope |
| D2 | `GET /v1/company/assessments` | `Company\AssessmentController@index` | ❌ Belum Ada | Repository mendukung `company_id` tapi Controller tidak inject | Admin/Pembimbing Perusahaan perlu auto-inject `company_id` |

---

### 🔵 E — Template Penilaian

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| E1 | `GET /v1/school/assessment-templates` | `School\AssessmentTemplateController@index` | ✅ Cukup | Filter `major_id` tersedia — bersifat global sekolah/jurusan | Tidak perlu isolasi ketat untuk template sekolah |
| E2 | `GET /v1/company/assessment-templates` | `Company\AssessmentTemplateController@index` | ❌ Belum Ada | Repository mendukung `company_id` filter tapi Controller tidak inject | Admin/Pembimbing Perusahaan harus lihat template perusahaannya saja |

---

### 🔵 F — Kuesioner

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| F1 | `GET /v1/company/questionnaires` | `Company\QuestionnaireController@index` | ✅ Lengkap | Auto-inject `company_id` dari `companySupervisor` jika role COMPANY | — |

---

### 🔵 G — Sertifikat

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| G1 | `GET /v1/school/certificates` | `SchoolCertificateController@index` | ✅ Lengkap | Pembimbing Sekolah + Wali Kelas via supervisor/homeroom, Admin full | — |
| G2 | `GET /v1/company/certificates` | `CompanyCertificateController@index` | ✅ Lengkap | Auto-scope `company_id` dari `companySupervisor` | — |
| G3 | `GET /v1/student/certificates` | `StudentCertificateController@index` | ✅ Lengkap | Auto-scope ke `student_id` siswa yang login | — |

---

### 🔵 H — Follow Up / Catatan Pembinaan

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| H1 | `GET /v1/school/follow-ups` | `FollowUpController@index` | ⚠️ Sebagian | Pembimbing Sekolah + Wali Kelas ✅ | **Kaprog** belum auto-inject `major_id` dari `supervisor->majors` |

---

### 🔵 I — Siswa & Master Data

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| I1 | `GET /v1/school/students` | `StudentController@index` | ❌ Belum Ada | Filter `class_id`, `search`, `status` tersedia tapi tidak ada auto-scope | Wali Kelas → kelasnya saja; Kaprog → jurusannya saja |
| I2 | `GET /v1/school/supervisors` | `SupervisorController@index` | ✅ Cukup | Data master guru — wajar global | — |
| I3 | `GET /v1/school/companies` | `CompanyController@index` | ✅ Cukup | Data master perusahaan — wajar global | — |
| I4 | `GET /v1/school/classes` | `ClassController@index` | ✅ Cukup | Data master kelas — wajar global | — |
| I5 | `GET /v1/school/majors` | `MajorController@index` | ✅ Cukup | Data master jurusan — wajar global | — |

---

### 🔵 J — Dokumentasi

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| J1 | `GET /v1/student/documentations` | `DocumentationController@index` | ⚠️ Sebagian | Repository mendukung semua filter | **Pembimbing Sekolah, Wali Kelas, Company**: tidak ada auto-scope di Controller |

---

### 🔵 K — Dashboard

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| K1 | `GET /v1/dashboard` | `DashboardController@index` | ✅ Lengkap | Meneruskan `$user` ke DashboardService — sudah di-scope per role | — |

---

### 🔵 L — Feedback Response

| # | Endpoint | Controller@Method | Status | Scope Ada | Scope Kurang |
|---|---|---|---|---|---|
| L1 | `GET /v1/school/feedback-responses` | `School\FeedbackResponseController@index` | ✅ Cukup | Filter `TargetRole::SCHOOL_SUPERVISOR` — form aktif | — |
| L2 | `GET /v1/company/feedback-responses` | `Company\FeedbackResponseController@index` | ✅ Cukup | Filter `TargetRole::COMPANY_SUPERVISOR` | — |

---

## 🎯 Rekap Status

### ✅ Sudah Aman (16 endpoint)
`A3`, `A4`, `B2`, `E1`, `F1`, `G1`, `G2`, `G3`, `I2`, `I3`, `I4`, `I5`, `K1`, `L1`, `L2`

### ❌ Perlu Fix (11 endpoint)

| Prioritas | Endpoint | File yang Diubah | Jenis Fix |
|---|---|---|---|
| 🔴 Kritis | `GET /v1/school/placements` (B1) | `PlacementController@index` | Auto-inject scope berdasarkan role |
| 🔴 Kritis | `GET /v1/student/attendance` (C1) | `AttendanceController@index` | Auto-inject scope untuk non-siswa |
| 🔴 Kritis | `GET /v1/student/daily-reports` (C2) | `Student\DailyReportController@index` | Auto-inject scope untuk non-siswa |
| 🔴 Kritis | `GET /v1/student/leaves` (C3) | `LeaveController@index` | Auto-inject scope untuk non-siswa |
| 🔴 Kritis | `GET /v1/student/weekly-approvals` (C4) | `WeeklyApprovalController@index` | Auto-inject scope untuk Pembimbing/Company |
| 🔴 Kritis | `GET /v1/company/assessments` (D2) | `Company\AssessmentController@index` | Auto-inject `company_id` dari user |
| 🔴 Kritis | `GET /v1/company/assessment-templates` (E2) | `Company\AssessmentTemplateController@index` | Auto-inject `company_id` dari user |
| 🟠 Sedang | `GET /v1/school/assessments` (D1) | `School\AssessmentController@index` | Inject `school_supervisor_id` dari user |
| 🟠 Sedang | `GET /v1/school/reports/assessments` (A5) | `AssessmentReportController@report` | Inject scope isolasi per role |
| 🟠 Sedang | `GET /v1/school/students` (I1) | `StudentController@index` | Auto-filter by kelas/jurusan |
| 🟡 Rendah | `GET /v1/student/documentations` (J1) | `DocumentationController@index` | Inject scope untuk Pembimbing/Company |

### ⚠️ Sebagian / Kaprog Belum Tercover (3 endpoint)

| Endpoint | Masalah |
|---|---|
| `GET /v1/school/reports/attendances` (A1) | Kaprog belum auto-inject `major_id` |
| `GET /v1/school/reports/daily-reports` (A2) | Kaprog belum auto-inject `major_id` |
| `GET /v1/school/follow-ups` (H1) | Kaprog belum auto-inject `major_id` |

> **Deteksi Kaprog**: `$user->schoolSupervisor->majors->isNotEmpty()` → berarti user adalah Kaprog. Gunakan `getAssociatedMajorIds()` dari `EloquentSchoolSupervisorRepository`.

---

## 🔧 Pola Fix Standar

### Pola untuk endpoint domain sekolah (SCHOOL role):

```php
$user = $request->user();
$schoolSupervisor = $user->schoolSupervisor;
$hasFullAccess = $user->hasRoleType(RoleType::ADMIN->value)
    || $user->hasRole('Kepala Sekolah')
    || $user->hasRole('Hubin');

if (!$hasFullAccess && $schoolSupervisor) {
    $majorIds = $schoolSupervisor->majors->pluck('id')->toArray();

    if (!empty($majorIds)) {
        // Kaprog — scope ke jurusannya
        $filters['major_id'] = $majorIds[0]; // atau support array major_ids
    } elseif ($schoolSupervisor->homeroomClass) {
        // Wali Kelas — scope ke kelasnya
        $filters['class_id'] = $schoolSupervisor->homeroomClass->id;
    } else {
        // Pembimbing Sekolah — scope ke siswa bimbingannya
        $filters['school_supervisor_id'] = $schoolSupervisor->id;
    }
}
```

### Pola untuk endpoint domain perusahaan (COMPANY role):

```php
if ($user->hasRoleType(RoleType::COMPANY->value)) {
    $filters['company_id'] = $user->companySupervisor?->company_id;
}
```

### Pola kombinasi (endpoint yang diakses kedua domain):

```php
$user = $request->user();

if ($user->hasRoleType(RoleType::COMPANY->value)) {
    $filters['company_id'] = $user->companySupervisor?->company_id;
} elseif ($user->hasRoleType(RoleType::STUDENT->value)) {
    $filters['student_id'] = $user->student?->id;
} else {
    $schoolSupervisor = $user->schoolSupervisor;
    $hasFullAccess = $user->hasRoleType(RoleType::ADMIN->value)
        || $user->hasRole('Kepala Sekolah')
        || $user->hasRole('Hubin');

    if (!$hasFullAccess && $schoolSupervisor) {
        $majorIds = $schoolSupervisor->majors->pluck('id')->toArray();
        if (!empty($majorIds)) {
            $filters['major_id'] = $majorIds[0];
        } elseif ($schoolSupervisor->homeroomClass) {
            $filters['class_id'] = $schoolSupervisor->homeroomClass->id;
        } else {
            $filters['school_supervisor_id'] = $schoolSupervisor->id;
        }
    }
}
```
