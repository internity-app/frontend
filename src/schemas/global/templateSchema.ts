import { z } from "zod";

export const templateItemSchema = z.object({
  component_name: z.string().min(1, "Nama kriteria aspek wajib diisi"),
  weight: z.coerce.number().min(1, "Bobot minimal 1%").max(100, "Bobot maksimal 100%"),
});

export const schoolAssessmentTemplateSchema = z.object({
  name: z.string().min(1, "Nama template wajib diisi"),
  major_id: z.coerce.number().min(1, "Silakan pilih jurusan pemilik template"),
  items: z.array(templateItemSchema).min(1, "Minimal harus ada 1 item kriteria aspek"),
});

export const companyAssessmentTemplateSchema = z.object({
  name: z.string().min(1, "Nama template wajib diisi"),
  company_id: z.coerce.number().min(1, "Silakan pilih perusahaan pemilik template"),
  items: z.array(templateItemSchema).min(1, "Minimal harus ada 1 item kriteria aspek"),
});

export type SchoolAssessmentTemplateInput = z.infer<typeof schoolAssessmentTemplateSchema>;
export type CompanyAssessmentTemplateInput = z.infer<typeof companyAssessmentTemplateSchema>;
