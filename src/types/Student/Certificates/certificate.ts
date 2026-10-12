export type { Certificate, CertificateFile, CertificateSignature } from '@/types/School/Certificates/certificate';

// StudentCertificateController::index: hanya sertifikat berstatus Active milik siswa (atau anak dari akun wali)
export interface StudentCertificateFilters {
  page?: number;
  per_page?: number;
}

// CertificateType di backend
export const CERTIFICATE_TYPE_LABELS: Record<string, string> = {
  School: 'Sertifikat Sekolah',
  Company: 'Sertifikat Industri',
};
