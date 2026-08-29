export interface AttendanceReport {
  id: number;
  student_id: number;
  student_name: string;
  nis: string | null;
  class_name: string;
  major_name: string;
  company_name: string;
  school_supervisor_name: string | null;
  attendance_summary: {
    present: number;
    late: number;
    compensation: number;
    sick: number;
    permission: number;
    dispensation: number;
    alfa: number;
  };
}

export interface AttendanceReportPayload {
  // Read-only report payload
  student_id?: number;
}