import { api } from "@/lib/api";
import { QueryParams, StudentScheduleResponse, ApiResponse } from "@/types";

export const studentScheduleService = {
  getStudentSchedule: async (params?: QueryParams) => {
    return await api.get<ApiResponse<StudentScheduleResponse>>("/v1/student/schedules", { params });
  },

  getGuardianChildSchedule: async (placementId?: number | string, params?: QueryParams) => {
    const queryParams: QueryParams = { ...params };
    if (placementId) {
      queryParams.placement_id = placementId;
    }
    return await api.get<ApiResponse<StudentScheduleResponse>>("/v1/student/schedules", { params: queryParams });
  },
};
