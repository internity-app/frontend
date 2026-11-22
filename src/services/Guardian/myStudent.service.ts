import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { MyStudent } from '@/types/Guardian/myStudent';

export const MyStudentService = {
  getMyStudents: async () => {
    const response = await api.get<ApiResponse<MyStudent[]>>('v1/guardian/my-students');
    return response.data;
  },
};
