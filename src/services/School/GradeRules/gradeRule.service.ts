import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { GradeRule, GradeRulePayload } from '@/types/School/GradeRules/gradeRule';

export const GradeRuleService = {
  // GradeRuleController::index mengembalikan seluruh aturan (terurut) tanpa paginasi/pencarian
  getGradeRules: async () => {
    const response = await api.get<ApiResponse<GradeRule[]>>('v1/school/grade-rules');
    return response.data;
  },

  getGradeRuleById: async (id: number) => {
    const response = await api.get<ApiResponse<GradeRule>>(`v1/school/grade-rules/${id}`);
    return response.data;
  },

  createGradeRule: async (payload: GradeRulePayload) => {
    const response = await api.post<ApiResponse<GradeRule>>('v1/school/grade-rules', payload);
    return response.data;
  },

  updateGradeRule: async (id: number, payload: Partial<GradeRulePayload>) => {
    const response = await api.put<ApiResponse<GradeRule>>(`v1/school/grade-rules/${id}`, payload);
    return response.data;
  },

  deleteGradeRule: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/grade-rules/${id}`);
    return response.data;
  }
};
