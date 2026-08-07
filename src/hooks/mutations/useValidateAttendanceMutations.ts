import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useVerifyAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number | string; data: Record<string, unknown> }) => {
      return await attendanceService.verifyAttendance(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["validate"] });
      queryClient.invalidateQueries({ queryKey: ["attendances"] });
      toast.success("Status verifikasi presensi berhasil disimpan.");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useForceCheckoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number | string; data?: Record<string, unknown> }) => {
      return await attendanceService.forceCheckout(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["validate"] });
      queryClient.invalidateQueries({ queryKey: ["attendances"] });
      toast.success("Presensi siswa berhasil dicheckout paksa.");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
