export type FollowUpCategory = "Recommendation" | "Coaching" | "Note" | "Evaluation";
export type FollowUpStatusType = "Completed" | "Pending";

export interface FollowUp {
  id: number;
  internship_placement_id: number;
  student_name?: string;
  class_name?: string;
  company_name?: string;
  category: FollowUpCategory;
  content: string;
  status: FollowUpStatusType | string;
  created_by: number;
  creator_name?: string;
  created_at: string;
  updated_at: string;
}

export interface StoreFollowUpPayload {
  internship_placement_id: number | string;
  category: string;
  content: string;
  status?: string;
}

export interface UpdateFollowUpPayload {
  internship_placement_id?: number | string;
  category?: string;
  content?: string;
  status?: string;
}
