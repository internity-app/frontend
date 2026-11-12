import type { ReportExportFormat } from '@/types/api';
import type { Placement } from '@/types/School/Placements/placement';

export type LeaveType =
  | 'Sick'
  | 'Permission'
  | 'HalfDay'
  | 'LateArrival'
  | 'EarlyLeave'
  | 'Compensation';

export const LEAVE_TYPE_OPTIONS: LeaveType[] = [
  'Sick', 'Permission', 'HalfDay', 'LateArrival', 'EarlyLeave', 'Compensation',
];

/**
 * Tipe berikut hanya berlaku pada satu hari (end_date harus sama dengan start_date).
 */
export const SINGLE_DAY_LEAVE_TYPES: LeaveType[] = ['HalfDay', 'LateArrival', 'EarlyLeave', 'Compensation'];

/**
 * Tipe yang memakai isian jam. Jam mana yang wajib mengikuti backend: Setengah Hari keduanya,
 * Datang Terlambat hanya jam mulai, Pulang Lebih Awal hanya jam selesai.
 */
export const START_TIME_REQUIRED_LEAVE_TYPES: LeaveType[] = ['HalfDay', 'LateArrival'];
export const END_TIME_REQUIRED_LEAVE_TYPES: LeaveType[] = ['HalfDay', 'EarlyLeave'];

export type LeaveApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export const LEAVE_APPROVAL_STATUS_OPTIONS: LeaveApprovalStatus[] = ['Pending', 'Approved', 'Rejected'];

export interface LeaveAttachment {
  id: number;
  file_path: string;
  file_name: string | null;
  mime_type?: string | null;
  file_size: number | null;
}

/**
 * `internship_placement` hanya ada bila relasinya dimuat backend.
 */
export interface Leave {
  id: number;
  internship_placement_id: number;
  internship_placement?: Placement | null;
  created_by: number | null;
  leave_type: LeaveType;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  target_work_date: string | null;
  exchange_holiday_date: string | null;
  reason: string | null;
  attachments: LeaveAttachment[];
  school_approval_status: LeaveApprovalStatus;
  company_approval_status: LeaveApprovalStatus;
  school_verified_by: number | null;
  school_verified_at: string | null;
  company_verified_by: number | null;
  company_verified_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface LeaveFilters {
  page?: number;
  per_page?: number;
  search?: string;
  student_id?: number;
  class_id?: number;
  major_id?: number;
  company_id?: number;
  company_branch_id?: number;
  internship_period_id?: number;
  start_date?: string;
  end_date?: string;
  school_approval_status?: LeaveApprovalStatus;
  company_approval_status?: LeaveApprovalStatus;
}

export interface LeaveExportParams extends Omit<LeaveFilters, 'page' | 'per_page'> {
  format: ReportExportFormat;
}

export interface LeavePayload {
  internship_placement_id?: number;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  start_time?: string | null;
  end_time?: string | null;
  target_work_date?: string | null;
  exchange_holiday_date?: string | null;
  reason: string;
  /**
   * Maksimal LEAVE_MAX_ATTACHMENTS berkas. Bila dikirim saat ubah, seluruh lampiran lama diganti;
   * bila tidak dikirim, lampiran lama tetap.
   */
  attachments?: File[];
}

export type UpdateLeavePayload = Partial<LeavePayload>;

export interface VerifyLeavePayload {
  status: LeaveApprovalStatus;
}

export interface BulkVerifyLeavePayload extends VerifyLeavePayload {
  leave_ids: number[];
}

export const LEAVE_MAX_ATTACHMENTS = 5;
export const LEAVE_MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024;
export const LEAVE_ATTACHMENT_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
