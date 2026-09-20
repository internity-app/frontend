import { z } from "zod";

export const verifyAttendanceSchema = z.object({
  verification_status: z.enum(["Approved", "Rejected", "Pending"], { required_error: "Status verifikasi wajib dipilih." }),
  is_overtime: z.boolean(),
  notes: z.string().optional(),
  check_out_time: z.string().optional(),
});

export type VerifyAttendanceFormData = z.infer<typeof verifyAttendanceSchema>;

export const forceCheckoutSchema = z.object({
  check_out_time: z.string().min(1, "Waktu check-out wajib diisi."),
  notes: z.string().optional(),
});

export type ForceCheckoutFormData = z.infer<typeof forceCheckoutSchema>;

export const manualAttendanceSchema = z.object({
  student_id: z.coerce.number().min(1, "Siswa wajib dipilih."),
  date: z.string().min(1, "Tanggal absensi wajib dipilih."),
  internship_placement_id: z.coerce.number().optional(),
  attendance_date: z.string().optional(),
  check_in_at: z.string().optional(),
  check_out_at: z.string().optional(),
  notes: z.string().optional(),
});

export type ManualAttendanceFormData = z.infer<typeof manualAttendanceSchema>;

export const checkInSchema = z.object({
  latitude: z.union([z.number(), z.string()]),
  longitude: z.union([z.number(), z.string()]),
  attendance_location: z.string().optional(),
  geofence_id: z.coerce.number().optional(),
  notes: z.string().optional(),
  selfie_image: z.any().optional(), // File in browser
  file_id: z.coerce.number().optional(),
});
export type CheckInFormData = z.infer<typeof checkInSchema>;

export const checkOutSchema = z.object({
  latitude: z.union([z.number(), z.string()]),
  longitude: z.union([z.number(), z.string()]),
  attendance_location: z.string().optional(),
  notes: z.string().optional(),
  selfie_image: z.any().optional(), // File in browser
  file_id: z.coerce.number().optional(),
});
export type CheckOutFormData = z.infer<typeof checkOutSchema>;
