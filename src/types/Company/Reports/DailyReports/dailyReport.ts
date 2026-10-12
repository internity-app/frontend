import type { DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';

export type { DailyReport, DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';

export interface CompanyDailyReportFilters {
  page?: number;
  per_page?: number;
  search?: string;
  academic_year_id?: number;
  internship_period_id?: number;
  report_status?: DailyReportStatus;
  start_date?: string;
  end_date?: string;
}
