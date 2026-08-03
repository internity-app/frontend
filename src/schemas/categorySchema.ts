import { z } from "zod";

export const categoryFormSchema = z.object({
  name: z.string().min(1, "Nama kategori sektor wajib diisi"),
  description: z.string().optional().nullable(),
});

export const mapCompanyCategorySchema = z.object({
  company_id: z.string().min(1, "Silakan pilih perusahaan mitra terlebih dahulu"),
  category_ids: z.array(z.number()),
});

export const mapMajorCategorySchema = z.object({
  major_id: z.string().min(1, "Silakan pilih jurusan sekolah terlebih dahulu"),
  category_ids: z.array(z.number()),
});

export type CategoryFormInput = z.infer<typeof categoryFormSchema>;
export type MapCompanyCategoryInput = z.infer<typeof mapCompanyCategorySchema>;
export type MapMajorCategoryInput = z.infer<typeof mapMajorCategorySchema>;
