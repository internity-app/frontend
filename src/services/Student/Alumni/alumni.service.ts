import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { Certificate } from '@/types/Student/Certificates/certificate';
import type { AlumniProfile, StoreAlumniTracerPayload, TracerStudy } from '@/types/Student/Alumni/alumni';

export const AlumniPortalService = {
  getProfile: async () => {
    const response = await api.get<ApiResponse<AlumniProfile>>('v1/student/alumni/profile');
    return response.data;
  },

  // Seluruh sertifikat milik siswa (tanpa paginasi, semua status)
  getCertificates: async () => {
    const response = await api.get<ApiResponse<Certificate[]>>('v1/student/alumni/certificates');
    return response.data;
  },

  // `data` bernilai null bila belum pernah mengisi tracer study
  getLatestTracer: async () => {
    const response = await api.get<ApiResponse<TracerStudy | null>>('v1/student/alumni/tracer-study');
    return response.data;
  },

  submitTracer: async (payload: StoreAlumniTracerPayload) => {
    const response = await api.post<ApiResponse<TracerStudy>>('v1/student/alumni/tracer-study', payload);
    return response.data;
  },
};
