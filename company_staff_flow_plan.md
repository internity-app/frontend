# Merombak Alur Tambah Staf Pembimbing Perusahaan

Alur pendaftaran staf pembimbing saat ini mengharuskan Admin membuat akun *User* terpisah terlebih dahulu sebelum dapat menautkannya sebagai Pembimbing Perusahaan. Kita akan merombak alur ini menjadi **Satu Pintu (Seamless Onboarding)**: Admin cukup mengisi satu form, dan sistem akan mengurus pembuatan akun, pemberian role, pembuatan profil, hingga penugasan cabang secara otomatis.

## User Review Required

> [!IMPORTANT]
> **Penghapusan Fitur "Pilih Akun yang Sudah Ada"**
> Dengan perubahan ini, fitur *dropdown* untuk memilih akun `user_id` yang sudah ada akan dihapus sepenuhnya dari form frontend. Semua penambahan Staf Perusahaan **wajib** membuat akun baru. Apakah Anda setuju dengan penghapusan fitur ini?

> [!WARNING]
> **Format Username & Password Default**
> Form frontend akan meminta input `username`, `email`, dan `password` untuk staf baru. Apakah ada format khusus yang diinginkan untuk password, atau dibebaskan kepada Admin yang mengisi form?

## Proposed Changes

Kita akan membagi perubahan ke dalam dua area: Backend (Logika API) dan Frontend (Form UI).

---

### Backend (API & Services)

#### [MODIFY] `backend/app/Http/Requests/StoreCompanySupervisorRequest.php`
- Menghapus validasi `user_id`.
- Menambahkan validasi wajib untuk data akun: `full_name`, `username`, `email`, dan `password`.
- Mengubah `company_branch_ids` menjadi `required|array` (harus memilih minimal 1 cabang).

#### [MODIFY] `backend/app/Services/CompanySupervisorService.php`
- Menginjeksi `UserRepositoryInterface` (atau memanggil Model User).
- Di dalam `DB::transaction(function() { ... })`:
  1. Melakukan `User::create(...)` menggunakan data dari form.
  2. Melakukan `$user->assignRole('Pembimbing Perusahaan')` (menggunakan Spatie Permission).
  3. Menggunakan ID dari *user* baru tersebut untuk membuat record di `m_company_supervisors` (`'user_id' => $user->id`).
  4. Menautkan *supervisor* tersebut ke cabang yang dipilih dengan `$supervisor->companyBranches()->sync(...)`.

#### [MODIFY] `backend/app/Http/Requests/UpdateCompanySupervisorRequest.php`
- Menambahkan opsionalitas untuk mengubah data *User* bawaan (seperti `full_name`, `email`, `password` jika diubah).

---

### Frontend (UI & Schemas)

#### [MODIFY] `frontend-jurnalpkl/src/schemas/company.schema.ts`
- Merombak `createCompanyStaffSchema` untuk menghapus `user_id`.
- Menambahkan field `full_name`, `username`, `email`, `password`.
- Memastikan `company_branch_ids` tervalidasi minimal 1 cabang.

#### [MODIFY] `frontend-jurnalpkl/src/app/dashboard/company/staffs/create/page.tsx`
- Mengganti komponen *Select/Dropdown* User menjadi input *Text* biasa untuk `full_name`, `username`, `email`, dan `password`.
- Memastikan elemen *Checkbox/Multi-select* untuk memilih `Company Branch` (Cabang) tervisualisasi dengan jelas.

#### [MODIFY] `frontend-jurnalpkl/src/app/dashboard/company/staffs/[id]/edit/page.tsx`
- Menyesuaikan form *Edit* agar bisa mengubah nama, email, dan mengatur ulang cabang yang ditugaskan (*Branches Pivot*).

## Verification Plan

### Manual Verification
1. **Login sebagai Hubin / Admin Sekolah**.
2. Masuk ke halaman **Kelola Perusahaan -> Staf**.
3. Klik tombol **Tambah Staf**.
4. Isi form lengkap (Nama, Username, Email, Password, Jabatan, dan pilih 2 Cabang).
5. Klik **Simpan**.
6. Verifikasi bahwa data berhasil masuk ke tabel staf.
7. Coba **Login** menggunakan `username` dan `password` staf yang baru saja dibuat.
8. Verifikasi bahwa Staf Perusahaan berhasil login dan hanya melihat jadwal dari cabang yang ditugaskan kepadanya.
