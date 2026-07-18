import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useVerifyAttendanceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: { verification_status: string; is_overtime?: boolean; notes?: string; check_out_time?: string } }) => {
      const res = await api.post(`/v1/student/attendance/${id}/verify`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendances"] });
      queryClient.invalidateQueries({ queryKey: ["attendanceReport"] });
    }
  });
};
