import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  MonthlyScheduleParams,
  MonthlyStudentSchedule,
  OverrideSchedulePayload,
  PlacementOptionFilters,
  ScheduleFilterOptions,
  SchedulePlacement,
  StudentScheduleWorkSchedule,
  WorkScheduleOptionFilters,
} from '@/types/Company/StudentSchedules/studentSchedule';

export const StudentScheduleService = {
  getMonthlySchedule: async (params: MonthlyScheduleParams) => {
    const response = await api.get<ApiResponse<MonthlyStudentSchedule>>('v1/student/schedules', { params });
    return response.data;
  },

  /** Akun perusahaan: alokasi penempatan perusahaannya sendiri. */
  getAllocatedPlacements: async (params?: PlacementOptionFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<SchedulePlacement>>>('v1/company/allocations', { params });
    return response.data;
  },

  /** Akun sekolah / super admin: seluruh penempatan. */
  getSchoolPlacements: async (params?: PlacementOptionFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<SchedulePlacement>>>('v1/school/placements', { params });
    return response.data;
  },

  getAllocatedPlacementById: async (id: number) => {
    const response = await api.get<ApiResponse<SchedulePlacement>>(`v1/company/allocations/${id}`);
    return response.data;
  },

  getSchoolPlacementById: async (id: number) => {
    const response = await api.get<ApiResponse<SchedulePlacement>>(`v1/school/placements/${id}`);
    return response.data;
  },

  getWorkSchedules: async (params?: WorkScheduleOptionFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<StudentScheduleWorkSchedule>>>('v1/company/work-schedules', { params });
    return response.data;
  },

  getFilterOptions: async () => {
    const response = await api.get<ApiResponse<ScheduleFilterOptions>>('v1/company/work-schedules/filter-options');
    return response.data;
  },

  overrideSchedule: async (payload: OverrideSchedulePayload) => {
    const response = await api.post<ApiResponse<null>>('v1/company/work-schedules/override', payload);
    return response.data;
  },
};
