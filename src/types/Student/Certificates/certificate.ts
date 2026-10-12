export type { Certificate, CertificateFile, CertificateSignature } from '@/types/School/Certificates/certificate';

export interface StudentCertificateFilters {
  page?: number;
  per_page?: number;
}

export const CERTIFICATE_TYPE_LABELS: Record<string, string> = {
  School: 'Sertifikat Sekolah',
  Company: 'Sertifikat Industri',
};
