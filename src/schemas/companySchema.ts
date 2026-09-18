import { z } from "zod";

export const createSchoolCompanySchema = z.object({
  name: z.string().min(1, "Nama perusahaan wajib diisi"),
  email: z.string().email("Format email perusahaan tidak valid").or(z.literal("")).optional(),
  website: z.string().optional(),
  student_quota: z.coerce.number().min(0, "Kuota siswa tidak boleh negatif"),
  partnership_status: z.string().min(1, "Status kemitraan wajib diisi"),
});

export type CreateSchoolCompanyInput = z.infer<typeof createSchoolCompanySchema>;

export const updateSchoolCompanySchema = z.object({
  name: z.string().min(1, "Nama perusahaan wajib diisi"),
  email: z.string().email("Format email perusahaan tidak valid").or(z.literal("")).optional(),
  website: z.string().optional(),
  student_quota: z.coerce.number().min(0, "Kuota siswa tidak boleh negatif"),
  partnership_status: z.string().min(1, "Status kemitraan wajib diisi"),
  admin_supervisor_id: z.coerce.number().optional().nullable(),
});

export type UpdateSchoolCompanyInput = z.infer<typeof updateSchoolCompanySchema>;

// Backward compatibility alias
export const schoolCompanySchema = updateSchoolCompanySchema;
export type SchoolCompanyInput = UpdateSchoolCompanyInput;

export const companyProfileSchema = z.object({
  name: z.string().min(1, "Nama perusahaan wajib diisi"),
  email: z.string().email("Format email perusahaan tidak valid"),
  website: z.string().optional(),
  student_quota: z.coerce.number().min(0, "Kuota siswa tidak boleh negatif"),
});

export type CompanyProfileInput = z.infer<typeof companyProfileSchema>;

export const companyBranchSchema = z.object({
  name: z.string().min(1, "Nama cabang wajib diisi"),
  address: z.string().optional(),
  latitude: z.coerce.number({ invalid_type_error: "Latitude harus berupa angka" }).optional(),
  longitude: z.coerce.number({ invalid_type_error: "Longitude harus berupa angka" }).optional(),
  geofence_radius: z.coerce
    .number({ invalid_type_error: "Radius harus berupa angka" })
    .min(1, "Radius minimal 1 meter")
    .optional(),
  holiday_policy: z.string().optional(),
});

export type CompanyBranchInput = z.infer<typeof companyBranchSchema>;

export const companyStaffSchema = z.object({
  company_id: z.coerce.number().optional(),
  full_name: z.string().min(1, "Nama lengkap wajib diisi"),
  username: z.string().min(1, "Username wajib diisi"),
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter").or(z.literal("")).optional(),
  company_branch_ids: z.array(z.coerce.number()).min(1, "Pilih minimal 1 cabang"),
  position: z.string().min(1, "Jabatan / posisi wajib diisi"),
  phone: z.string().optional(),
});

export type CompanyStaffInput = z.infer<typeof companyStaffSchema>;

export const companyShiftSchema = z.object({
  name: z.string().min(1, "Nama shift / jadwal kerja wajib diisi"),
  work_start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam tidak valid (HH:MM)"),
  work_end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam tidak valid (HH:MM)"),
  late_after: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam tidak valid (HH:MM)"),
  company_branch_id: z.coerce.number().min(1, "Pilih cabang"),
  is_monday: z.boolean().optional(),
  is_tuesday: z.boolean().optional(),
  is_wednesday: z.boolean().optional(),
  is_thursday: z.boolean().optional(),
  is_friday: z.boolean().optional(),
  is_saturday: z.boolean().optional(),
  is_sunday: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

export type CompanyShiftInput = z.infer<typeof companyShiftSchema>;

export const companyAllocationSchema = z.object({
  company_branch_id: z.coerce.number().min(1, "Pilih cabang penempatan"),
  company_supervisor_id: z.coerce.number().min(1, "Pilih pembimbing lapangan DUDI"),
  default_work_schedule_id: z.coerce.number().min(1, "Pilih shift / jadwal kerja"),
  status: z.string().optional(),
  status_reason: z.string().optional().nullable(),
});

export type CompanyAllocationInput = z.infer<typeof companyAllocationSchema>;

export const branchCalendarOverrideSchema = z.object({
  company_branch_id: z.coerce.number().min(1, "Pilih cabang perusahaan"),
  start_date: z.string().min(1, "Tanggal mulai wajib diisi"),
  end_date: z.string().min(1, "Tanggal selesai wajib diisi"),
  override_type: z.enum(["Holiday", "Workday"], {
    errorMap: () => ({ message: "Pilih tipe libur atau hari kerja khusus" })
  }),
  notes: z.string().max(500, "Maksimal 500 karakter").optional().nullable(),
}).refine((data) => {
  return new Date(data.end_date) >= new Date(data.start_date);
}, {
  message: "Tanggal selesai tidak boleh sebelum tanggal mulai",
  path: ["end_date"]
});

export type BranchCalendarOverrideInput = z.infer<typeof branchCalendarOverrideSchema>;

export const studentScheduleOverrideSchema = z.object({
  internship_placement_id: z.coerce.number().min(1, "Pilih siswa magang"),
  schedule_date: z.string().min(1, "Pilih tanggal override"),
  work_schedule_id: z.coerce.number().min(1, "Pilih jadwal / shift pengganti"),
  notes: z.string().max(1000, "Maksimal 1000 karakter").optional().nullable(),
});

export type StudentScheduleOverrideInput = z.infer<typeof studentScheduleOverrideSchema>;

export const geofenceSchema = z.object({
  company_branch_id: z.coerce.number().min(1, "Pilih cabang perusahaan"),
  name: z.string().max(100, "Nama maksimal 100 karakter").optional().nullable(),
  latitude: z.coerce.number({ invalid_type_error: "Latitude harus berupa angka" })
    .min(-90, "Latitude minimal -90")
    .max(90, "Latitude maksimal 90"),
  longitude: z.coerce.number({ invalid_type_error: "Longitude harus berupa angka" })
    .min(-180, "Longitude minimal -180")
    .max(180, "Longitude maksimal 180"),
  radius_meter: z.coerce.number({ invalid_type_error: "Radius harus berupa angka" })
    .min(1, "Radius minimal 1 meter"),
  is_active: z.boolean().optional(),
});

export type GeofenceInput = z.infer<typeof geofenceSchema>;

export const companyAdminSchema = z
  .object({
    username: z.string().min(3, "Username minimal 3 karakter"),
    full_name: z.string().min(1, "Nama lengkap wajib diisi"),
    email: z.string().email("Format email tidak valid"),
    phone_number: z.string().optional(),
    position: z.string().optional(),
    password: z.string().min(8, "Password minimal 8 karakter"),
    password_confirmation: z.string().min(1, "Konfirmasi password wajib diisi"),
    company_id: z.coerce.number().min(1, "Perusahaan wajib dipilih"),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Konfirmasi password tidak cocok",
    path: ["password_confirmation"],
  });

export type CompanyAdminInput = z.infer<typeof companyAdminSchema>;

