import type { AttendanceTrendDay, DashboardActivity, DashboardBase } from './common';

export interface PlacementByMajor {
  major_name: string;
  placement_count: number;
}

/**
 * Peran `admin` memakai perhitungan yang sama dengan `school`.
 */
export interface SchoolDashboardData extends DashboardBase<'school' | 'admin'> {
  placements_by_major: PlacementByMajor[];
  overall_attendance_rate: number;
  supervision: {
    assigned_placements: number;
  } | null;
  attendance_trend: AttendanceTrendDay[];
  recent_activities: DashboardActivity[];
}
