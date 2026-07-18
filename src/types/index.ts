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
  profile?: any;
  signature_file_id?: number | null;
  signature?: any;
}

// RBAC Module Type Definitions
export interface RoleAdmin {
  id: number;
  name: string;
  role_type?: string;
  description?: string;
  users_count: number;
  permissions_count: number;
  permissions?: any[];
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

export interface InternshipPlacement {
  id: number;
  student_id: number;
  student: Student;
  company_id: number;
  company_branch_id?: number;
  company_branch?: CompanyBranch;
  status: "Active" | "Completed" | "Terminated";
  start_date: string;
  end_date: string;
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