export interface DailyReport {
  id: number;
  internship_placement_id: number;
  placement_type: string | null;
  student_name: string | null;
  nis: string | null;
  class_name: string | null;
  major_name: string | null;
  company_name: string | null;
  school_supervisor_name: string | null;
  report_date: string;
  start_time: string | null;
  end_time: string | null;
  work_description: string;
  tools: string | null;
  skills: string | null;
  obstacles: string | null;
  solutions: string | null;
  report_status: "Draft" | "Submitted" | "Pending" | "Approved" | "Revision" | "Rejected";
  verified_by: number | null;
  verified_at: string | null;
  verifier: {
    id: number;
    full_name: string;
    signature?: {
      id: number;
      file_path: string;
      file_name: string;
      file_size: number;
    } | null;
  } | null;
  feedback: string | null;
  attachments: {
    id: number;
    file_path: string;
    file_name: string;
    file_size: number;
    mime_type?: string | null;
  }[];
  created_at: string;
  updated_at: string;
}

export interface DailyReportPayload {
  internship_placement_id?: number;
  report_date: string;
  start_time: string;
  end_time: string;
  work_description: string;
  tools?: string;
  skills?: string;
  obstacles?: string;
  solutions?: string;
  attachments?: File[];
}

export type JournalReport = DailyReport;
