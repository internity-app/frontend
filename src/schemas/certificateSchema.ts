import { z } from "zod";

// ---------------------------------------------------------------------------
// 1. Company Certificate Upload Schema
// ---------------------------------------------------------------------------
export const companyCertificateSchema = z.object({
  internship_placement_id: z.string().min(1, "Siswa magang wajib dipilih"),
  certificate_number: z.string().optional(),
  issue_date: z.string().optional(),
});

export type CompanyCertificateInput = z.infer<typeof companyCertificateSchema>;

// ---------------------------------------------------------------------------
// 2. School Certificate Draft Generation Schema
// ---------------------------------------------------------------------------
export const generateCertificateSchema = z.object({
  internship_placement_id: z.string().min(1, "Pilih penempatan siswa PKL terlebih dahulu"),
  placement_id: z.string().optional(),
});

export type GenerateCertificateInput = z.infer<typeof generateCertificateSchema>;
