import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { WeeklyApprovalService } from '@/services/Student/WeeklyApprovals/weeklyApproval.service';
import type { SignWeeklyApprovalPayload } from '@/types/Student/WeeklyApprovals/weeklyApproval';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useSignWeeklyApprovalMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: SignWeeklyApprovalPayload }) => WeeklyApprovalService.signWeeklyApproval(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-weekly-approvals'] });
      // Persetujuan penuh menyetujui absensi dan jurnal pada minggu tersebut
      queryClient.invalidateQueries({ queryKey: ['student-daily-reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
