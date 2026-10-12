// DocumentationCategory di backend
export type DocumentationCategory = 'Activity' | 'Presentation' | 'Event' | 'Report';

export const DOCUMENTATION_CATEGORY_OPTIONS: DocumentationCategory[] = ['Activity', 'Presentation', 'Event', 'Report'];

export const DOCUMENTATION_CATEGORY_LABELS: Record<DocumentationCategory, string> = {
  Activity: 'Kegiatan',
  Presentation: 'Presentasi',
  Event: 'Acara',
  Report: 'Laporan',
};

export interface DocumentationAttachment {
  id: number;
  file_path: string;
  file_name: string | null;
  file_size: number | null;
}

/** Mengikuti DocumentationResource. */
export interface Documentation {
  id: number;
  internship_placement_id: number;
  student_name: string | null;
  category: DocumentationCategory;
  title: string;
  description: string | null;
  attachment: DocumentationAttachment | null;
  created_at: string | null;
  updated_at: string | null;
}

// DocumentationController::index (student/documentations)
export interface DocumentationFilters {
  page?: number;
  per_page?: number;
  search?: string;
  category?: DocumentationCategory;
  internship_placement_id?: number;
}

/** StoreDocumentationRequest. Siswa: penempatan aktif diambil backend; akun pembimbing wajib mengirim internship_placement_id. */
export interface DocumentationPayload {
  internship_placement_id?: number;
  category: DocumentationCategory;
  title: string;
  description?: string | null;
  attachment_file?: File | null;
}

/** UpdateDocumentationRequest: seluruh field opsional. */
export type UpdateDocumentationPayload = Partial<DocumentationPayload>;

export const DOCUMENTATION_MAX_FILE_SIZE = 10 * 1024 * 1024;
export const DOCUMENTATION_FILE_ACCEPT = 'image/jpeg,image/png,application/pdf,.doc,.docx';
export const DOCUMENTATION_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx'];
export const DOCUMENTATION_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png'];
