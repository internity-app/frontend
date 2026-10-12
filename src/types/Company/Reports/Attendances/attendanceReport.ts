export type {
  AttendanceReport,
  AttendanceReportSummary,
  AttendanceReportPlacementType,
} from '@/types/School/Reports/Attendances/attendanceReport';

export interface CompanyAttendanceReportFilters {
  page?: number;
  per_page?: number;
  search?: string;
  academic_year_id?: number;
  internship_period_id?: number;
  start_date?: string;
  end_date?: string;
}
