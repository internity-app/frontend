// Mirrors GradeRuleResource
export interface GradeRule {
  id: number;
  min_score: number;
  max_score: number;
  predicate: string;
  description: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface GradeRulePayload {
  min_score: number;
  max_score: number;
  predicate: string;
  description?: string | null;
}
