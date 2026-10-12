import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { ClaimPairingPayload, ClaimPairingResult, PairingPreview } from '@/types/Pairing/pairing';

export const PairingService = {
  getPreview: async (code: string) => {
    const response = await api.get<ApiResponse<PairingPreview>>(`v1/pairing/${encodeURIComponent(code)}`);
    return response.data;
  },

  claim: async (payload: ClaimPairingPayload) => {
    const response = await api.post<ApiResponse<ClaimPairingResult>>('v1/guardian/pair-student', payload);
    return response.data;
  },
};
