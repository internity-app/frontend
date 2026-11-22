import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  Guardian,
  GuardianFilters,
  GuardianPayload,
  GuardianStudent,
  AttachGuardianStudentsPayload,
  ClassPairingStatus,
  PairingShareUrlPayload,
  PairingShareUrlResult,
} from '@/types/School/Guardians/guardian';

export const GuardianService = {
  getGuardians: async (params?: GuardianFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Guardian>>>('v1/school/guardians', { params });
    return response.data;
  },

  getGuardianById: async (id: number) => {
    const response = await api.get<ApiResponse<Guardian>>(`v1/school/guardians/${id}`);
    return response.data;
  },

  createGuardian: async (payload: GuardianPayload) => {
    const response = await api.post<ApiResponse<Guardian>>('v1/school/guardians', payload);
    return response.data;
  },

  updateGuardian: async (id: number, payload: Partial<GuardianPayload>) => {
    const response = await api.put<ApiResponse<Guardian>>(`v1/school/guardians/${id}`, payload);
    return response.data;
  },

  deleteGuardian: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/guardians/${id}`);
    return response.data;
  },

  getGuardianStudents: async (id: number) => {
    const response = await api.get<ApiResponse<GuardianStudent[]>>(`v1/school/guardians/${id}/students`);
    return response.data;
  },

  getStudentGuardians: async (studentId: number) => {
    const response = await api.get<ApiResponse<Guardian[]>>(`v1/school/students/${studentId}/guardians`);
    return response.data;
  },

  attachStudents: async (id: number, payload: AttachGuardianStudentsPayload) => {
    const response = await api.post<ApiResponse<GuardianStudent[]>>(`v1/school/guardians/${id}/students`, payload);
    return response.data;
  },

  detachStudent: async (id: number, studentId: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/guardians/${id}/students/${studentId}`);
    return response.data;
  },

  getClassPairingStatuses: async (classId: number) => {
    const response = await api.get<ApiResponse<ClassPairingStatus[]>>(`v1/school/classes/${classId}/student-pairing-statuses`);
    return response.data;
  },

  generatePairingShareUrl: async (studentId: number, payload: PairingShareUrlPayload) => {
    const response = await api.post<ApiResponse<PairingShareUrlResult>>(`v1/school/students/${studentId}/pairing-tokens/share-url`, payload);
    return response.data;
  },

  revokeStudentGuardian: async (studentId: number, guardianId: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/students/${studentId}/guardians/${guardianId}`);
    return response.data;
  }
};
