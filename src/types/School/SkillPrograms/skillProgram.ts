export interface SkillProgram {
  id: number;
  school_id?: number | null;
  code: string;
  name: string;
  description: string | null;
  created_at: string | null;
}

export interface SkillProgramOption {
  id: number;
  code: string;
  name: string;
}

export interface SkillProgramFilters {
  page?: number;
  per_page?: number;
  search?: string;
}

export interface CreateSkillProgramPayload {
  code: string;
  name: string;
  description?: string | null;
}

export type UpdateSkillProgramPayload = CreateSkillProgramPayload;
