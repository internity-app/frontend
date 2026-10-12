import type { Placement } from '@/types/School/Placements/placement';

// VerificationStatus di backend
export type WeeklyApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export const WEEKLY_APPROVAL_STATUS_LABELS: Record<WeeklyApprovalStatus, string> = {
  Pending: 'Menunggu',
  Approved: 'Disetujui',
  Rejected: 'Ditolak',
};

export interface WeeklyApprovalSignature {
  id: number;
  file_path: string;
  file_name: string | null;
  file_size: number | null;
}

/** Mengikuti WeeklyApprovalResource. `internship_placement` hanya ada bila relasinya dimuat backend. */
export interface WeeklyApproval {
  id: number;
  internship_placement_id: number;
  internship_placement?: Placement | null;
  week_number: number;
  school_status: WeeklyApprovalStatus;
  company_status: WeeklyApprovalStatus;
  school_signature: WeeklyApprovalSignature | null;
  company_signature: WeeklyApprovalSignature | null;
  approved_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

// WeeklyApprovalController::index
export interface WeeklyApprovalFilters {
  page?: number;
  per_page?: number;
  student_id?: number;
  class_id?: number;
  major_id?: number;
  company_id?: number;
  company_branch_id?: number;
  internship_period_id?: number;
  school_status?: WeeklyApprovalStatus;
  company_status?: WeeklyApprovalStatus;
}

// WeeklyApprovalService::getFilterOptions
export interface WeeklyApprovalFilterOptions {
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{
    id: number;
    academic_year_id: number;
    name: string;
    start_date: string;
    end_date: string;
    is_active: boolean;
  }>;
  majors: Array<{ id: number; code: string | null; name: string }>;
  classes: Array<{ id: number; major_id: number; name: string; level: string | number | null }>;
  companies: Array<{ id: number; name: string }>;
  statuses: Array<{ value: WeeklyApprovalStatus; label: string }>;
}

export interface WeeklyApprovalFilterOptionsParams {
  academic_year_id?: number;
  major_id?: number;
}

/** SignWeeklyApprovalRequest: tanpa berkas, backend memakai tanda tangan tersimpan pada akun. */
export interface SignWeeklyApprovalPayload {
  signature_file?: File | null;
}

export const WEEKLY_SIGNATURE_MAX_SIZE = 5 * 1024 * 1024;
export const WEEKLY_SIGNATURE_TYPES = ['image/jpeg', 'image/png'];
