export interface AcademicYear {
  id: number;
  name: string;
  is_active: boolean;
  created_at: string;
}

export type AcademicYearFilters = {
  per_page?: number;
  search?: string;
};

export interface CreateAcademicYearPayload {
  name: string;
  is_active?: boolean;
}

export interface UpdateAcademicYearPayload {
  name: string;
  is_active?: boolean;
}

export interface InternshipPeriod {
  id: number;
  academic_year: {
    id: number;
    name: string;
    is_active: boolean;
  } | null;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
}

export interface CreateInternshipPeriodPayload {
  academic_year_id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_active?: boolean;
}

export interface UpdateInternshipPeriodPayload {
  academic_year_id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_active?: boolean;
}
