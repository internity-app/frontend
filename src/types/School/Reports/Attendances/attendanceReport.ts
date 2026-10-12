export type AttendanceReportPlacementType = 'Industry' | 'Entrepreneurship' | 'School';

export type AttendanceReportExportFormat = 'excel' | 'pdf';

export const ATTENDANCE_REPORT_EXPORT_FORMAT_OPTIONS: Array<{ value: AttendanceReportExportFormat; label: string }> = [
  { value: 'excel', label: 'Excel (.xlsx)' },
  { value: 'pdf', label: 'PDF (.pdf)' },
];

// AttendanceReportResource::attendance_summary
export interface AttendanceReportSummary {
  present: number;
  late: number;
  compensation: number;
  sick: number;
  permission: number;
  dispensation: number;
  alfa: number;
}

// AttendanceReportResource
export interface AttendanceReport {
  id: number;
  student_id: number;
  placement_type: AttendanceReportPlacementType | null;
  student_name: string | null;
  nis: string | null;
  class_name: string | null;
  major_name: string | null;
  company_name: string | null;
  school_supervisor_name: string | null;
  attendance_summary: AttendanceReportSummary;
}

// AttendanceReportRequest::rules
export interface AttendanceReportFilters {
  page?: number;
  per_page?: number;
  search?: string;
  class_id?: number;
  major_id?: number;
  academic_year_id?: number;
  internship_period_id?: number;
  student_id?: number;
  company_id?: number;
  school_supervisor_id?: number;
  start_date?: string;
  end_date?: string;
}

// ExportAttendanceReportRequest::rules (tanpa paginasi)
export interface AttendanceReportExportParams extends Omit<AttendanceReportFilters, 'page' | 'per_page'> {
  format?: AttendanceReportExportFormat;
}

// ReportService::getAttendanceReportsFilterOptions
export interface AttendanceReportFilterOptions {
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
}

export interface AttendanceReportFilterOptionsParams {
  academic_year_id?: number;
  major_id?: number;
}
