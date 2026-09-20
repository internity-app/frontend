import { z } from "zod";

export const documentationSchema = z.object({
  internship_placement_id: z.number().optional().nullable(),
  category: z.enum(["Activity", "Presentation", "Event", "Report"], {
    required_error: "Kategori dokumentasi wajib dipilih",
  }),
  title: z.string().min(1, "Judul dokumentasi wajib diisi").max(200, "Judul maksimal 200 karakter"),
  description: z.string().optional().nullable().or(z.literal("")),
  attachment_file: z.custom<File | undefined>().optional(),
});

export type DocumentationFormData = z.infer<typeof documentationSchema>;
