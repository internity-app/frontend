import type { GuidanceEntryFilters } from '@/types/Student/GuidanceEntries/guidanceEntry';

export interface SchoolGuidanceEntryFilters extends GuidanceEntryFilters {
  student_id?: number;
}

export interface SignGuidanceEntryPayload {
  supervisor_advice: string;
}

export interface BatchSignGuidanceEntriesPayload {
  entry_ids: number[];
  supervisor_advice?: string | null;
}

export interface BatchSignGuidanceEntriesResult {
  total_requested: number;
  signed_count: number;
  signed_entry_ids: number[];
}

export interface SchoolReportTitlePayload {
  report_title: string;
}
