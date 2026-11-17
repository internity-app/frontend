export interface MajorSkillProgram {
  id: number;
  code: string;
  name: string;
}

export interface MajorHeadOf {
  id: number;
  full_name: string | null;
  employee_number: string;
}

export interface Major {
  id: number;
  school_id?: number | null;
  skill_program_id?: number | null;
  skill_program?: MajorSkillProgram | null;
  code: string;
  name: string;
  description: string | null;
  head_of_major: MajorHeadOf | null;
  created_at: string;
}

export type MajorFilters = {
  per_page?: number;
  search?: string;
};

export interface CreateMajorPayload {
  skill_program_id: number;
  code: string;
  name: string;
  description?: string | null;
  head_of_major_id?: number | null;
}

export interface UpdateMajorPayload {
  skill_program_id: number;
  code: string;
  name: string;
  description?: string | null;
  head_of_major_id?: number | null;
}
