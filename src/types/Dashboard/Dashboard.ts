// RoleType::cases() di backend; menentukan bentuk respons GET v1/dashboard
export type RoleType = 'student' | 'guardian' | 'company' | 'school' | 'admin';

export const DASHBOARD_ROLE_OPTIONS: RoleType[] = ['admin', 'school', 'company', 'student', 'guardian'];

export const DASHBOARD_ROLE_LABELS: Record<RoleType, string> = {
  admin: 'Admin',
  school: 'Sekolah',
  company: 'Perusahaan',
  student: 'Siswa',
  guardian: 'Wali Murid',
};

// Query string GET v1/dashboard (DashboardController::index)
export interface DashboardParams {
  period_id?: number;
  role_type?: RoleType;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  created_at: string;
}

export interface WorkSchedule {
  work_start_time: string;
  work_end_time: string;
  late_after: string;
}

export interface TodayAttendanceDetail {
  attendance_status: string;
}

export interface TodayAttendance {
  placement_type: string;
  work_schedule: WorkSchedule | null;
  attendance: TodayAttendanceDetail | null;
}

// EloquentDashboardRepository::getAttendanceTrend (7 hari terakhir; `day` berupa singkatan hari bahasa Inggris)
export interface AttendanceTrend {
  day: string;
  present: number;
  late: number;
  absent: number;
}

// ActivityType di backend
export type DashboardActivityType = 'journal' | 'attendance' | 'leave';

// getCompanyPendingActivities / getSchoolRecentActivities
export interface RecentActivity {
  id: number;
  type: DashboardActivityType;
  user: string | null;
  action: string;
  created_at: string | null;
  time: string;
}

// getSchoolPlacementsByMajor
export interface PlacementByMajor {
  major_name: string;
  placement_count: number;
}

export interface BaseDashboardResponse {
  role: RoleType;
  announcements: Announcement[];
  unread_notifications_count: number;
}

export interface StudentPlacement {
  id: number;
  placement_type: string;
  school_name: string;
  company_name: string;
  branch_name: string;
  start_date: string;
  end_date: string;
}

export interface AttendanceSummary {
  present: number;
  late: number;
  compensation: number;
  sick: number;
  permission: number;
  dispensation: number;
  alfa: number;
}

export interface JournalSummary {
  total_submitted: number;
  approved: number;
  pending: number;
  revision: number;
  rejected: number;
}

export interface StudentDashboardData extends BaseDashboardResponse {
  role: 'student';
  student_id: number | null;
  student_name: string;
  placement: StudentPlacement | null;
  attendance_summary: AttendanceSummary | null;
  journal_summary: JournalSummary | null;
  today_attendance: TodayAttendance | null;
}

export interface GuardianDashboardData extends BaseDashboardResponse {
  role: 'guardian';
  students: Omit<StudentDashboardData, 'announcements' | 'unread_notifications_count'>[];
  today_attendance: null;
}

export interface CompanyDashboardData extends BaseDashboardResponse {
  role: 'company';
  active_students_count: number;
  pending_verification: {
    journals: number;
    attendances: number;
    leaves: number;
  };
  attendance_trend: AttendanceTrend[];
  recent_activities: RecentActivity[];
}

// Peran `admin` memakai perhitungan yang sama dengan `school` (DashboardService::getSchoolDashboard)
export interface SchoolDashboardData extends BaseDashboardResponse {
  role: 'school' | 'admin';
  placements_by_major: PlacementByMajor[];
  overall_attendance_rate: number;
  supervision: {
    assigned_placements: number;
  } | null;
  attendance_trend: AttendanceTrend[];
  recent_activities: RecentActivity[];
}

// Union type for the final response
export type DashboardResponseData =
  | StudentDashboardData
  | GuardianDashboardData
  | CompanyDashboardData
  | SchoolDashboardData;
