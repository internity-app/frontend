import { InternshipPlacement } from "./placement";
import { User } from "./user";

export type FollowUpCategory = "Recommendation" | "Coaching" | "Note" | "Evaluation";
export type FollowUpStatusType = "Completed" | "Pending";

export interface FollowUp {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  student_name?: string;
  student?: { full_name?: string; student_number?: string };
  supervisor?: { full_name?: string; employee_number?: string };
  company_name?: string;
  class_name?: string;
  category: FollowUpCategory;
  content: string;
  notes?: string;
  follow_up_plan?: string;
  status: FollowUpStatusType | string;
  created_by: number;
  creator_name?: string;
  created_by_user?: User;
  created_at: string;
  updated_at: string;
}
