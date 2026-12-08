import type { ApiPaginationResponse, FileAttachment } from '@/types/api';

export interface GuidanceStudentSummary {
  id: number;
  full_name: string | null;
  student_number: string | null;
  class_name: string | null;
}

export interface GuidanceStaffSummary {
  id: number;
  full_name: string | null;
}

export interface GuidanceJournalStatus {
  is_signed: boolean;
  can_sign?: boolean;
  signed_at: string | null;
  signer: GuidanceStaffSummary | null;
}

export interface GuidanceEntry {
  id: number;
  guidance_journal_id: number;
  internship_placement_id: number | null;
  school_supervisor_id?: number | null;
  placement_status?: string | null;
  report_title: string | null;
  journal: GuidanceJournalStatus | null;
  student: GuidanceStudentSummary | null;
  company_name: string | null;
  entry_date: string;
  student_note: string;
  supervisor_advice: string | null;
  is_signed: boolean;
  can_sign?: boolean;
  signed_at: string | null;
  advisor: GuidanceStaffSummary | null;
  signature_file: FileAttachment | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface GuidanceJournal {
  id: number;
  internship_placement_id: number;
  report_title: string | null;
  is_signed: boolean;
  signed_at: string | null;
  student: GuidanceStudentSummary | null;
  company_name: string | null;
  signer: GuidanceStaffSummary | null;
  signature_file: FileAttachment | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface StudentGuidanceJournalSummary {
  internship_placement_id: number | null;
  placement_status: string | null;
  report_title: string | null;
  is_signed: boolean;
  can_edit: boolean;
  signed_at: string | null;
}

export interface StudentGuidanceEntriesResponse extends ApiPaginationResponse<GuidanceEntry> {
  journal?: StudentGuidanceJournalSummary | null;
}

export interface GuidanceEntryFilters {
  page?: number;
  per_page?: number;
  internship_placement_id?: number;
  is_signed?: boolean;
  start_date?: string;
  end_date?: string;
}

export interface GuidanceEntryPayload {
  internship_placement_id: number;
  entry_date: string;
  student_note: string;
}

export interface UpdateGuidanceEntryPayload {
  entry_date?: string;
  student_note?: string;
}

export interface GuidanceReportTitlePayload {
  report_title: string;
  internship_placement_id?: number;
}

export const GUIDANCE_NOTE_MAX_LENGTH = 5000;
export const GUIDANCE_REPORT_TITLE_MAX_LENGTH = 255;
