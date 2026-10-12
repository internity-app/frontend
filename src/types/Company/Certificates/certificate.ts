import type { Certificate } from '@/types/School/Certificates/certificate';

export type { Certificate };

// CompanyCertificateController::index meneruskan filter berikut (type dipaksa Company oleh backend)
export interface CompanyCertificateFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
  internship_period_id?: number;
  internship_placement_id?: number;
}

// CertificateService::getCompanyCertificateFilterOptions
export interface CompanyCertificateFilterOptions {
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{
    id: number;
    academic_year_id: number;
    name: string;
    start_date: string;
    end_date: string;
    is_active: boolean;
  }>;
  statuses: Array<{ value: string; label: string }>;
}

export interface CompanyCertificateFilterOptionsParams {
  company_id?: number;
}

// UploadCompanyCertificateRequest: PDF maksimal 5 MB
export const COMPANY_CERTIFICATE_MAX_SIZE = 5 * 1024 * 1024;

export interface UploadCompanyCertificatePayload {
  internship_placement_id: number;
  certificate_file: File;
}
