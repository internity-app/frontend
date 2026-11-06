export const COACHING_MONITORING_CATEGORIES = ['Pengantaran', 'Monitoring', 'Pembinaan', 'Penjemputan'] as const;
export type CoachingMonitoringCategory = typeof COACHING_MONITORING_CATEGORIES[number];

export const COACHING_MONITORING_MAX_ATTACHMENTS = 5;
export const COACHING_MONITORING_MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024;
export const COACHING_MONITORING_ATTACHMENT_TYPES = ['image/jpeg', 'image/png'];

export interface CoachingMonitoringAttachment {
  id: number;
  file_path: string;
  file_name: string | null;
  mime_type: string | null;
  file_size: number;
}

export interface CoachingMonitoring {
  id: number;
  internship_placement_id: number;
  created_by: number | null;
  creator_name: string | null;
  student_name: string | null;
  class_name: string | null;
  company_name: string | null;
  category: CoachingMonitoringCategory;
  content: string;
  follow_up: string | null;
  attachments: CoachingMonitoringAttachment[];
  created_at: string | null;
  updated_at: string | null;
}

export interface CoachingMonitoringFilters {
  page?: number;
  per_page?: number;
  search?: string;
  category?: string;
  internship_period_id?: number;
  internship_placement_id?: number;
}

export interface CoachingMonitoringPayload {
  internship_placement_id: number;
  category: CoachingMonitoringCategory;
  content: string;
  follow_up?: string;
  attachments?: File[];
}

/**
 * `attachments` yang dikirim menggantikan seluruh foto lama; bila tidak dikirim, foto lama tetap.
 */
export interface CoachingMonitoringUpdatePayload {
  category?: CoachingMonitoringCategory;
  content?: string;
  follow_up?: string;
  attachments?: File[];
}

export interface CoachingMonitoringFilterOptions {
  categories: Array<{ value: string; label: string }>;
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
}
