import { z } from "zod";

export const companyCertificateSchema = z.object({
  internship_placement_id: z.string().min(1, "Siswa magang wajib dipilih"),
});

export type CompanyCertificateInput = z.infer<typeof companyCertificateSchema>;

export const generateCertificateSchema = z.object({
  internship_placement_id: z.string().min(1, "Pilih penempatan siswa PKL terlebih dahulu"),
});

export type GenerateCertificateInput = z.infer<typeof generateCertificateSchema>;
