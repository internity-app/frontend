import { User } from "./auth";

export interface AcademicYear {
  id: number;
  name: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface InternshipPeriod {
  id: number;
  academic_year?: AcademicYear;
  name: string;
  start_date: string;
  end_date: string;
  description?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface HeadOfMajor {
  id: number;
  full_name?: string;
  employee_number?: string;
}

export interface HomeroomTeacher {
  id: number;
  full_name?: string;
  employee_number?: string;
}

export interface Major {
  id: number;
  name: string;
  code?: string;
  description?: string;
  head_of_major_id?: number | null;
  head_of_major?: HeadOfMajor | User | null;
  created_at?: string;
}

export interface ClassModel {
  id: number;
  name: string;
  major_id?: number;
  major?: Major;
  level?: string | number;
  homeroom_teacher_id?: number | null;
  homeroom_teacher?: HomeroomTeacher | User | null;
  created_at?: string;
}

export type ClassItem = ClassModel;

export interface SchoolSupervisor {
  id: number;
  user_id: number;
  user: User;
  employee_number?: string;
  position?: string;
  created_at?: string;
  roles?: string[];
  full_name?: string;
  majors?: Major[];
  homeroom_class?: ClassModel;
}

export interface CreateAcademicYearPayload {
  name: string;
  is_active: boolean;
}

export interface UpdateAcademicYearPayload {
  name: string;
  is_active: boolean;
}

export interface InternshipPeriodPayload {
  academic_year_id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  description?: string;
}

export interface CreateMajorPayload {
  code: string;
  name: string;
  description?: string;
  head_of_major_id?: number | null;
}

export interface UpdateMajorPayload {
  code: string;
  name: string;
  description?: string;
  head_of_major_id?: number | null;
}

export interface CreateClassPayload {
  level: string | number;
  name: string;
  major_id: number;
  homeroom_teacher_id?: number | null;
}

export interface UpdateClassPayload {
  level: string | number;
  name: string;
  major_id: number;
  homeroom_teacher_id?: number | null;
}
