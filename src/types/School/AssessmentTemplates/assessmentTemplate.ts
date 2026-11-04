import type { BadgeVariants } from '@/components/ui/badge';

export type AssessorMode = 'school' | 'company' | 'all';
export type AssessorSide = 'school' | 'company';

export const ASSESSOR_MODES: AssessorMode[] = ['school', 'company', 'all'];
export const ASSESSOR_SIDES: AssessorSide[] = ['school', 'company'];

export const ASSESSOR_SIDE_VARIANTS: Record<AssessorSide, BadgeVariants['variant']> = {
  school: 'navy',
  company: 'teal',
};

/** Simpul pohon komponen: hanya daun (children kosong) yang dinilai. */
export interface AssessmentComponent {
  id: number;
  name: string;
  assessor: AssessorSide;
  weight: number;
  display_order: number;
  children: AssessmentComponent[];
}

export interface AssessmentTemplate {
  id: number;
  school_id: number;
  internship_period_id: number;
  internship_period?: { id: number; name: string } | null;
  name: string;
  description: string | null;
  weight: number;
  assessor_mode: AssessorMode;
  is_all_majors: boolean;
  is_all_companies: boolean;
  is_active: boolean;
  has_assessments: boolean;
  majors?: Array<{ id: number; name: string }>;
  companies?: Array<{ id: number; name: string }>;
  components?: AssessmentComponent[];
  created_at: string | null;
  updated_at: string | null;
}

export interface AssessmentTemplateFilters {
  page?: number;
  per_page?: number;
  search?: string;
  internship_period_id?: number;
  assessor_mode?: AssessorMode;
  is_active?: boolean;
  major_id?: number;
  company_id?: number;
}

/** `assessor` hanya dikirim pada komponen utama saat mode 'all'. */
export interface AssessmentTemplateComponentPayload {
  id?: number;
  name: string;
  assessor?: AssessorSide;
  weight: number;
  display_order?: number;
  children?: AssessmentTemplateComponentPayload[];
}

export interface AssessmentTemplatePayload {
  name: string;
  description?: string | null;
  weight: number;
  internship_period_id: number;
  assessor_mode: AssessorMode;
  is_all_majors: boolean;
  major_ids?: number[];
  is_all_companies: boolean;
  company_ids?: number[];
  is_active: boolean;
  components: AssessmentTemplateComponentPayload[];
}

export interface AssessmentTemplateStatusPayload {
  is_active: boolean;
}

export interface AssessmentTemplateFormOptions {
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  majors: Array<{ id: number; name: string }>;
  companies: Array<{ id: number; name: string }>;
}
