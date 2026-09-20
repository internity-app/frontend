import { User } from "@/types/global/user";
import { Major } from "@/types/school/major";

interface HomeroomTeacher {
  id: number;
  full_name?: string;
  employee_number?: string;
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

export interface ClassPayload {
  level: string | number;
  name: string;
  major_id: number;
  homeroom_teacher_id?: number | null;
}
export type ClassItem = ClassModel;