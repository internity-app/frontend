import { z } from "zod";

export const leaveSchema = z.object({
  leave_type: z.enum([
    "Sick",
    "Permission",
    "Emergency",
    "HalfDay",
    "LateArrival",
    "EarlyLeave",
    "Compensation",
    "Dispensation"
  ], { required_error: "Tipe izin wajib dipilih" }),
  start_date: z.string().min(1, "Tanggal mulai wajib diisi"),
  end_date: z.string().min(1, "Tanggal selesai wajib diisi"),
  reason: z.string().min(1, "Alasan wajib diisi").max(500, "Alasan terlalu panjang"),
  proof_file: z.custom<FileList>().refine((files) => {
    if (!files || files.length === 0) return true;
    if (typeof window !== "undefined") {
      return files[0] instanceof File;
    }
    return true;
  }, "File tidak valid").optional(),
});

export type LeaveFormData = z.infer<typeof leaveSchema>;
