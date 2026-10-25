export type GlobalSearchCategory = 'all' | 'students' | 'companies' | 'classes' | 'majors' | 'announcements' | 'supervisors';

export interface GlobalSearchParams {
  query: string;
  category?: GlobalSearchCategory;
  limit?: number;
}

export interface SearchStudentResult {
  id: number;
  name: string | null;
  student_number: string | null;
  class_name: string | null;
  major_name: string | null;
  type: 'student';
}

export interface SearchCompanyResult {
  id: number;
  name: string;
  email: string | null;
  website: string | null;
  type: 'company';
}

export interface SearchClassResult {
  id: number;
  name: string;
  major_name: string | null;
  type: 'class';
}

export interface SearchMajorResult {
  id: number;
  name: string;
  code: string;
  type: 'major';
}

export interface SearchAnnouncementResult {
  id: number;
  title: string;
  published_at: string | null;
  type: 'announcement';
}

export interface SearchSupervisorResult {
  id: number;
  name: string | null;
  employee_number: string | null;
  type: 'supervisor';
}

export interface GlobalSearchCategories {
  students?: SearchStudentResult[];
  companies?: SearchCompanyResult[];
  classes?: SearchClassResult[];
  majors?: SearchMajorResult[];
  announcements?: SearchAnnouncementResult[];
  supervisors?: SearchSupervisorResult[];
}

export interface GlobalSearchData {
  query: string;
  total_results: number;
  categories: GlobalSearchCategories;
}

export const GLOBAL_SEARCH_MIN_LENGTH = 2;

/** Izin yang dicek backend per kategori (GlobalSearchService); backend tidak punya izin khusus untuk pencarian global. */
export const GLOBAL_SEARCH_CATEGORY_PERMISSIONS: Record<Exclude<GlobalSearchCategory, 'all'>, string> = {
  students: 'students:read',
  companies: 'companies:read',
  classes: 'classes:read',
  majors: 'classes:read',
  announcements: 'announcements:read',
  supervisors: 'school-users:read',
};
