export interface Role {
  id: number;
  name: string;
  role_type?: string;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  password?: string;
  phone_number?: string;
  avatar: string | null;
  roles: Role[];
  permissions: string[];
  is_active?: boolean;
  position?: string;
  company_branches?: CompanyBranch[];
  company_id?: number | null;
  company?: Record<string, unknown> | null;
  profile?: Record<string, unknown>;
  signature?: Record<string, unknown>;
  company_supervisor?: Record<string, unknown> | null;
  company_supervisor_id?: number | null;
  signature_file_id?: number | null;
  user?: User;
}

// RBAC Module Type Definitions
export interface RoleAdmin {
  id: number;
  name: string;
  role_type?: string;
  description?: string;
  users_count: number;
  permissions_count: number;
  permissions?: unknown[];
}

export interface PermissionAction {
  id: number;
  code: string;
  action: string;
}

export interface PermissionModule {
  resource: string;
  label: string;
  actions: PermissionAction[];
}

export interface PermissionGroup {
  group: string;
  label: string;
  modules: PermissionModule[];
}

// Domain Model Typings
export interface Student {
  id: number;
  student_number: string;
  user_id: number;
  user: User;
  full_name?: string; // fallback UI key
  class?: {
    id: number;
    name: string;
    major?: {
      id: number;
      name: string;
    };
  };
}

export interface CompanyBranch {
  id: number;
  company_id: number;
  name: string;
  holiday_policy: "AllHolidays" | "NationalHolidaysOnly" | "NoHolidays";
  address?: string;
  latitude?: number;
  longitude?: number;
  geofence_radius?: number;
}



export interface WorkSchedule {
  id: number;
  company_id: number;
  company_branch_id?: number;
  name: string;
  check_in_start: string;
  check_in_end: string;
  check_out_start: string;
  check_out_end: string;
  late_after?: string;
  is_active?: boolean;
  is_monday?: boolean | number;
  is_tuesday?: boolean | number;
  is_wednesday?: boolean | number;
  is_thursday?: boolean | number;
  is_friday?: boolean | number;
  is_saturday?: boolean | number;
  is_sunday?: boolean | number;
}

export interface Attendance {
  id: number;
  student_id: number;
  student?: Student;
  internship_placement_id: number;
  internshipPlacement?: InternshipPlacement;
  check_in_at?: string;
  check_out_at?: string;
  attendance_status: "Present" | "Late" | "Leave" | "Absent";
  verification_status: "Pending" | "Approved" | "Rejected";
  attendance_location?: string;
  is_overtime: boolean;
  notes?: string;
}

// Chat Domain Types
export interface ChatMember {
  id: number;
  full_name: string;
  role_type: string | null;
}

export interface ChatAttachment {
  id: number;
  file_path: string;
  file_name: string;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  sender: ChatMember | null;
  sender_source: "web" | "mobile";
  message: string | null;
  attachment: ChatAttachment | null;
  read_at: string | null;
  created_at: string;
}

export interface ChatRoomLastMessage {
  id: number;
  message: string | null;
  created_at: string;
}

export interface ChatRoom {
  id: number;
  type: "private" | "group";
  created_by: number;
  creator_name: string | null;
  members: ChatMember[];
  last_message: ChatRoomLastMessage | null;
  created_at: string;
}

export interface PaginatedMeta {
  current_page: number;
  from: number;
  last_page: number;
  per_page: number;
  to: number;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}

export interface Company {
  id: number;
  name: string;
  sector?: string;
  description?: string;
  address?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  branches?: CompanyBranch[];
  student_quota?: number;
  quota_remaining?: number;
  partnership_status?: string;
  supervisors?: User[];
  is_active?: boolean;
  created_at?: string;
}

export interface InternshipPlacement {
  id: number;
  student_id: number;
  student: Student;
  company_id: number;
  company?: Company;
  company_branch_id?: number;
  company_branch?: CompanyBranch;
  company_supervisor?: Record<string, any>;
  internship_period?: { id?: number; name?: string; [key: string]: any };
  status: string;
  start_date: string;
  end_date: string;
}

// Questionnaire Domain Types
export interface CompanyQuestionnaireQuestion {
  id?: number;
  question_text: string;
  type: "Options" | "Essay" | "Scale";
  options?: string[];
  is_required?: boolean;
  display_order?: number;
}

export interface CompanyQuestionnaire {
  id: number;
  company_id: number;
  company?: Company;
  title: string;
  is_active: boolean;
  questions?: CompanyQuestionnaireQuestion[];
  created_at?: string;
}

export interface CompanyQuestionnaireAnswer {
  id: number;
  response_id: number;
  question_id: number;
  question_text?: string;
  answer_text: string;
  created_at?: string;
}

export interface CompanyQuestionnaireResponse {
  id: number;
  company_questionnaire_id: number;
  internship_placement_id: number;
  student_id: number;
  student?: Student;
  submitted_at?: string;
  answers?: CompanyQuestionnaireAnswer[];
}

// Feedback Domain Types
export interface FeedbackQuestion {
  id: number;
  question: string;
  question_type: "Options" | "Essay" | "Scale";
  options: string[];
  is_required: boolean;
  display_order: number;
}

export interface Feedback {
  id: number;
  title: string;
  target_role: string;
  is_active: boolean;
  questions: FeedbackQuestion[];
  created_at: string;
}

export interface FeedbackAnswer {
  question_id: number;
  answer_text: string;
}

// Follow-Up Domain Types
export type FollowUpCategory = "Recommendation" | "Coaching" | "Note" | "Evaluation";
export type FollowUpStatusType = "Completed" | "Pending";

export interface FollowUp {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  category: FollowUpCategory;
  content: string;
  status: FollowUpStatusType;
  created_by: number;
  created_by_user?: User;
  created_at: string;
  updated_at: string;
}

// API Envelope & Response Type Standards
export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ApiEnvelope<T = any> {
  status: "success" | "error";
  message?: string;
  data: T;
  meta?: PaginationMeta;
  errors?: Record<string, string[]>;
}

export interface ApiErrorResponse {
  status: "error";
  message: string;
  errors?: Record<string, string[]>;
}

export interface AcademicYear {
  id: number;
  name: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface InternshipPeriod {
  id: number;
  academic_year_id: number;
  academic_year?: AcademicYear;
  name: string;
  start_date: string;
  end_date: string;
  description?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Major {
  id: number;
  name: string;
  code?: string;
}

export interface FileEntry {
  id: number;
  file_name: string;
  file_path: string;
  file_url?: string;
  original_name?: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  type?: string;
  target_type?: string;
  is_active: boolean;
  published_at?: string;
  created_at?: string;
  updated_at?: string;
  created_by?: number;
  author?: User;
  target_major?: Major | null;
  majors?: Major[];
  attachments?: FileEntry[];
  attachment?: FileEntry | string;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  user?: User;
  table_name: string;
  record_id: number;
  action: string;
  old_value?: Record<string, unknown> | null;
  new_value?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}

export interface LoginHistory {
  id: number;
  user_id: number;
  user?: User;
  ip_address?: string | null;
  user_agent?: string | null;
  login_at: string;
  logout_at?: string | null;
  created_at?: string;
}

export interface BranchOverride {
  id: number;
  company_branch_id: number;
  start_date: string;
  end_date: string;
  override_type: string;
  description?: string;
  notes?: string;
  branch_name?: string;
  company_branch?: { name?: string };
}

export interface StudentOverride {
  id: number;
  internship_placement_id: number;
  schedule_date: string;
  schedule_name: string;
  notes?: string;
}

export interface NationalHoliday {
  holiday_date: string;
  is_collective_leave: boolean;
  name: string;
}