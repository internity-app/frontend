export interface AcademicYear {
  id: number;
  name: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AcademicYearPayload {
  name: string;
  is_active: boolean;
}