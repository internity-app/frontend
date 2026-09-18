import { z } from "zod";

export const createAppFeedbackSchema = z.object({
  client_type: z.enum(["web", "mobile"]).default("web"),
  category: z.enum(["bug", "suggestion", "other"], {
    required_error: "Kategori masukan wajib dipilih",
  }),
  title: z
    .string()
    .max(255, "Judul masukan maksimal 255 karakter")
    .optional()
    .nullable(),
  description: z
    .string()
    .min(5, "Deskripsi minimal 5 karakter")
    .max(5000, "Deskripsi maksimal 5000 karakter"),
  screenshot: z
    .custom<File | null | undefined>()
    .optional()
    .nullable()
    .refine(
      (file) => {
        if (!file) return true;
        return file.size <= 5 * 1024 * 1024; // 5MB
      },
      { message: "Ukuran berkas tangkapan layar maksimal 5MB" }
    )
    .refine(
      (file) => {
        if (!file) return true;
        return ["image/jpeg", "image/png", "image/webp", "image/jpg"].includes(file.type);
      },
      { message: "Format gambar harus JPEG, PNG, atau WebP" }
    ),
  device_info: z.record(z.unknown()).optional().nullable(),
  logs: z.string().max(65535, "Log maksimal 65535 karakter").optional().nullable(),
});

export type CreateAppFeedbackInput = z.infer<typeof createAppFeedbackSchema>;

export const updateAppFeedbackStatusSchema = z.object({
  status: z.enum(["pending", "in_investigation", "resolved", "rejected"], {
    required_error: "Status penanganan wajib dipilih",
  }),
  admin_notes: z
    .string()
    .max(5000, "Catatan admin maksimal 5000 karakter")
    .optional()
    .nullable(),
});

export type UpdateAppFeedbackStatusInput = z.infer<typeof updateAppFeedbackStatusSchema>;
