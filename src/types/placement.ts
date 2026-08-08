import { Student } from "./student";
import { Company, CompanyBranch, CompanySupervisor } from "./company";
import { AssessmentTemplate } from "./assessment";
import { SchoolSupervisor } from "./school";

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
  default_work_schedule?: Record<string, unknown> | null;
  internship_period_id?: number;
  internship_period?: { id?: number; name?: string; [key: string]: unknown } | null;
  placement_type?: string;
  status: string;
  start_date: string;
  end_date: string;
  notes?: string | null;
  school_assessment_template?: AssessmentTemplate | null;
  assessment_template?: AssessmentTemplate | null;
  school_assessment_template_id?: number | null;
  company_assessment_template?: AssessmentTemplate | null;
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
