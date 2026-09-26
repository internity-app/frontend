# AGENTS.md

Panduan wajib bagi AI agent (Claude, Codex, Copilot, dll) saat mengerjakan proyek ini.

Role of This Directory

The frontend/ directory contains the frontend application.

The frontend should be tested against the backend configuration defined in:

frontend/.env.local
API Configuration

Before testing API-related functionality:

Inspect frontend/.env.local.
Identify the configured API base URL.
Use the configured backend endpoint for frontend testing.

The deployed backend API is:

https://api.internity.id

Do not invent or hardcode a different API base URL when the configuration already exists.

Backend Reference

The local:

backend/

directory is source code/reference only.

Use it when you need to understand:

available endpoints
request format
response format
authentication
validation
backend behavior

Do not assume the local backend is the runtime backend used by the frontend.

API Testing

When independently testing API endpoints with curl or another HTTP client, use:

https://api.internity.id

Example:

curl https://api.internity.id/api/...

Do not use a local backend such as:

http://localhost:8000

unless explicitly instructed.

Frontend Testing Workflow

For API-dependent frontend features:

Inspect the frontend implementation.
Check frontend/.env.local.
Confirm the API base URL.
Inspect backend/ if endpoint behavior needs clarification.
Test the actual deployed API.
Test the frontend against the configured backend.
Verify the frontend behavior using the real API response.
Debugging API Issues

If the frontend receives an unexpected API response:

Check the frontend request.
Check the API configuration in .env.local.
Inspect the corresponding backend source code.
Test the endpoint directly against:
https://api.internity.id
Determine whether the issue originates from:
frontend request construction
authentication
deployed API behavior
response handling
frontend state/UI logic

Do not immediately modify the frontend or backend without identifying which layer is responsible.

Important Restrictions
Do not switch API requests to localhost merely for convenience.
Do not assume local backend behavior equals deployed backend behavior.
Do not claim an API issue is fixed based only on local backend testing.
Do not modify unrelated frontend code.
Do not hardcode API URLs if the project already provides them through environment configuration.
Testing Principle

The goal of frontend testing is to verify the frontend against the actual backend environment, not a separately running local backend.

Use:

backend/
    ↓
source-code reference

frontend/.env.local
    ↓
frontend environment configuration

https://api.internity.id
    ↓
actual deployed API for testing

## 1. Pengeditan File — Manual, Satu per Satu

- Setiap perubahan pada file **wajib dilakukan secara manual**, file demi file.
- **Dilarang** menggunakan Node.js script, shell script, `sed`, `awk`, command-line tool, atau bentuk otomasi lain untuk mengubah isi file.
- **Dilarang** melakukan perubahan massal (bulk edit) yang menyentuh banyak file sekaligus dalam satu operasi.
- Gunakan tool edit file langsung (mis. `str_replace` / editor) pada satu file, review hasilnya, baru lanjut ke file berikutnya.

## 2. Lint & Build — Wajib 0 Error, 0 Warning

- Setiap kali pekerjaan (fitur/perbaikan) dianggap selesai, **wajib** menjalankan `npm run lint` lalu `npm run build`. **Gunakan `npm run lint`, BUKAN `npx eslint` langsung.**
- Cek secara menyeluruh mencakup semua layer yang tersentuh: dashboard, types, service, mutations, query, react hook form (schema/form), dan bagian lain yang relevan — jangan hanya cek file yang baru diubah.
  ```bash
  npm run lint
  npm run build
  ```
- Kedua perintah **harus menghasilkan 0 error dan 0 warning** sebelum pekerjaan dinyatakan selesai.
- Jika masih ada error/warning, perbaiki terlebih dahulu sebelum melanjutkan atau melaporkan tugas selesai.
- Kerjakan **satu per satu, jangan memakai command/script otomatis** (lihat aturan #1) — termasuk saat memperbaiki hasil lint/build.
- Modul referensi pola yang sudah benar/seragam: **`academic-year`** dan **`major-classes`**. Gunakan keduanya sebagai contoh saat mengaudit/menyeragamkan modul lain.

## 3. Konteks Proyek

- Next.js 16 App Router, TypeScript strict, TanStack React Query, Zustand, React Hook Form + Zod, Tailwind dengan CSS variable `@theme` di `globals.css`.
- Struktur modul dashboard: `src/app/dashboard/<module>/` dengan sub-komponen tabel di `_components/` (beberapa modul lama pakai `components/` + `hooks/` custom terpisah — bukan salah ketik, **cek dulu struktur aktualnya** sebelum asumsi).
- **WAJIB dibaca sebelum mengubah kode apa pun:**
  - `docs/design.md`
  - `docs/documentation.md`
  - `backend/docs/postman/internity_api_collection.json`
- Kalau memungkinkan, panggil langsung endpoint terkait (curl / test via Postman collection) untuk memastikan bentuk response JSON asli. **Jangan menebak dari nama file/komponen frontend saja.**

## 4. TanStack Query — Wajib Typed (Query & Mutation)

- **Mutations**: wajib mengikuti pola `ApiErrorResponse` dan `AxiosError`, dengan generic eksplisit `useMutation<ResponseType, ApiErrorResponse | AxiosError, PayloadType>(...)`. Payload type diambil dari `@/types`, **dilarang `any`**.
- **Queries**: payload/parameter query wajib pakai `QueryParams` dan type yang sesuai dari `@/types`; generic eksplisit `useQuery<DomainType[]>(...)`.
- Semua pemanggilan API wajib lewat `useQuery`/`useMutation` — tidak ada fetch manual di komponen.

## 5. Tujuan: Production Ready & 100% Seragam Antar Modul

Proyek ini menargetkan **production ready**. Semua modul **HARUS 100% seragam** — tidak boleh ada modul dengan pola berbeda sendiri. Saat mengaudit/refactor modul, cakup end-to-end: fetching → query/mutation → pagination/search → hooks → UI component → PermissionGate → form+schema → toast → color/typography token → clean code.

### A. Type Safety & Strict Typing
- Dilarang keras `any`, `as any`, `as unknown as X`, atau casting ganda.
- Wajib interface/tipe eksplisit dari `@/types`. Kalau tipe belum ada/tidak cocok dengan response backend asli, buat/perbaiki di `@/types`.
- Generic eksplisit di TanStack Query: `useQuery<DomainType[]>(...)`, `useMutation<ResponseType, ErrorType, PayloadType>(...)`.

### B. Resolusi Response API — Langsung, Tanpa Fallback Menebak-nebak
- Akses properti response backend **langsung** sesuai bentuk asli yang sudah dipastikan dari Postman collection/curl (mis. `data.name`) — **bukan** `data?.name || data?.full_name || ""` atau pola tebak-tebakan field lain.
- Optional chaining (`?.`) hanya untuk nested object yang memang nullable secara sah di backend (mis. `data?.profile?.nis` kalau `profile` memang bisa null), **bukan** untuk menebak nama field alternatif.
- Dilarang pola `a || b || c` untuk menebak field mana yang benar. Pastikan dulu satu nama field yang benar dari backend.
- Kalau nama/struktur field frontend beda dari backend, **perbaiki kode frontend** supaya sama persis — jangan ditambal fallback. Kalau field memang tidak ada di backend, laporkan sebagai temuan, jangan dikarang.

### C. TanStack Query — Queries (Fetching & Cache)
- Semua pemanggilan API wajib lewat `useQuery`, tidak ada fetch manual di komponen.
- Data list/paginasi wajib pakai hook generik paginasi terpusat kalau sudah tersedia (mis. `usePaginatedQuery`) — dilarang menulis ulang logic ekstraksi `current_page`/`last_page`/`total`/`meta` manual per file. Kalau hook generik belum ada, buat sekali dengan pola konsisten.
- `queryKey` wajib pakai factory terpusat (mis. `src/constants/queryKeys.ts`) — jangan bikin string key manual/hardcode per hook.

### D. TanStack Query — Mutations (Create/Update/Delete)
- Wajib `useMutation` dengan generic eksplisit `<ResponseType, ErrorType, PayloadType>`, payload type dari `@/types`, tanpa `any`.
- Wajib `queryClient.invalidateQueries({ queryKey: [...] })` ke query key modul sendiri SETELAH sukses, DAN ke query key modul lain yang datanya ikut berubah (mis. update role → invalidate query users juga).
- Tombol submit/hapus wajib `isLoading={mutation.isPending}` dan `disabled` saat pending.
- `onSuccess`: tutup modal (kalau ada), reset form, invalidate cache terkait. `onError`: **jangan** panggil `toast.error()` manual dobel di `catch(err)` komponen — error sudah ditangani terpusat oleh `queryClient.ts` & Axios interceptor. `toast.success()`/`toast.info()` boleh untuk feedback custom.
- Proses async panjang (bulk import, generate dokumen, job polling): toast sukses/gagal hanya muncul saat proses benar-benar selesai dari hasil polling status, bukan saat request awal diterima server.

### E. Paginasi & Search Debounce
- Wajib `usePagination()` untuk state `currentPage`, `perPage`, `total`, `lastPage`, `goToPage`, `setPaginationMeta`.
- Wajib `useDebounce(searchTerm, 400)` untuk pencarian real-time.
- Wajib `DEFAULT_PAGE_SIZE` dari `@/constants` — dilarang magic number untuk ukuran halaman.
- Hapus dropdown per_page manual di header/filter — kontrol per_page 100% lewat `<TablePagination>` via `onPerPageChange={setPerPage}`.

### F. Custom Hooks Wajib Dipakai (src/hooks/)
- `useModalState<T>()` untuk buka/tutup + data terpilih modal form/detail.
- `useAlertModal()` untuk konfirmasi aksi destruktif (hapus).
- `useAsyncFetch()` bila ada fetch async di luar pola query standar.
- `useFileUpload()` bila ada upload/preview file.
- `AsyncSelect` untuk dropdown relasi data besar, kontrak `fetchOptions: (params: { search: string; per_page?: number }) => Promise<AsyncSelectOption[]>`, default `per_page: 20`.
- Kalau modul punya custom hook sendiri yang mirip/duplikat hook generik di atas, laporkan sebagai temuan dan sederhanakan memakai hook generik — jangan ada 2 cara berbeda untuk hal yang sama.

### G. UI Component System (src/components/ui/)
- Dilarang elemen HTML polos (`<button>`, `<input>`, `<select>`, `<table>` tanpa wrapper).
- Wajib pakai: `<Button variant="solid|outline|danger|ghost" size="sm|md|icon-sm">`, `<Input>`, `<Select>`, `<SearchInput>`, `<AsyncSelect>`, `<PageHeader>`, `<SubpageHeader>`, `<StatCard>`, `<Badge>`, `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>`, `<TablePagination>`, `<Modal>`, `<AlertModal>`.
- Sub-komponen tabel modular di `_components/XxxTableComponent.tsx` wajib dipakai kalau sudah ada.
- Varian tombol aksi tabel wajib konsisten persis di SEMUA modul:
  - Lihat Detail: `<Button variant="ghost" size="icon-sm"><Eye size={14} className="text-blue" /></Button>`
  - Sunting/Edit: `<Button variant="outline" size="icon-sm"><Edit2 size={13} className="text-amber" /></Button>`
  - Hapus/Destruktif: `<Button variant="danger" size="icon-sm"><Trash2 size={13} /></Button>`
- Form container `create`/`edit` wajib `w-full`.
- Array field dinamis (tambah/hapus baris) wajib pakai `useFieldArray` dari React Hook Form, bukan state array manual.

### H. PermissionGate (src/components/auth/PermissionGate.tsx)
- Root halaman list dibungkus `<PermissionGate canAccess={canRead}>`.
- Tombol "Buat Baru" → `<PermissionGate canAccess={canCreate}>`.
- Tombol Edit → `canUpdate`, tombol Hapus → `canDelete`.
- Tombol submit di halaman/modal create → `canCreate`, di edit → `canUpdate`.
- Cek juga sub-halaman `create/page.tsx`, `edit/page.tsx`, `view/page.tsx` kalau modul punya route terpisah (bukan modal).

### I. Form Validation (React Hook Form + Zod)
- Wajib `useForm` + `zodResolver` dari skema di `src/schemas/` (barrel export `src/schemas/index.ts`).
- Dilarang atribut native `required` di `<Input>`, `<Select>`, `<AsyncSelect>`, `<Textarea>` — validasi 100% dikendalikan Zod.
- Error Zod dikirim langsung ke prop `error={errors.field?.message}`.
- Kalau skema untuk modul ini belum ada/tidak lengkap, lengkapi di file schema yang sesuai lalu ekspor ulang di `index.ts`.

### J. Toast Notification
- Dilarang `window.alert()` dan `console.log()` untuk feedback user.
- Semua notifikasi pakai `import { toast } from "@/lib/toast"`.

### K. Desain & Token Warna (docs/design.md + globals.css @theme)
- Dilarang warna Tailwind generik/hardcode (`zinc-950`, `amber-600`, `red-50`, dll) untuk elemen brand/aksen/status. Wajib token:
  - `text-navy`/`bg-navy` (#06182B) — heading & teks utama
  - `text-text-muted` (#5D6B80) — caption/label sekunder
  - `text-teal`/`bg-teal`/`border-teal` (#0F8389) — aksen brand/primary
  - `text-blue` (#0C49C9) — link/info
  - `text-amber` (#E0A82E) — warning/icon edit
  - `text-danger`/`bg-danger` (#D64545) — error/destructive
  - `bg-bg` (#F3F6F7) — canvas/hover
  - `border-border` (#E6EAF0) — divider
  (`bg-white` untuk card di atas canvas abu-abu wajar, bukan pelanggaran.)
- Tipografi: `font-sans` (Public Sans) untuk teks UI umum; `font-mono` (IBM Plex Mono) khusus nomor urut, email, username, tanggal, NIP/NIS, angka tabular.
- Radius: `rounded` (4px), `rounded-md` (6px), `rounded-lg` (8px); `rounded-full` hanya untuk avatar foto profil.

### L. Auth & Security
- Token JWT hanya di memori via Zustand `useAuthStore.ts`, jangan localStorage/sessionStorage/cookie manual di komponen modul.
- Jangan ganggu mekanisme `BroadcastChannel("internity_auth_channel")` multi-tab sync kalau modul menyentuh state auth.

### M. Clean Code & Pemakaian Infrastruktur Nyata
- Hapus unused imports, unused state/variable, dead code (termasuk branch kondisi unreachable), `console.log()` sisa debug.
- Pastikan constants (`DEFAULT_PAGE_SIZE`, dll), konfigurasi, dan custom hooks yang **sudah tersedia** di project benar-benar dipakai di modul ini — jangan ada constant/hook yang sudah tersedia di codebase tapi modul ini masih hardcode manual/reimplementasi sendiri.

### N. Arsitektur Tipe & Payload (Single Source of Truth)
- **JSON vs FormData:** Gunakan pengiriman `application/json` (Objek murni) untuk 90% operasi mutasi data standar. Gunakan `FormData` HANYA JIKA rute tersebut mengharuskan operasi _multipart_ (unggah dokumen, foto profil, atau tanda tangan). Jangan pernah melempar semuanya menjadi `FormData` demi kemalasan.
- **Tipe Payload Mutasi (Zod Inferred):** **DILARANG** keras membuat deklarasi manual seperti `export interface XxxPayload` di dalam direktori `src/types/`. Semua tipe data untuk form input (payload) mutasi **wajib mutlak** diturunkan secara otomatis dari Zod Schema yang bersangkutan untuk menjamin _Single Source of Truth_ (contoh: `export type CreateUserPayload = z.infer<typeof CreateUserSchema>`).
- **Tipe Response API:** Deklarasi manual menggunakan `export interface` di direktori `src/types/` **HANYA** diperuntukkan bagi struktur balikan (_Response_) dari API Backend (contohnya data yang menyimpan `id`, `created_at`, relasi *nested*, dll).

## 6. Kepatuhan terhadap Design Guide

- Semua pekerjaan UI/komponen **wajib mematuhi** ketentuan pada:
  ```
  frontend-jurnalpkl\docs\design.md
  ```
- Baca ulang dokumen tersebut sebelum membuat/mengubah tampilan, komponen, atau styling apa pun.
- Jika ada konflik antara permintaan user dan `design.md`, konfirmasikan ke user terlebih dahulu.
- (Lihat juga bagian K di atas untuk ringkasan token warna & tipografi.)

## 7. Commit & Push — Hanya Atas Perintah

- **Dilarang** melakukan `git commit` dan `git push` tanpa perintah eksplisit dari user.
- Perubahan cukup disimpan di working directory sampai user secara spesifik meminta untuk commit/push.

---

**Ringkasan:** edit manual per file (tanpa command/script otomatis) → baca `design.md`/`documentation.md`/Postman collection dulu → pastikan query & mutation typed sesuai `QueryParams`/`ApiErrorResponse`/`AxiosError` → ikuti aturan A–N (type safety, Zod-inferred payloads, no fallback tebak field, pagination/debounce, custom hooks, UI component system, PermissionGate, RHF+Zod, toast, token warna, auth, clean code) → jadikan `academic-year`/`major-classes` sebagai acuan pola → `npm run lint` & `npm run build` wajib 0 error/0 warning di semua layer → tidak commit/push tanpa izin eksplisit.