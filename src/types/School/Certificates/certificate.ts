import type { BadgeVariants } from '@/components/ui/badge';

export type CertificateStatus = 'Draft' | 'Active' | 'Revoked';

export const CERTIFICATE_STATUS_VARIANTS: Record<CertificateStatus, BadgeVariants['variant']> = {
  Draft: 'warning',
  Active: 'success',
  Revoked: 'destructive',
};

export const CERTIFICATE_STATUS_OPTIONS: CertificateStatus[] = ['Draft', 'Active', 'Revoked'];

export interface CertificateFile {
  id: number | null;
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
}

export interface CertificateSignature {
  id: number;
  signer_name: string | null;
  signer_nip: string | null;
  provider: string;
  signed_at: string | null;
  status: 'pending' | 'signed' | 'failed';
}

export interface CertificatePlacement {
  id: number;
  placement_type: string;
  internship_period_id: number;
  student: {
    id: number;
    student_number: string | null;
    user: { id: number; full_name: string | null } | null;
    class: {
      id: number;
      name: string;
      major: { id: number; name: string } | null;
    } | null;
  } | null;
  company: { id: number; name: string } | null;
  company_branch: { id: number; name: string } | null;
}

export interface Certificate {
  id: number;
  internship_placement_id: number;
  certificate_template_id: number | null;
  student_name: string | null;
  internship_placement?: CertificatePlacement;
  type: string;
  certificate_number: string | null;
  /** Kode untuk verifikasi publik, berformat XXXX-XXXX-XXXX-XXXX. Nomor sertifikat tidak lagi membuka halaman publik. */
  verification_code: string | null;
  issue_date: string | null;
  final_score: number | null;
  predicate: string | null;
  file: CertificateFile | null;
  status: CertificateStatus;
  digital_signatures?: CertificateSignature[];
}

export interface CertificateFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
  internship_period_id?: number;
  internship_placement_id?: number;
}

export interface BatchGenerateCertificatePayload {
  internship_placement_ids: number[];
  certificate_template_id?: number;
}

export interface BatchSignCertificatePayload {
  certificate_ids: number[];
}

/** Respons `batch-generate` dan `batch-sign`; `skipped` berisi alasan per id (kosong berupa objek kosong atau array). */
export interface BatchCertificateResult {
  total_requested: number;
  total_processed: number;
  processed_ids: number[];
  skipped: Record<string, string> | string[];
}

export interface GenerateCertificatePayload {
  internship_placement_id: number;
  certificate_template_id?: number;
}
