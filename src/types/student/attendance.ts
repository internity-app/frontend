import { InternshipPlacement } from "@/types/school/placement";

export interface Attendance {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  student_schedule_id?: number | null;
  check_in_at?: string | null;
  check_out_at?: string | null;
  attendance_status: "Present" | "Late" | "Leave" | "Absent" | string;
  proposed_status?: string | null;
  attendance_location?: string | null;
  verification_status: string;
  is_mock_location?: boolean;
  check_in_latitude?: string | null;
  check_in_longitude?: string | null;
  check_out_latitude?: string | null;
  check_out_longitude?: string | null;
  check_in_file_id?: number | null;
  check_in_file_path?: string | null;
  check_in_file_url?: string | null;
  check_in_file?: {
    id: number;
    file_path: string;
    file_name: string;
    file_size?: number | null;
  } | null;
  check_out_file_id?: number | null;
  check_out_file_path?: string | null;
  check_out_file_url?: string | null;
  check_out_file?: {
    id: number;
    file_path: string;
    file_name: string;
    file_size?: number | null;
  } | null;
  geofence_id?: number | null;
  distance_meter?: number | string | null;
  is_inside_geofence?: boolean | null;
  is_overtime: boolean;
  notes?: string | null;
  check_in_notes?: string | null;
  check_out_notes?: string | null;
  attendance_date?: string | null;
  created_at?: string;
}

export interface CheckInPayload {
  latitude: number | string;
  longitude: number | string;
  attendance_location?: string;
  geofence_id?: number;
  notes?: string;
  selfie_image?: File;
  file_id?: number;
}

export interface CheckOutPayload {
  latitude: number | string;
  longitude: number | string;
  attendance_location?: string;
  notes?: string;
  selfie_image?: File;
  file_id?: number;
}

export interface VerifyAttendancePayload {
  verification_status: "Approved" | "Rejected" | "Pending";
  notes?: string;
  is_overtime?: boolean;
}

export interface ForceCheckoutPayload {
  check_out_time?: string;
  check_out_at?: string;
  notes?: string;
}

export interface ManualAttendancePayload {
  internship_placement_id?: number;
  student_id?: number;
  date?: string;
  attendance_date?: string;
  check_in_at?: string;
  check_out_at?: string;
  notes?: string;
}

export interface AttendancePayload {
  attendance_location: string;
  latitude: number | string;
  longitude: number | string;
  selfie_image?: File;
  file_id?: number;
  notes?: string;
}

export interface TodayAttendanceResponse {
  schedule_date: string;
  placement_type: string;
  geofences: {
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    radius_meter: number;
  }[];
  work_schedule: {
    name: string;
    work_start_time: string;
    work_end_time: string;
    late_after: string;
  } | null;
  attendance: Attendance | null;
}
export type VerificationStatus = "Pending" | "Approved" | "Rejected";
export type AttendanceRecord = Attendance;