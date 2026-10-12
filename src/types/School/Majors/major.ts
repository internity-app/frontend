export interface MajorHeadOf {
  id: number;
  full_name: string | null;
  employee_number: string;
}

export interface Major {
  id: number;
  code: string;
  name: string;
  description: string | null;
  head_of_major: MajorHeadOf | null;
  created_at: string;
}

export interface CreateMajorPayload {
  code: string;
  name: string;
  description?: string | null;
  head_of_major_id?: number | null;
}

export interface UpdateMajorPayload {
  code: string;
  name: string;
  description?: string | null;
  head_of_major_id?: number | null;
}
