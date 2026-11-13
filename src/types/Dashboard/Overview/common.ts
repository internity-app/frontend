export type DashboardRole = 'student' | 'guardian' | 'company' | 'school' | 'admin';

export const DASHBOARD_ROLE_OPTIONS: DashboardRole[] = ['admin', 'school', 'company', 'student', 'guardian'];

export interface DashboardParams {
  period_id?: number;
  role_type?: DashboardRole;
  internship_placement_id?: number;
}

export interface DashboardAnnouncement {
  id: number;
  title: string;
  content: string;
  created_at: string;
}

export interface DashboardBase<Role extends DashboardRole> {
  role: Role;
  announcements: DashboardAnnouncement[];
  unread_notifications_count: number;
}

/**
 * `day` berupa singkatan hari bahasa Inggris (7 hari terakhir).
 */
export interface AttendanceTrendDay {
  day: string;
  present: number;
  late: number;
  absent: number;
}

export type DashboardActivityType = 'journal' | 'attendance' | 'leave';

export interface DashboardActivity {
  id: number;
  type: DashboardActivityType;
  user: string | null;
  action: string;
  created_at: string | null;
  time: string;
}
