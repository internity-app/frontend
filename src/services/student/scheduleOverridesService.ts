import { api } from "@/lib/api";
import { QueryParams, StudentScheduleResponse, StoreStudentOverridePayload } from "@/types";

export const scheduleOverridesService = {
  getStudentSchedule: async (params?: QueryParams) => {
    return await api.get<StudentScheduleResponse>("/v1/student/schedules", { params });
  },

  getGuardianChildSchedule: async (placementId?: number | string, params?: QueryParams) => {
    const queryParams: QueryParams = { ...params };
    if (placementId) {
      queryParams.placement_id = placementId;
    }
    return await api.get<StudentScheduleResponse>("/v1/student/schedules", { params: queryParams });
  },

  overrideStudentSchedule: async (data: StoreStudentOverridePayload) => {
    return await api.post("/v1/student/schedules/override", data);
  },
};
