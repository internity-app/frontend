export interface Role {
  id: number;
  name: string;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  phone_number?: string;
  avatar: string | null;
  roles: Role[];
  permissions: string[];
  company_id?: number | null;
  company?: Record<string, unknown> | null;
  profile?: Record<string, unknown>;
  signature_file_id?: number | null;
  signature?: Record<string, unknown>;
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
}

export interface CompanyBranch {
  id: number;
  company_id: number;
  name: string;
  holiday_policy: "AllHolidays" | "NationalHolidaysOnly" | "NoHolidays";
  address?: string;
  latitude?: number;
  longitude?: number;
}



export interface WorkSchedule {
  id: number;
  company_id: number;
  name: string;
  check_in_start: string;
  check_in_end: string;
  check_out_start: string;
  check_out_end: string;
  is_active?: boolean;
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
  is_active?: boolean;
}

export interface InternshipPlacement {
  id: number;
  student_id: number;
  student: Student;
  company_id: number;
  company?: Company;
  company_branch_id?: number;
  company_branch?: CompanyBranch;
  status: "Active" | "Completed" | "Terminated";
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