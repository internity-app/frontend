import { AcademicYear } from "@/types/school/academicYear";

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

export interface InternshipPeriodPayload {
  academic_year_id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  description?: string;
}