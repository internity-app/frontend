import type { GuidanceEntryFilters } from '@/types/Student/GuidanceEntries/guidanceEntry';

export interface SchoolGuidanceEntryFilters extends GuidanceEntryFilters {
  student_id?: number;
}

export interface SignGuidanceEntryPayload {
  supervisor_advice: string;
}

export interface BulkSignGuidanceEntriesPayload {
  entry_ids: number[];
  supervisor_advice?: string | null;
}

export interface SchoolReportTitlePayload {
  report_title: string;
}
