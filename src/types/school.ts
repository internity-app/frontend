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
  description?: string;
  head_of_major_id?: number | null;
  head_of_major?: User | Record<string, unknown> | null;
  created_at?: string;
}

export interface ClassModel {
  id: number;
  name: string;
  major_id?: number;
  major?: Major;
  level?: string;
  homeroom_teacher_id?: number | null;
  homeroom_teacher?: User | Record<string, unknown> | null;
}

export interface Student {
  id: number;
  student_number: string;
  nis?: string;
  user_id: number;
  user: User;
  full_name?: string;
  email?: string;
  phone_number?: string;
  status?: string;
  guardian?: Record<string, unknown>;
  major?: Major;
  class?: {
    id: number;
    name: string;
    major?: Major;
  };
}

export interface SchoolSupervisor {
  id: number;
  user_id: number;
  user: User;
  employee_number?: string;
  position?: string;
  created_at?: string;
}

export interface Guardian {
  id: number;
  user_id: number;
  user: User;
  relationship?: string;
  address?: string;
  created_at?: string;
}
