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
});

export type ManualAttendanceFormData = z.infer<typeof manualAttendanceSchema>;
