# Frontend Rules (Internity - Jurnal PKL)

These rules apply specifically to all work done within the `frontend/` directory. You must adhere to them strictly during the development process.

## 1. Safe & Precise File Editing
- **CRITICAL - ZERO TOLERANCE FOR TERMINAL EDITS:** You are STRICTLY FORBIDDEN from using ANY terminal commands (`run_command` with PowerShell `-replace`, `sed`, `awk`, Python, `echo`, etc.) to edit, modify, or append to files. There are NO exceptions to this rule, even for "quick fixes" or global replacements.
- **MANDATORY TOOL:** There is ONLY ONE ALLOWED WAY to edit existing code: you MUST use the `replace_file_content` tool (precision line edit method). If you use a terminal command to edit a file, you have failed.
- **WHY?** Taking shortcuts via bash/PowerShell scripts causes destructive parsing errors and corrupts the codebase (as proven in past failures). Precision edits guarantee safety.

## 2. UI Components & Theming
- **REUSE EXISTING COMPONENTS:** Always prioritize using the existing pre-built UI components (e.g., Shadcn-Vue components in `src/components/ui/`) rather than building standard HTML elements from scratch.
- **FOLLOW GLOBAL THEME:** Stick strictly to the color palette and typography defined in the global CSS theme (`style.css` / Tailwind `@theme`).
- Use the registered custom utility classes (like `text-navy-internity`, `bg-teal-internity`, `variant="navy"`) instead of arbitrary hex codes or default Tailwind colors unless explicitly instructed otherwise.

## 3. Tailwind CSS & Styling Guidelines
- **NO ARBITRARY VALUES AT ALL:** Strictly avoid using ANY arbitrary values in Tailwind classes (i.e., do NOT use `[]` brackets anywhere, such as `w-[42px]`, `min-h-[40rem]`, `top-[48%]`, or `rounded-[2rem]`). 
- **USE STANDARD SPACING:** Always use the standard Tailwind spacing scale (`w-10`, `h-6`, `mt-4`, etc.).
- **NATURAL SIZING OVER FIXED (Padding for W/H):** When setting width or height for standard components (like buttons, badges, or containers), prioritize intrinsic sizing using padding (`px-*`, `py-*`) instead of fixed width/height (`w-*`, `h-*`). This ensures components scale naturally with their content.
- **MOBILE-FIRST RESPONSIVENESS:** Always write Tailwind classes with a "Mobile-First" approach. Default classes (e.g., `text-sm`, `flex-col`) apply to mobile screens. Use the `md:` prefix to apply layout or typography overrides for tablet/desktop screens (e.g., `md:text-base`, `md:flex-row`).
- **VERSION COMPATIBILITY:** Ensure all Tailwind utility classes adhere to the conventions and features of the specific Tailwind CSS version installed in `package.json` (Tailwind v4). Do not use deprecated or incompatible classes from older versions.


## 4. Strict TypeScript
- **NO `any` TYPES:** The use of `any` or bypassing types (e.g., `@ts-ignore`) is strictly forbidden. All variables, API payloads, responses, and error objects must have well-defined TypeScript interfaces/types.

## 5. Frontend Architecture & Workflow
- **SEPARATION OF CONCERNS:** All frontend data fetching and server state management must strictly follow this architectural flow:
  `Type/Interface` -> `Service (Axios)` -> `Queries/Mutations (TanStack Vue Query)` -> `Page/View`
- **PINIA:** Pinia is strictly for global *Client-Side State* (e.g., storing the JWT token, UI theme). It must NEVER perform Axios calls directly.
- **Rule:** Never call Axios directly from a Page. Never define types directly inside a Page if they are used by an API.

## 6. Toast Notifications & API Messages (TanStack Pattern)
- **BACKEND MESSAGES ONLY:** Toast messages must dynamically use the exact `message` string provided by the backend JSON response. Do not hardcode success/error messages in the frontend.
- **GET (Queries):** Must display ONLY Error toasts. Gunakan pola *throwOnError* di konfigurasi `useQuery`:
  ```typescript
  throwOnError: (error) => {
    toast.error(error.response?.data?.message);
    return false;
  }
  ```
- **POST/PUT/DELETE (Mutations):** Must display BOTH Success and Error toasts. Gunakan blok `onSuccess` dan `onError` di `useMutation`:
  ```typescript
  onSuccess: (res) => {
    toast.success(res.data?.message);
  },
  onError: (error: AxiosError) => {
    toast.error(error.response?.data?.message);
  }
  ```

## 7. TanStack Query Configuration
- **CENTRALIZED QUERY CLIENT:** The global `QueryClient` is fully configured in `src/plugins/vue-query.ts`.
- **NO LOCAL OVERRIDES:** You are STRICTLY FORBIDDEN from setting or overriding cache/network options (`staleTime`, `gcTime`, `retry`, `refetchOnWindowFocus`, etc.) locally inside individual `useQuery` or `useMutation` hooks. You must rely entirely on the centralized global defaults.

## 8. Hooks & Composables Directory Standard
- **MODULE-BASED FOLDERING:** All TanStack queries and mutations must be placed inside the `src/hooks/` directory, categorized by their feature module.
- **NO SUB-DIRECTORIES FOR QUERIES/MUTATIONS:** Inside each module folder, you MUST NOT create `queries/` or `mutations/` sub-directories. Place the query and mutation files directly inside the module folder.
  - Example: `src/hooks/Authentication/auth.queries.ts`
  - Example: `src/hooks/Authentication/auth.mutations.ts`
- **NO COMBINED FILES:** Never place `useQuery` and `useMutation` hooks in the same file. They must remain isolated in their respective files.

## 9. Frontend Folder Structure Standard (dari Root)
Untuk menjaga kerapian arsitektur frontend, semua pembuatan modul baru (misal berdasarkan endpoint `/v1/[module_name]`) WAJIB mengikuti standar struktur folder berbasis modul berikut:

1. **Hooks (TanStack Query)**: Buat folder modul di `src/hooks/[ModuleName]/`. Di dalamnya, **JANGAN** buat sub-folder `queries/` atau `mutations/` lagi, melainkan letakkan file langsung di dalamnya.
2. **Services (Axios)**: Buat folder modul di `src/services/[ModuleName]/`. Struktur direktori **WAJIB** sama persis dengan struktur hierarki modul di hooks/views.
3. **Types/Interfaces**: Buat folder modul di `src/types/[ModuleName]/`. Struktur direktori **WAJIB** sama persis dengan struktur hierarki modul di hooks/views.
4. **Views (Pages)**: Buat folder modul di `src/views/Dashboard/[ModuleName]/`. Letakkan file utama atau *entry point* UI di dalamnya.

## 10. Frontend CRUD UI Standard (dari Root)
Untuk menjaga konsistensi tampilan antar halaman manajemen (CRUD) di dalam Dasbor, seluruh pembuatan halaman CRUD WAJIB mengikuti hierarki komponen berikut:

### 1. Halaman Indeks (CRUD Index / Table View)
Struktur dasar dari halaman daftar/indeks harus urut secara vertikal:
1. `PageHeader`: Komponen *header* utama halaman.
2. `FilterContainer`: Wadah untuk menempatkan *input* filter atau pencarian (jika ada fitur pencarian/filter).
3. `Table` / `DataGrid`: Komponen tabel untuk menampilkan data utama.
4. **Catatan Penting**: Penambahan komponen `StatCard` (Kartu Statistik) di atas tabel **tidak diizinkan secara bawaan**. Anda WAJIB bertanya dan meminta persetujuan *User* terlebih dahulu sebelum menambahkan `StatCard` ke dalam halaman indeks.

### 2. Halaman Formulir (Create / Update View)
Struktur dasar untuk halaman pembuatan atau penyuntingan data:
1. `SubpageHeader`: Komponen *header* khusus sub-halaman yang biasanya memiliki tombol ''Kembali''.
2. `Form`: Elemen formulir dinamis tempat *user* memasukkan data.

3. **Validasi & Formulir**: Seluruh formulir WAJIB menggunakan **vee-validate** dan **zod** untuk skema validasi. Dilarang keras menggunakan tipe `any` dalam *codebase*.