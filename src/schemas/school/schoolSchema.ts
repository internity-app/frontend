import { z } from "zod";

export const schoolProfileSchema = z.object({
  npsn: z.string().min(1, "NPSN wajib diisi").max(50, "NPSN maksimal 50 karakter"),
  name: z.string().min(1, "Nama sekolah wajib diisi").max(150, "Nama sekolah maksimal 150 karakter"),
  address: z.string().optional().nullable(),
  latitude: z.union([z.number(), z.nan()]).nullable().optional(),
  longitude: z.union([z.number(), z.nan()]).nullable().optional(),
  geofence_radius: z.number().int().min(10, "Radius minimal 10 meter").max(1000, "Radius maksimal 1000 meter").optional(),
});

export type SchoolProfileInput = z.infer<typeof schoolProfileSchema>;