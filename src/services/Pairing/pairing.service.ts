import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  ClaimPairingPayload,
  ClaimPairingResult,
  PairingPreview,
  RegisterGuardianPayload,
  RegisterGuardianResult,
} from '@/types/Pairing/pairing';

export const PairingService = {
  getPreview: async (code: string) => {
    const response = await api.get<ApiResponse<PairingPreview>>(`v1/auth/guardian-pairings/${encodeURIComponent(code)}/verify`);
    return response.data;
  },

  registerGuardian: async (code: string, payload: RegisterGuardianPayload) => {
    const response = await api.post<ApiResponse<RegisterGuardianResult>>(`v1/auth/guardian-pairings/${encodeURIComponent(code)}/activate`, payload);
    return response.data;
  },

  claim: async (payload: ClaimPairingPayload) => {
    const response = await api.post<ApiResponse<ClaimPairingResult>>('v1/guardian/pair-student', payload);
    return response.data;
  },
};
