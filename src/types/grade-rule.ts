export interface GradeRule {
  id: number;
  min_score: number;
  max_score: number;
  predicate: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface GradeRulePayload {
  min_score: number;
  max_score: number;
  predicate: string;
  description?: string | null;
}
