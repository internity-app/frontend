import type { BadgeVariants } from '@/components/ui/badge';
import type { Placement } from '@/types/School/Placements/placement';

// AttendanceStatus di backend
export type AttendanceStatus = 'Present' | 'Late' | 'Absent' | 'Leave' | 'Compensation';

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  Present: 'Hadir',
  Late: 'Terlambat',
  Absent: 'Alfa',
  Leave: 'Izin / Sakit',
  Compensation: 'Kompensasi',
};

export const ATTENDANCE_STATUS_VARIANTS: Record<AttendanceStatus, BadgeVariants['variant']> = {
  Present: 'success',
  Late: 'warning',
  Absent: 'destructive',
  Leave: 'teal',
  Compensation: 'secondary',
};

// AttendanceLocation di backend
export type AttendanceLocation = 'Office' | 'Field' | 'Remote';

export const ATTENDANCE_LOCATION_OPTIONS: Array<{ value: AttendanceLocation; label: string; description: string }> = [
  { value: 'Office', label: 'Kantor', description: 'Absen di lokasi penempatan (dicek radius geofence).' },
  { value: 'Field', label: 'Lapangan', description: 'Tugas di luar kantor. Catatan wajib diisi.' },
  { value: 'Remote', label: 'Remote / WFH', description: 'Bekerja dari rumah. Catatan wajib diisi.' },
];

export const ATTENDANCE_LOCATION_LABELS: Record<AttendanceLocation, string> = {
  Office: 'Kantor',
  Field: 'Lapangan',
  Remote: 'Remote / WFH',
};

// VerificationStatus di backend
export type AttendanceVerificationStatus = 'Pending' | 'Approved' | 'Rejected';

export const ATTENDANCE_VERIFICATION_LABELS: Record<AttendanceVerificationStatus, string> = {
  Pending: 'Menunggu',
  Approved: 'Disetujui',
  Rejected: 'Ditolak',
};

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

/** Mengikuti AttendanceResource. */
export interface Attendance {
  id: number;
  internship_placement_id: number;
  internship_placement?: Placement | null;
  student_schedule_id: number | null;
  check_in_at: string | null;
  check_out_at: string | null;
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
  geofence_id: number | null;
  distance_meter: number | string | null;
  is_inside_geofence: boolean;
  is_overtime: boolean;
  check_in_notes: string | null;
  check_out_notes: string | null;
  notes: string | null;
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

/** AttendanceService::getTodayAttendanceByStudent (null bila tidak ada penempatan aktif). */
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
  attendance: {
    id: number;
    proposed_status: AttendanceStatus;
    attendance_status: AttendanceStatus;
    attendance_location: AttendanceLocation;
    check_in_at: string | null;
    check_out_at: string | null;
    is_inside_geofence: boolean;
    is_mock_location: boolean;
    distance_meter: number | string | null;
    check_in_notes: string | null;
    check_out_notes: string | null;
    notes: string | null;
  } | null;
}

// AttendanceController::index (siswa otomatis dibatasi ke datanya sendiri)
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
}

// AttendanceService::getFilterOptions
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

/** CheckInRequest (multipart). Selfie: jpg/png maks 5 MB. */
export interface CheckInPayload {
  latitude: number;
  longitude: number;
  is_mock_location: boolean;
  attendance_location: AttendanceLocation;
  notes?: string | null;
  selfie_image: File;
}

/** CheckOutRequest (multipart). */
export interface CheckOutPayload {
  latitude: number;
  longitude: number;
  is_mock_location: boolean;
  notes?: string | null;
  selfie_image: File;
}

/** VerifyAttendanceRequest. `check_out_time` (H:i) mengisi jam pulang siswa yang lupa check-out (hanya saat disetujui). */
export interface VerifyAttendancePayload {
  verification_status: AttendanceVerificationStatus;
  is_overtime?: boolean;
  notes?: string | null;
  check_out_time?: string | null;
}

/** StoreManualAttendanceRequest: jam masuk/pulang diambil backend dari jadwal kerja dan langsung disetujui. */
export interface ManualAttendancePayload {
  student_id: number;
  date: string;
  notes?: string | null;
}
