import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AttendanceService } from '@/services/Student/Attendances/attendance.service';
import { saveDownloadedFile } from '@/lib/file';
import type {
  AttendanceExportPdfParams,
  BulkVerifyAttendancePayload,
  CheckInPayload,
  CheckOutPayload,
  ManualAttendancePayload,
  VerifyAttendancePayload,
} from '@/types/Student/Attendances/attendance';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

const invalidateRelated = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['student-attendances'] });
  queryClient.invalidateQueries({ queryKey: ['student-schedules'] });
  queryClient.invalidateQueries({ queryKey: ['dashboard'] });
};

export const useCheckInMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CheckInPayload) => AttendanceService.checkIn(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useCheckOutMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CheckOutPayload) => AttendanceService.checkOut(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useVerifyAttendanceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: VerifyAttendancePayload }) => AttendanceService.verifyAttendance(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useBulkVerifyAttendanceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkVerifyAttendancePayload) => AttendanceService.bulkVerifyAttendances(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useManualAttendanceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ManualAttendancePayload) => AttendanceService.storeManual(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useExportStudentAttendancePdfMutation = () => {
  return useMutation({
    mutationFn: (params: AttendanceExportPdfParams) => AttendanceService.exportPdf(params),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError,
  });
};
