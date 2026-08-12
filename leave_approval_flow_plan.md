# Implementasi Fitur Persetujuan Izin & Dispensasi Siswa (Frontend)

Sesuai permintaan Anda, kita akan membangun antarmuka (UI) di Frontend Web untuk fitur Persetujuan Izin & Dispensasi Siswa (*Leave Verification*). Fitur ini ditujukan bagi **Pembimbing Sekolah** dan **Pembimbing Perusahaan** agar mereka dapat menyetujui atau menolak pengajuan izin sakit/dispensasi dari siswa yang dikirimkan melalui aplikasi *mobile*.

Penting dicatat: **Kita tidak akan mengubah kode backend sama sekali**. Kita akan sepenuhnya menggunakan API dan Permission yang sudah disediakan oleh backend saat ini.

## User Review Required

> [!IMPORTANT]
> **Tata Letak Menu Utama**
> Rencananya saya akan menempatkan halaman ini di menu *dashboard* masing-masing role:
> 1. Role Sekolah: `/dashboard/school/leaves`
> 2. Role Perusahaan: `/dashboard/company/leaves`
> 
> Apakah URL ini sudah sesuai dengan preferensi struktur direktori Anda?

> [!NOTE]
> **Otomatisasi Absensi oleh Backend**
> Sesuai dengan logika backend yang sudah ada (`LeaveService::verifyLeave`), jika Pembimbing Sekolah **DAN** Pembimbing Perusahaan sama-sama memberikan status `Approved`, maka backend akan secara otomatis membuatkan *record* absensi berstatus **Absent** (dengan keterangan sakit/izin) pada tanggal-tanggal tersebut. Frontend hanya perlu mengirimkan payload status `Approved` atau `Rejected`.

## Proposed Changes

### 1. Types & Interfaces
#### [MODIFY] `frontend-jurnalpkl/src/types/index.ts`
Menambahkan definisi tipe data (TypeScript) untuk Izin:
- `Leave` (id, leave_type, start_date, end_date, reason, attachment_url, school_approval_status, company_approval_status, dll).
- `VerificationStatus` enum ('Pending', 'Approved', 'Rejected').

### 2. API & Hooks (Komunikasi Backend)
#### [NEW] `frontend-jurnalpkl/src/hooks/queries/useLeaveQueries.ts`
- Membuat custom hook `useLeavesQuery` yang akan memanggil endpoint `GET /api/v1/student/leaves`. API ini sudah otomatis memfilter data berdasarkan *role* yang login (hanya melihat izin siswanya saja).

#### [NEW] `frontend-jurnalpkl/src/hooks/mutations/useLeaveMutations.ts`
- Membuat custom hook `useVerifyLeaveMutation` yang akan memanggil endpoint `POST /api/v1/student/leaves/{id}/verify` dengan *payload* `{ status: 'Approved' | 'Rejected' }`.

### 3. Komponen UI Global (Shared)
#### [NEW] `frontend-jurnalpkl/src/app/dashboard/_components/leaves/LeavesTableComponent.tsx`
- Komponen tabel yang dapat digunakan ulang baik oleh Sekolah maupun Perusahaan.
- Menampilkan kolom: Nama Siswa, Penempatan, Tanggal Mulai-Selesai, Alasan, Bukti Lampiran (bisa diklik/diunduh), dan Status Persetujuan (Sekolah & Perusahaan).
- Menyediakan tombol aksi **"Setujui/Tolak"** yang akan memunculkan *Modal Konfirmasi*.

### 4. Halaman Dashboard (Pages)
#### [NEW] `frontend-jurnalpkl/src/app/dashboard/school/leaves/page.tsx`
- Halaman Manajemen Izin untuk **Role Sekolah** (Hubin / Pembimbing Sekolah).
- Dibungkus dengan `<PermissionGate canAccess={hasPermission('leaves:read')}>`.
- Menampilkan `LeavesTableComponent`.

#### [NEW] `frontend-jurnalpkl/src/app/dashboard/company/leaves/page.tsx`
- Halaman Manajemen Izin untuk **Role Perusahaan** (Admin Perusahaan / Pembimbing Perusahaan).
- Dibungkus dengan logika proteksi profil perusahaan (seperti fitur *empty state* "Profil Perusahaan Belum Terhubung" yang baru saja kita buat).
- Dibungkus dengan `<PermissionGate canAccess={hasPermission('leaves:read')}>`.
- Menampilkan `LeavesTableComponent`.

## Verification Plan

### Automated Tests
- Menjalankan *linter* (ESLint/TypeScript) untuk memastikan tidak ada *type errors* pada *types* dan *hooks* yang baru dibuat.

### Manual Verification
1. **Login sebagai Pembimbing Perusahaan / Pembimbing Sekolah**.
2. Masuk ke menu baru **Persetujuan Izin Siswa**.
3. Pastikan tabel merender daftar pengajuan izin (jika ada data).
4. Klik tombol aksi **Verifikasi** pada salah satu baris pengajuan.
5. Pilih aksi **Setujui (Approve)** di dalam modal konfirmasi.
6. Memastikan notifikasi (Toast) "Berhasil" muncul dan status di tabel otomatis berubah menjadi `Approved` tanpa perlu me-*refresh* halaman (berkat *React Query Invalidation*).
