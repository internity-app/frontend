import { Student } from "./student";
import { Company } from "./company";
import { CompanyBranch } from "./companyBranch";
import { CompanySupervisor } from "./companySupervisor";
import { SchoolAssessmentTemplate } from "./school-assessment";
import { SchoolSupervisor } from "./school";
import { WorkSchedule } from "./workSchedule";

export interface InternshipPlacement {
  id: number;
  student_id: number;
  student: Student;
  company_id?: number | null;
  company?: Company | null;
  company_branch_id?: number | null;
  company_branch?: CompanyBranch | null;
  school_supervisor_id?: number | null;
  school_supervisor?: SchoolSupervisor | null;
  company_supervisor_id?: number | null;
  company_supervisor?: CompanySupervisor | null;
  default_work_schedule_id?: number | null;
  default_work_schedule?: WorkSchedule | null;
  internship_period_id?: number;
  internship_period?: { id?: number; name?: string; [key: string]: unknown } | null;
  placement_type?: string;
  status: string;
  status_reason?: string | null;
  start_date: string;
  end_date: string;
  actual_end_date?: string | null;
  continued_from_placement_id?: number | null;
  created_at?: string;
  notes?: string | null;
  school_assessment_template?: SchoolAssessmentTemplate | null;
  assessment_template?: SchoolAssessmentTemplate | null;
  school_assessment_template_id?: number | null;
  company_assessment_template?: SchoolAssessmentTemplate | null;
  school_assessments?: Array<{ id?: number; total_score?: number; [key: string]: unknown }>;
  company_assessments?: Array<{ id?: number; total_score?: number; [key: string]: unknown }>;
  school_score?: number | null;
  company_score?: number | null;
}

export type Placement = InternshipPlacement;

export interface StudentSchedule {
  id: number;
  student_id: number;
  work_schedule_id: number;
  is_active: boolean;
}

export interface StudentOverride {
  id: number;
  internship_placement_id: number;
  schedule_date: string;
  schedule_name: string;
  notes?: string;
}

export interface UpdateAllocationPayload {
  company_branch_id: number;
  company_supervisor_id: number;
  default_work_schedule_id: number;
  status?: string | null;
  status_reason?: string | null;
}

export interface StorePlacementPayload {
  internship_period_id: number;
  student_id: number;
  company_id?: number | null;
  company_branch_id?: number | null;
  company_supervisor_id?: number | null;
  school_supervisor_id: number;
  school_assessment_template_id: number;
  placement_type: string;
  default_work_schedule_id?: number | null;
  start_date: string;
  end_date: string;
  status?: string | null;
  notes?: string | null;
  status_reason?: string | null;
  continued_from_placement_id?: number | null;
}

export interface UpdatePlacementPayload extends Partial<StorePlacementPayload> {
  actual_end_date?: string | null;
}
