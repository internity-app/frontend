import type { SchoolAnnouncement } from '@/types/School/Announcements/announcement';

export type DashboardRole = 'student' | 'guardian' | 'company' | 'school' | 'admin';

export const DASHBOARD_ROLE_OPTIONS: DashboardRole[] = ['admin', 'school', 'company', 'student', 'guardian'];

export interface DashboardParams {
  period_id?: number;
  role_type?: DashboardRole;
  internship_placement_id?: number;
}

export type DashboardAnnouncement = Pick<
  SchoolAnnouncement,
  'id' | 'title' | 'content' | 'type' | 'creator' | 'published_at' | 'expires_at' | 'created_at'
>;

export interface DashboardBase<Role extends DashboardRole> {
  role: Role;
  announcements: DashboardAnnouncement[];
  unread_notifications_count: number;
}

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
