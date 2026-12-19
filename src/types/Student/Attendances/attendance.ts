import type { BadgeVariants } from '@/components/ui/badge';
import type { Placement } from '@/types/School/Placements/placement';

export type AttendanceStatus = 'Present' | 'Late' | 'Absent' | 'Leave' | 'Compensation';

export const ATTENDANCE_STATUS_VARIANTS: Record<AttendanceStatus, BadgeVariants['variant']> = {
  Present: 'success',
  Late: 'warning',
  Absent: 'destructive',
  Leave: 'teal',
  Compensation: 'navyOutline',
};

export type AttendanceLocation = 'Office' | 'Field' | 'Remote';

export const ATTENDANCE_LOCATION_OPTIONS: Array<{ value: AttendanceLocation }> = [
  { value: 'Office' },
  { value: 'Field' },
  { value: 'Remote' },
];

export type AttendanceSessionType = 'Regular' | 'Overtime';

export type AttendanceVerificationStatus = 'Pending' | 'Approved' | 'Rejected';

export const ATTENDANCE_VERIFICATION_VARIANTS: Record<AttendanceVerificationStatus, BadgeVariants['variant']> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'destructive',
};

export interface AttendanceFile {
  id: number;
  file_path: string;
  file_name: string | null;
  file_size: number | null;
}

export interface VoidedAttendanceSnapshot {
  check_in_at: string | null;
  check_out_at: string | null;
  check_in_latitude: string | number | null;
  check_in_longitude: string | number | null;
  check_out_latitude: string | number | null;
  check_out_longitude: string | number | null;
  check_in_file_id: number | null;
  check_out_file_id: number | null;
  distance_meter: number | string | null;
  is_inside_geofence: boolean;
  original_attendance_status: AttendanceStatus | null;
  original_notes: string | null;
  voided_at: string | null;
}

export interface Attendance {
  id: number;
  internship_placement_id: number;
  internship_placement?: Placement | null;
  student_schedule_id: number | null;
  check_in_at: string | null;
  check_out_at: string | null;
  check_in_synced_at: string | null;
  check_out_synced_at: string | null;
  attendance_status: AttendanceStatus | null;
  proposed_status: AttendanceStatus | null;
  attendance_location: AttendanceLocation | null;
  verification_status: AttendanceVerificationStatus | null;
  is_mock_location: boolean;
  check_in_latitude: string | number | null;
  check_in_longitude: string | number | null;
  check_out_latitude: string | number | null;
  check_out_longitude: string | number | null;
  check_in_file: AttendanceFile | null;
  check_out_file: AttendanceFile | null;
  distance_meter: number | string | null;
  is_inside_geofence: boolean;
  is_overtime: boolean;
  is_overtime_candidate: boolean;
  session_type: AttendanceSessionType;
  check_in_notes: string | null;
  check_out_notes: string | null;
  overtime_notes: string | null;
  notes: string | null;
  voided_attendance_snapshot: VoidedAttendanceSnapshot | null;
  attendance_date: string | null;
  created_at: string | null;
}

export interface AttendanceGeofence {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  radius_meter: number;
}

type TodayAttendanceRecordKeys = 'proposed_status' | 'attendance_status' | 'attendance_location';

export type TodayAttendanceRecord = Omit<Attendance, TodayAttendanceRecordKeys> & {
  [K in TodayAttendanceRecordKeys]: NonNullable<Attendance[K]>;
};

export interface TodayAttendance {
  schedule_date: string;
  placement_type: string | null;
  geofences: AttendanceGeofence[];
  work_schedule: {
    name: string;
    work_start_time: string;
    work_end_time: string;
    late_after: string;
  } | null;
  attendance: TodayAttendanceRecord | null;
}

export interface AttendanceFilters {
  page?: number;
  per_page?: number;
  search?: string;
  student_id?: number;
  class_id?: number;
  major_id?: number;
  company_id?: number;
  company_branch_id?: number;
  internship_period_id?: number;
  start_date?: string;
  end_date?: string;
  status?: AttendanceStatus;
  internship_placement_id?: number;
}

export type AttendanceExportPdfParams = Pick<AttendanceFilters, 'internship_placement_id' | 'start_date' | 'end_date'>;

export interface TodayAttendanceParams {
  internship_placement_id?: number;
}

export interface AttendanceFilterOptions {
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{
    id: number;
    academic_year_id: number;
    name: string;
    start_date: string;
    end_date: string;
    is_active: boolean;
  }>;
  statuses: Array<{ value: AttendanceStatus; label: string }>;
}

export interface AttendanceFilterOptionsParams {
  academic_year_id?: number;
}

export interface CheckInPayload {
  internship_placement_id?: number;
  latitude: number;
  longitude: number;
  is_mock_location: boolean;
  attendance_location: AttendanceLocation;
  session_type?: AttendanceSessionType;
  notes?: string | null;
  selfie_image: File;
}

export interface CheckOutPayload {
  internship_placement_id?: number;
  latitude: number;
  longitude: number;
  is_mock_location: boolean;
  session_type?: AttendanceSessionType;
  notes?: string | null;
  is_overtime_declared?: boolean;
  overtime_notes?: string | null;
  selfie_image: File;
}

export interface VerifyAttendancePayload {
  verification_status: AttendanceVerificationStatus;
  is_overtime?: boolean;
  notes?: string | null;
  check_out_time?: string | null;
}

export interface BulkVerifyAttendancePayload {
  attendance_ids: number[];
  verification_status: AttendanceVerificationStatus;
  notes?: string | null;
}

export interface ManualAttendancePayload {
  student_id: number;
  internship_placement_id?: number;
  date: string;
  notes?: string | null;
}
