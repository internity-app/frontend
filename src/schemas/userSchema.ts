import { z } from "zod";

// ---------------------------------------------------------------------------
// 1. RBAC Role Schema
// ---------------------------------------------------------------------------
export const rbacRoleSchema = z.object({
  name: z.string().min(1, "Nama role wajib diisi"),
  role_type: z.string().optional(),
  description: z.string().optional(),
  permissions: z.array(z.number()).optional(),
});

export type RbacRoleInput = z.infer<typeof rbacRoleSchema>;

// ---------------------------------------------------------------------------
// 2. User Account Schema (Global User Management - Super Admin)
// ---------------------------------------------------------------------------
export const userAccountSchema = z.object({
  username: z.string().min(3, "Username minimal 3 karakter"),
  email: z.string().email("Format email tidak valid"),
  full_name: z.string().min(1, "Nama lengkap wajib diisi"),
  phone_number: z.string().optional(),
  password: z.string().optional().refine((val) => !val || val.length === 0 || val.length >= 6, { message: "Password minimal 6 karakter" }),
  password_confirmation: z.string().optional(),
  role_ids: z.array(z.union([z.string(), z.number()])).optional(),
  role_id: z.string().optional(),
  is_active: z.boolean().optional(),
  // Role specific profiles
  student_number: z.string().optional(),
  major_id: z.string().optional(),
  class_id: z.string().optional(),
  nip: z.string().optional(),
  position: z.string().optional(),
  nik: z.string().optional(),
  occupation: z.string().optional(),
  address: z.string().optional(),
  company_id: z.string().optional(),
  company_branch_ids: z.array(z.number()).optional(),
  guardian_id: z.string().optional(),
  status: z.string().optional(),
  relationship: z.string().optional(),
}).refine((data) => {
  if (data.password && data.password.length > 0) {
    return data.password === data.password_confirmation;
  }
  return true;
}, {
  message: "Konfirmasi password tidak cocok",
  path: ["password_confirmation"],
});

export type UserAccountInput = z.infer<typeof userAccountSchema>;

// ---------------------------------------------------------------------------
// 3. School User Account Schema (School Admin Users)
// ---------------------------------------------------------------------------
export const schoolUserFormSchema = z.object({
  username: z.string().min(3, "Username minimal 3 karakter"),
  full_name: z.string().min(1, "Nama lengkap wajib diisi"),
  email: z.string().email("Format email tidak valid"),
  phone_number: z.string().optional(),
  password: z.string().optional(),
  password_confirmation: z.string().optional(),
  nip: z.string().optional(),
  selected_class_id: z.string().optional(),
  selected_major_id: z.string().optional(),
  role_ids: z.array(z.number()).min(1, "Pilih minimal 1 peran/jabatan sekolah"),
});

export type SchoolUserFormInput = z.infer<typeof schoolUserFormSchema>;

export const schoolUserAccountSchema = z.object({
  username: z.string().min(3, "Username minimal 3 karakter"),
  email: z.string().email("Format email tidak valid"),
  full_name: z.string().min(1, "Nama lengkap wajib diisi"),
  phone_number: z.string().optional(),
  password: z.string().optional().refine((val) => !val || val.length === 0 || val.length >= 6, { message: "Password minimal 6 karakter" }),
  password_confirmation: z.string().optional(),
  role_id: z.string().optional(),
  is_active: z.boolean().optional(),
  nip: z.string().optional(),
  position: z.string().optional(),
  major_id: z.string().optional(),
});

export type SchoolUserAccountInput = z.infer<typeof schoolUserAccountSchema>;

// ---------------------------------------------------------------------------
// 4. Student Profile Schema
// ---------------------------------------------------------------------------
export const studentProfileSchema = z.object({
  username: z.string().min(3, "Username minimal 3 karakter"),
  email: z.string().email("Format email tidak valid"),
  full_name: z.string().min(1, "Nama lengkap siswa wajib diisi"),
  student_number: z.string().min(1, "NIS wajib diisi"),
  phone_number: z.string().optional(),
  password: z.string().optional().refine((val) => !val || val.length === 0 || val.length >= 6, {
    message: "Password minimal 6 karakter",
  }),
  major_id: z.string().min(1, "Pilih jurusan siswa"),
  class_id: z.string().min(1, "Pilih kelas siswa"),
  guardian_id: z.string().optional(),
  is_active: z.boolean().optional(),
    password_confirmation: z.string().optional(),
  }).refine((data) => {
    if (data.password && data.password.length > 0) {
      return data.password === data.password_confirmation;
    }
    return true;
  }, {
    message: "Konfirmasi password tidak cocok",
    path: ["password_confirmation"],
  });

export type StudentProfileInput = z.infer<typeof studentProfileSchema>;

// ---------------------------------------------------------------------------
// 5. Guardian Profile Schema (Orang Tua / Wali Murid)
// ---------------------------------------------------------------------------
export const guardianProfileSchema = z.object({
  username: z.string().min(3, "Username minimal 3 karakter"),
  email: z.string().email("Format email tidak valid"),
  full_name: z.string().min(1, "Nama lengkap wali murid wajib diisi"),
  phone_number: z.string().optional(),
  password: z.string().optional().refine((val) => !val || val.length === 0 || val.length >= 6, {
    message: "Password minimal 6 karakter",
  }),
  relationship: z.string().optional(),
  address: z.string().optional(),
  is_active: z.boolean().optional(),
    password_confirmation: z.string().optional(),
  }).refine((data) => {
    if (data.password && data.password.length > 0) {
      return data.password === data.password_confirmation;
    }
    return true;
  }, {
    message: "Konfirmasi password tidak cocok",
    path: ["password_confirmation"],
  });

export type GuardianProfileInput = z.infer<typeof guardianProfileSchema>;

// ---------------------------------------------------------------------------
// 6. User Settings & Self Profile Schema
// ---------------------------------------------------------------------------
export const userSettingsProfileSchema = z.object({
  full_name: z.string().min(1, "Nama lengkap wajib diisi"),
  email: z.string().email("Format email tidak valid"),
  phone_number: z.string().optional(),
  current_password: z.string().optional(),
  new_password: z.string().min(6, "Password baru minimal 6 karakter").optional().or(z.literal("")),
  confirm_password: z.string().optional(),
}).refine((data) => {
  if (data.new_password && data.new_password.length > 0) {
    return data.new_password === data.confirm_password;
  }
  return true;
}, {
  message: "Konfirmasi password tidak cocok dengan password baru",
  path: ["confirm_password"],
});

export type UserSettingsProfileInput = z.infer<typeof userSettingsProfileSchema>;
