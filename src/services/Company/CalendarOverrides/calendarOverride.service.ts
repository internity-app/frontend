import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  CalendarOverride,
  CalendarOverrideFilters,
  CalendarOverridePayload,
  UpdateCalendarOverridePayload,
} from '@/types/Company/CalendarOverrides/calendarOverride';

export const CalendarOverrideService = {
  getOverrides: async (params?: CalendarOverrideFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<CalendarOverride>>>('v1/company/branch-calendar-overrides', { params });
    return response.data;
  },

  getOverrideById: async (id: number) => {
    const response = await api.get<ApiResponse<CalendarOverride>>(`v1/company/branch-calendar-overrides/${id}`);
    return response.data;
  },

  createOverride: async (payload: CalendarOverridePayload) => {
    const response = await api.post<ApiResponse<CalendarOverride>>('v1/company/branch-calendar-overrides', payload);
    return response.data;
  },

  updateOverride: async (id: number, payload: UpdateCalendarOverridePayload) => {
    const response = await api.put<ApiResponse<CalendarOverride>>(`v1/company/branch-calendar-overrides/${id}`, payload);
    return response.data;
  },

  deleteOverride: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/company/branch-calendar-overrides/${id}`);
    return response.data;
  },
};
