export type PartnershipStatus = 'Active' | 'Pending' | 'Expired' | 'Suspended';

export const PARTNERSHIP_STATUS_BADGE: Record<PartnershipStatus, { label: string; variant: 'success' | 'warning' | 'destructive' | 'secondary' }> = {
  Active: { label: 'Aktif', variant: 'success' },
  Pending: { label: 'Tertunda', variant: 'warning' },
  Expired: { label: 'Kedaluwarsa', variant: 'destructive' },
  Suspended: { label: 'Ditangguhkan', variant: 'secondary' },
};

export interface Company {
  id: number;
  name: string;
  email: string | null;
  website: string | null;
  student_quota: number | null;
  available_quota: number | null;
  active_placements_count: number;
  partnership_status: PartnershipStatus | null;
  is_partnered: boolean;
  mou_number: string | null;
  mou_document_path: string | null;
  mou_starts_at: string | null;
  mou_ends_at: string | null;
  partnership_notes: string | null;
  admin_supervisor_id: number | null;
  admin_supervisor?: { id: number; full_name: string | null } | null;
  branches?: CompanyBranch[];
  created_at: string;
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
  notes?: string | null;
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

// Mengikuti App\Enums\DuplicateStrategy (default backend: skip)
export type DuplicateStrategy = 'skip' | 'replace';

export interface ImportCompanyPayload {
  file: File;
  school_id: number;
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
