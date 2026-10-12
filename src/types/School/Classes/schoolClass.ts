export interface ClassMajor {
  id: number;
  code: string;
  name: string;
}

export interface ClassTeacher {
  id: number;
  full_name: string | null;
  employee_number: string;
}

export interface SchoolClass {
  id: number;
  name: string;
  level: number;
  major: ClassMajor | null;
  homeroom_teacher: ClassTeacher | null;
  created_at: string;
}

export interface CreateSchoolClassPayload {
  major_id: number;
  name: string;
  level: number;
  homeroom_teacher_id?: number | null;
}

export interface UpdateSchoolClassPayload {
  major_id: number;
  name: string;
  level: number;
  homeroom_teacher_id?: number | null;
}
