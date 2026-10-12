// Backend enums: App\Enums\FollowUpCategory & FollowUpStatus
export const FOLLOW_UP_CATEGORIES = ['Recommendation', 'Coaching', 'Note', 'Evaluation'] as const;
export const FOLLOW_UP_STATUSES = ['Completed', 'Pending'] as const;
export type FollowUpCategory = typeof FOLLOW_UP_CATEGORIES[number];
export type FollowUpStatus = typeof FOLLOW_UP_STATUSES[number];

export const FOLLOW_UP_CATEGORY_LABELS: Record<FollowUpCategory, string> = {
  Recommendation: 'Rekomendasi',
  Coaching: 'Pembinaan',
  Note: 'Catatan',
  Evaluation: 'Evaluasi',
};

export const FOLLOW_UP_STATUS_LABELS: Record<FollowUpStatus, string> = {
  Completed: 'Selesai',
  Pending: 'Tertunda',
};

// Mirrors FollowUpResource
export interface FollowUp {
  id: number;
  internship_placement_id: number;
  created_by: number | null;
  creator_name: string | null;
  student_name: string | null;
  class_name: string | null;
  company_name: string | null;
  category: FollowUpCategory;
  content: string;
  status: FollowUpStatus;
  created_at: string | null;
  updated_at: string | null;
}

export interface FollowUpFilters {
  page?: number;
  per_page?: number;
  search?: string;
  category?: string;
  status?: string;
  internship_period_id?: number;
  internship_placement_id?: number;
}

export interface FollowUpPayload {
  internship_placement_id: number;
  category: FollowUpCategory;
  content: string;
  status?: FollowUpStatus;
}

// UpdateFollowUpRequest: penempatan tidak dapat diubah
export interface FollowUpUpdatePayload {
  category?: FollowUpCategory;
  content?: string;
  status?: FollowUpStatus;
}

export interface FollowUpFilterOptions {
  categories: Array<{ value: string; label: string }>;
  statuses: Array<{ value: string; label: string }>;
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
}
