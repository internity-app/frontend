export interface DocumentationAttachment {
  id: number;
  file_path: string;
  file_name: string;
  file_size: number;
}

export interface Documentation {
  id: number;
  internship_placement_id?: number | null;
  student_name?: string | null;
  category: "Activity" | "Presentation" | "Event" | "Report";
  title: string;
  description?: string | null;
  attachment?: DocumentationAttachment | null;
  created_at: string;
  updated_at: string;
}
