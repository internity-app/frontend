import api from '@/lib/plugins/axios';
import type { ApiPaginationResponse, ApiResponse } from '@/types/api';
import type {
  CreateSkillProgramPayload,
  SkillProgram,
  SkillProgramFilters,
  SkillProgramOption,
  UpdateSkillProgramPayload,
} from '@/types/School/SkillPrograms/skillProgram';

export const SkillProgramService = {
  async getSkillPrograms(params?: SkillProgramFilters) {
    const response = await api.get<ApiResponse<ApiPaginationResponse<SkillProgram>>>('v1/school/skill-programs', { params });
    return response.data;
  },

  async getSkillProgramOptions() {
    const response = await api.get<ApiResponse<SkillProgramOption[]>>('v1/school/skill-programs', {
      params: { all: true },
    });
    return response.data;
  },

  async getSkillProgramById(id: number) {
    const response = await api.get<ApiResponse<SkillProgram>>(`v1/school/skill-programs/${id}`);
    return response.data;
  },

  async createSkillProgram(payload: CreateSkillProgramPayload) {
    const response = await api.post<ApiResponse<SkillProgram>>('v1/school/skill-programs', payload);
    return response.data;
  },

  async updateSkillProgram(id: number, payload: UpdateSkillProgramPayload) {
    const response = await api.put<ApiResponse<void>>(`v1/school/skill-programs/${id}`, payload);
    return response.data;
  },

  async deleteSkillProgram(id: number) {
    const response = await api.delete<ApiResponse<void>>(`v1/school/skill-programs/${id}`);
    return response.data;
  },
};
