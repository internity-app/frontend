import api from '@/plugins/axios';
import type { ApiPaginationResponse, ApiResponse } from '@/types/api';
import type {
  CoachingMonitoring,
  CoachingMonitoringFilters,
  CoachingMonitoringFilterOptions,
  CoachingMonitoringPayload,
  CoachingMonitoringUpdatePayload,
} from '@/types/School/CoachingMonitoring/coachingMonitoring';

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

const toFormData = (payload: CoachingMonitoringUpdatePayload | CoachingMonitoringPayload) => {
  const formData = new FormData();
  const { attachments, ...fields } = payload;

  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    formData.append(key, String(value));
  }
  for (const file of attachments ?? []) {
    formData.append('attachments[]', file);
  }
  return formData;
};

export const CoachingMonitoringService = {
  /**
   * CoachingMonitoringController::index membungkus paginator dengan successResponse(Resource::collection(...)),
   * jadi `data` hanya array item tanpa meta/links.
   */
  getCoachingMonitoring: async (params?: CoachingMonitoringFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<CoachingMonitoring>>>('v1/school/coaching-monitoring', { params });
    return response.data;
  },

  getCoachingMonitoringById: async (id: number) => {
    const response = await api.get<ApiResponse<CoachingMonitoring>>(`v1/school/coaching-monitoring/${id}`);
    return response.data;
  },

  createCoachingMonitoring: async (payload: CoachingMonitoringPayload) => {
    const response = await api.post<ApiResponse<CoachingMonitoring>>('v1/school/coaching-monitoring', toFormData(payload), MULTIPART);
    return response.data;
  },

  /**
   * PHP tidak membaca multipart pada PUT, jadi pembaruan dikirim sebagai POST dengan _method=PUT.
   */
  updateCoachingMonitoring: async (id: number, payload: CoachingMonitoringUpdatePayload) => {
    const formData = toFormData(payload);
    formData.append('_method', 'PUT');
    const response = await api.post<ApiResponse<CoachingMonitoring>>(`v1/school/coaching-monitoring/${id}`, formData, MULTIPART);
    return response.data;
  },

  deleteCoachingMonitoring: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/coaching-monitoring/${id}`);
    return response.data;
  },

  getFilterOptions: async () => {
    const response = await api.get<ApiResponse<CoachingMonitoringFilterOptions>>('v1/school/coaching-monitoring/filter-options');
    return response.data;
  }
};
