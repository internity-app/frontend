import type { FileAttachment, ReportExportFormat } from '@/types/api';
import type { Category } from '@/types/School/Categories/category';

export type PartnershipStatus = 'Active' | 'Pending' | 'Expired' | 'Suspended';

export const PARTNERSHIP_STATUS_BADGE: Record<PartnershipStatus, { variant: 'success' | 'warning' | 'destructive' | 'outline' }> = {
  Active: { variant: 'success' },
  Pending: { variant: 'warning' },
  Expired: { variant: 'destructive' },
  Suspended: { variant: 'destructive' },
};

export interface Company {
  id: number;
  name: string;
  email: string | null;
  website: string | null;
  categories?: Category[];
  student_quota: number | null;
  available_quota: number | null;
  active_placements_count: number;
  partnership_status: PartnershipStatus | null;
  is_partnered: boolean;
  mou_number: string | null;
  mou_document_path: string | null;
  mou_file?: FileAttachment | null;
  mou_starts_at: string | null;
  mou_ends_at: string | null;
  partnership_notes: string | null;
  admin_supervisor_id: number | null;
  admin_supervisor?: { id: number; full_name: string | null } | null;
  branches?: CompanyBranch[];
  created_at: string;
}

export type CompanyFilters = {
  page?: number;
  per_page?: number;
  search?: string;
  partnership_status?: PartnershipStatus;
  category_id?: number;
  has_categories?: boolean;
  major_id?: number;
  scope?: 'all';
};

export interface CompanyExportParams extends Omit<CompanyFilters, 'page' | 'per_page'> {
  format: ReportExportFormat;
}

export interface CompanyBranch {
  id: number;
  company_id: number;
  name: string;
  address: string | null;
}

export interface CreateCompanyPayload {
  name: string;
  email?: string | null;
  website?: string | null;
  student_quota?: number | null;
  partnership_status?: PartnershipStatus | null;
  mou_number?: string | null;
  mou_starts_at?: string | null;
  mou_ends_at?: string | null;
  mou_file?: File;
  category_ids?: number[];
  notes?: string | null;
  send_invitation?: boolean;
}

export interface UpdateCompanyPayload {
  name?: string;
  email?: string | null;
  website?: string | null;
  student_quota?: number | null;
  partnership_status?: PartnershipStatus | null;
  mou_number?: string | null;
  mou_starts_at?: string | null;
  mou_ends_at?: string | null;
  notes?: string | null;
  admin_supervisor_id?: number | null;
}

export type DuplicateStrategy = 'skip' | 'replace';

export interface ImportCompanyPayload {
  file: File;
  duplicate_strategy: DuplicateStrategy;
}

export interface ConnectPartnerPayload {
  student_quota?: number | null;
  partnership_status?: PartnershipStatus | null;
  mou_number?: string | null;
  mou_starts_at?: string | null;
  mou_ends_at?: string | null;
  notes?: string | null;
}
