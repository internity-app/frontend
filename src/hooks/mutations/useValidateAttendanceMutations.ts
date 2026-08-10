import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";

export function useVerifyAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, { id: number | string; data: Record<string, unknown> }>({
    mutationFn: async ({ id, data }: { id: number | string; data: Record<string, unknown> }) => {
      return await attendanceService.verifyAttendance(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      toast.success("Status verifikasi presensi berhasil disimpan.");
    },
  });
}

export function useForceCheckoutMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, { id: number | string; data?: Record<string, unknown> }>({
    mutationFn: async ({ id, data }: { id: number | string; data?: Record<string, unknown> }) => {
      return await attendanceService.forceCheckout(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      toast.success("Presensi siswa berhasil dicheckout paksa.");
    },
  });
}
