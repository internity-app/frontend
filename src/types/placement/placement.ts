import { Student } from "../school/student";
import { Company } from "../company/company";
import { CompanyBranch } from "../company/companyBranch";
import { CompanySupervisor } from "../company/companySupervisor";
import { SchoolAssessmentTemplate } from "../assessment/schoolAssessmentTemplate";
import { SchoolAssessment } from "../assessment/schoolAssessment";
import { SchoolSupervisor } from "../school/schoolSupervisor";
import { InternshipPeriod } from "../school/internshipPeriod";
import { WorkSchedule } from "../company/workSchedule";
import { CompanyAssessment } from "../assessment/companyAssessment";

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
  internship_period?: InternshipPeriod | null;
  placement_type?: string;
  school_name?: string | null;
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
  school_assessments?: SchoolAssessment[];
  company_assessments?: CompanyAssessment[];
  school_score?: number | null;
  company_score?: number | null;
}

export interface PlacementPayload {
  internship_period_id?: number;
  student_id?: number;
  company_id?: number | null;
  company_branch_id?: number | null;
  company_supervisor_id?: number | null;
  school_supervisor_id?: number;
  school_assessment_template_id?: number;
  placement_type?: string;
  default_work_schedule_id?: number | null;
  start_date?: string;
  end_date?: string;
  status?: string | null;
  notes?: string | null;
  status_reason?: string | null;
  continued_from_placement_id?: number | null;
  actual_end_date?: string | null;
}
export type Placement = InternshipPlacement;
export type StorePlacementPayload = PlacementPayload;
export type UpdatePlacementPayload = PlacementPayload;
export type UpdateAllocationPayload = PlacementPayload;