import type { AttendanceTrendDay, DashboardActivity, DashboardBase } from './common';

export interface CompanyDashboardData extends DashboardBase<'company'> {
  active_students_count: number;
  pending_verification: {
    journals: number;
    attendances: number;
    leaves: number;
  };
  attendance_trend: AttendanceTrendDay[];
  recent_activities: DashboardActivity[];
}
