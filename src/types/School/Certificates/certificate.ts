import type { BadgeVariants } from '@/components/ui/badge';
import type { ReportExportFormat } from '@/types/api';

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
  revoked_at?: string | null;
  revoked_reason?: string | null;
  revoked_by_name?: string | null;
  superseded_by_certificate_id?: number | null;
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

export interface CertificateExportParams extends Omit<CertificateFilters, 'page' | 'per_page' | 'internship_placement_id'> {
  format: ReportExportFormat;
}

export interface BulkGenerateCertificatePayload {
  internship_placement_ids: number[];
  certificate_template_id?: number;
}

export interface BulkSignCertificatePayload {
  certificate_ids: number[];
}

export interface GenerateCertificatePayload {
  internship_placement_id: number;
  certificate_template_id?: number;
}

export interface RevokeCertificatePayload {
  reason: string;
}
