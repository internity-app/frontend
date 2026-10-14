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

## 9. Frontend Folder Structure Standard (from Root)
To keep the frontend architecture tidy, every new module (for example one based on an endpoint `/v1/[module_name]`) MUST follow this module-based folder structure:

1. **Hooks (TanStack Query)**: Create a module folder at `src/hooks/[ModuleName]/`. Do **NOT** create `queries/` or `mutations/` sub-folders inside it; place the files directly in the module folder.
2. **Services (Axios)**: Create a module folder at `src/services/[ModuleName]/`. The directory structure **MUST** exactly mirror the module hierarchy used in hooks/views.
3. **Types/Interfaces**: Create a module folder at `src/types/[ModuleName]/`. The directory structure **MUST** exactly mirror the module hierarchy used in hooks/views.
4. **Views (Pages)**: Create a module folder at `src/views/Dashboard/[ModuleName]/`. Place the main file or UI *entry point* inside it.

## 10. Frontend CRUD UI Standard (from Root)
To keep management (CRUD) pages visually consistent across the Dashboard, every CRUD page MUST follow this component hierarchy:

### 1. Index Page (CRUD Index / Table View)
The base structure of a list/index page must be ordered vertically as follows:
1. `PageHeader`: the main page header component.
2. `FilterContainer`: the container for filter or search inputs (if the page has search/filter features).
3. `Table` / `DataGrid`: the table component that displays the main data.
4. **Important Note**: Adding a `StatCard` component above the table is **not allowed by default**. You MUST ask the *User* and get approval before adding a `StatCard` to an index page.

### 2. Form Page (Create / Update View)
The base structure of a page for creating or editing data:
1. `SubpageHeader`: the sub-page header component, which usually has a "Back" button.
2. `Form`: the dynamic form element where the *user* enters data.

3. **Validation & Forms**: Every form MUST use **vee-validate** and **zod** for its validation schema. The `any` type is strictly forbidden in the *codebase*.

## 11. Internationalization (i18n)
The application supports the `id` and `en` languages (matching the backend `AppLocale` enum) using **vue-i18n**. All user-visible text MUST go through i18n.

1. **Never hard-code UI text** in templates, scripts, or constants: titles, labels, placeholders, buttons, tooltips, `aria-label`, empty-state messages, table column headers, zod validation messages, and confirm-dialog text. Use `const { t } = useI18n()` and then `t('namespace.section.key')`. Outside components (`.ts` helpers) use `i18n.global.t(...)` from `@/plugins/i18n`.
2. **Translation files** live in `src/locales/id/<name>.json` and `src/locales/en/<name>.json`, split per module, and MUST be registered in `src/plugins/i18n.ts`. The `id` and `en` files must have **exactly the same keys**. Keys use camelCase and are grouped by section (example: `studentServices.leaves.index.title`). Reuse shared keys (`ui.*`, `common.*`) only when the wording is truly identical.
3. **Reactive to language changes**: TanStack column definitions (`ColumnDef[]` built with `h()`), zod schemas that contain messages, and lists of labelled options MUST be `computed` so they update when the language changes. Do not name a callback parameter `t`.
4. **Label constants**: constants in `src/types/` may only hold technical values (enum values, badge variants, icons), never display text. Translations of status, type, and similar labels live in the `locales` files, with a fallback to the raw value via `te()`.
5. **Dates and numbers**: use the helpers in `@/lib/date` (`formatDate`, `formatDateLong`, `formatDateTime`, `formatTime`) or `intlLocale()` from `@/lib/locale`. Never hard-code a locale such as `'id-ID'`.
6. **What is not translated**: data from the backend (names, notes, document content) and toast messages from the backend (`res.message`, `error.response?.data?.message`). Only text written in the frontend source is translated. Toast messages still follow rule 6 of this document.
7. **Language header**: `Accept-Language` is sent automatically from the active language in `plugins/axios.ts`. Do not set it manually on other requests.
8. **Technical notes**: a literal `@` inside a JSON message must be written as `{'@'}`. Text that contains markup (for example bold text) uses the `<i18n-t>` component. Do not put `https://` in an attribute on the same line as `v-bind="componentField"`, because it triggers a false `vue-tsc` error.