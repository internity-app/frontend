import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { MonthlyStudentSchedule, StudentMonthlyScheduleParams } from '@/types/Student/Schedules/schedule';

export const StudentOwnScheduleService = {
  getMonthlySchedule: async (params: StudentMonthlyScheduleParams) => {
    const response = await api.get<ApiResponse<MonthlyStudentSchedule>>('v1/student/schedules', { params });
    return response.data;
  },
};
