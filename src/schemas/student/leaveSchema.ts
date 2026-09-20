import { z } from "zod";

const singleDayTypes = ["HalfDay", "LateArrival", "EarlyLeave"] as const;
const timedTypes = ["LateArrival", "EarlyLeave"] as const;

export const leaveSchema = z
  .object({
    leave_type: z.enum([
      "Sick",
      "Permission",
      "Emergency",
      "HalfDay",
      "LateArrival",
      "EarlyLeave",
      "Compensation",
      "Dispensation",
    ], { required_error: "Tipe izin wajib dipilih" }),
    start_date: z.string().min(1, "Tanggal mulai wajib diisi"),
    end_date: z.string().min(1, "Tanggal selesai wajib diisi"),
    start_time: z.string().optional().nullable(),
    end_time: z.string().optional().nullable(),
    reason: z.string().min(1, "Alasan wajib diisi").max(2000, "Alasan terlalu panjang (maksimal 2000 karakter)"),
    internship_placement_id: z.number().optional().nullable(),
    attachment_file: z.custom<FileList>().refine((files) => {
      if (!files || files.length === 0) return true;
      if (typeof window !== "undefined") {
        return files[0] instanceof File;
      }
      return true;
    }, "File tidak valid").optional(),
    proof_file: z.custom<FileList>().optional(),
  })
  .refine((data) => {
    if (singleDayTypes.includes(data.leave_type as (typeof singleDayTypes)[number])) {
      return data.start_date === data.end_date;
    }
    return new Date(data.end_date) >= new Date(data.start_date);
  }, {
    message: "Tipe izin ini hanya berlaku untuk 1 hari kerja (tanggal mulai dan selesai harus sama)",
    path: ["end_date"],
  })
  .refine((data) => {
    if (timedTypes.includes(data.leave_type as (typeof timedTypes)[number])) {
      return !!data.start_time && data.start_time.trim().length > 0;
    }
    return true;
  }, {
    message: "Waktu mulai wajib diisi untuk tipe izin ini",
    path: ["start_time"],
  })
  .refine((data) => {
    if (timedTypes.includes(data.leave_type as (typeof timedTypes)[number])) {
      return !!data.end_time && data.end_time.trim().length > 0;
    }
    return true;
  }, {
    message: "Waktu selesai wajib diisi untuk tipe izin ini",
    path: ["end_time"],
  })
  .refine((data) => {
    if (data.start_time && data.end_time) {
      return data.end_time > data.start_time;
    }
    return true;
  }, {
    message: "Waktu selesai harus lebih besar dari waktu mulai",
    path: ["end_time"],
  });

export type LeaveFormData = z.infer<typeof leaveSchema>;

export const verifyLeaveSchema = z.object({
  status: z.enum(["Approved", "Rejected"]),
});

export type VerifyLeaveInput = z.infer<typeof verifyLeaveSchema>;
