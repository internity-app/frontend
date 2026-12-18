import type { ReportExportFormat } from '@/types/api';
import type { BadgeVariants } from '@/components/ui/badge';

export interface Student {
  id: number;
  user_id: number;
  student_number: string;
  birth_place: string | null;
  birth_date: string | null;
  status: StudentStatus | null;
  full_name: string | null;
  username: string | null;
  email: string | null;
  phone_number: string | null;
  is_active: boolean;
  class: {
    id: number;
    name: string;
    level: number;
    major: { id: number; name: string } | null;
  } | null;
  guardian: {
    id: number;
    full_name: string | null;
    relationship: string | null;
  } | null;
  placements: StudentPlacementSummary[];
  created_at: string | null;
}

export interface StudentPlacementSummary {
  id: number;
  placement_type: string;
  company_name: string | null;
  branch_name: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
}

export type StudentStatus = 'Active' | 'Alumni' | 'Inactive';

export const STUDENT_STATUS_OPTIONS: StudentStatus[] = ['Active', 'Alumni', 'Inactive'];

export const STUDENT_STATUS_VARIANTS: Record<StudentStatus, BadgeVariants['variant']> = {
  Active: 'success',
  Alumni: 'teal',
  Inactive: 'destructive',
};

export interface StudentFilters {
  page?: number;
  per_page?: number;
  search?: string;
  class_id?: number;
  major_id?: number;
  status?: StudentStatus;
  has_active_placement?: boolean;
}

export interface StudentExportParams extends Omit<StudentFilters, 'page' | 'per_page'> {
  format: ReportExportFormat;
}

export interface StudentPayload {
  username: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  password?: string;
  class_id: number;
  student_number: string;
  birth_place: string;
  birth_date: string;
  status?: StudentStatus | null;
}

export type UpdateStudentPayload = Partial<Omit<StudentPayload, 'email'>> & {
  email?: string | null;
  is_active?: boolean;
};
