import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { ConnectedGuardian, StudentPairingToken } from '@/types/Student/Pairing/pairing';

export const StudentPairingService = {
  // `data` bernilai null bila belum ada kode aktif
  getActiveToken: async () => {
    const response = await api.get<ApiResponse<StudentPairingToken | null>>('v1/student/pairing-tokens/active');
    return response.data;
  },

  generateToken: async () => {
    const response = await api.post<ApiResponse<StudentPairingToken>>('v1/student/pairing-tokens');
    return response.data;
  },

  // GuardianResource::collection tanpa paginasi
  getGuardians: async () => {
    const response = await api.get<ApiResponse<ConnectedGuardian[]>>('v1/student/guardians');
    return response.data;
  },
};
