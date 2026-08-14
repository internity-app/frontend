import { z } from "zod";

// ---------------------------------------------------------------------------
// 1. School Company Master Schema (School Admin creating/editing DUDI Partner)
// ---------------------------------------------------------------------------
export const schoolCompanySchema = z.object({
  name: z.string().min(1, "Nama perusahaan wajib diisi"),
  email: z.string().email("Format email perusahaan tidak valid").or(z.literal("")).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  website: z.string().optional(),
  student_quota: z.coerce.number().min(0, "Kuota siswa tidak boleh negatif"),
  sector: z.string().optional(),
  is_active: z.boolean(),
  // Optional Company Admin Account creation fields
  create_admin: z.boolean(),
  admin_name: z.string().optional(),
  admin_email: z.string().optional(),
  admin_password: z.string().optional(),
});

export type SchoolCompanyInput = z.infer<typeof schoolCompanySchema>;

// ---------------------------------------------------------------------------
// 2. Company Self Profile Schema (DUDI Admin updating profile)
// ---------------------------------------------------------------------------
export const companyProfileSchema = z.object({
  name: z.string().min(1, "Nama perusahaan wajib diisi"),
  email: z.string().email("Format email perusahaan tidak valid"),
  phone: z.string().min(1, "Nomor telepon perusahaan wajib diisi"),
  address: z.string().min(1, "Alamat perusahaan wajib diisi"),
  website: z.string().optional(),
});

export type CompanyProfileInput = z.infer<typeof companyProfileSchema>;

// ---------------------------------------------------------------------------
// 3. Company Branch Schema (Branch & Geofence location)
// ---------------------------------------------------------------------------
export const companyBranchSchema = z.object({
  name: z.string().min(1, "Nama cabang wajib diisi"),
  address: z.string().min(1, "Alamat cabang wajib diisi"),
  latitude: z.coerce.number({ invalid_type_error: "Latitude harus berupa angka" }),
  longitude: z.coerce.number({ invalid_type_error: "Longitude harus berupa angka" }),
  radius_meters: z.coerce
    .number({ invalid_type_error: "Radius harus berupa angka" })
    .min(10, "Radius minimal 10 meter"),
  contact_person: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Format email cabang tidak valid").or(z.literal("")).optional(),
  is_active: z.boolean(),
});

export type CompanyBranchInput = z.infer<typeof companyBranchSchema>;

// ---------------------------------------------------------------------------
// 4. Company Staff / Field Supervisor Schema
// ---------------------------------------------------------------------------
export const companyStaffSchema = z.object({
  full_name: z.string().min(1, "Nama lengkap wajib diisi"),
  username: z.string().min(1, "Username wajib diisi"),
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter").or(z.literal("")).optional(),
  company_branch_ids: z.array(z.coerce.number()).min(1, "Pilih minimal 1 cabang"),
  position: z.string().min(1, "Jabatan / posisi wajib diisi"),
  phone: z.string().optional(),
});

export type CompanyStaffInput = z.infer<typeof companyStaffSchema>;

// ---------------------------------------------------------------------------
// 5. Company Shift / Work Schedule Schema
// ---------------------------------------------------------------------------
export const companyShiftSchema = z.object({
  name: z.string().min(1, "Nama shift / jadwal kerja wajib diisi"),
  check_in_time: z.string(),
  check_out_time: z.string(),
  break_start_time: z.string().optional(),
  break_end_time: z.string().optional(),
  branch_id: z.string().optional(),
  is_active: z.boolean(),
});

export type CompanyShiftInput = z.infer<typeof companyShiftSchema>;

// ---------------------------------------------------------------------------
// 6. Company Allocation Schema (Plotting Student to Branch/Supervisor/Shift)
// ---------------------------------------------------------------------------
export const companyAllocationSchema = z.object({
  placement_id: z.string().min(1, "Pilih penempatan siswa magang"),
  branch_id: z.string().min(1, "Pilih cabang penempatan"),
  company_supervisor_id: z.string().min(1, "Pilih pembimbing lapangan DUDI"),
  work_schedule_id: z.string().min(1, "Pilih shift / jadwal kerja"),
});

export type CompanyAllocationInput = z.infer<typeof companyAllocationSchema>;
