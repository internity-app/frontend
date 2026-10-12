import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { GuardianService } from '@/services/School/Guardians/guardian.service';
import type { GuardianPayload, AttachGuardianStudentsPayload, PairingShareUrlPayload } from '@/types/School/Guardians/guardian';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateGuardianMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: GuardianPayload) => GuardianService.createGuardian(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guardians'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateGuardianMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<GuardianPayload> }) => 
      GuardianService.updateGuardian(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guardians'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteGuardianMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => GuardianService.deleteGuardian(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guardians'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useAttachGuardianStudentsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AttachGuardianStudentsPayload }) =>
      GuardianService.attachStudents(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guardians'] });
      queryClient.invalidateQueries({ queryKey: ['school-guardian-pairing'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDetachGuardianStudentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, studentId }: { id: number; studentId: number }) =>
      GuardianService.detachStudent(id, studentId),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guardians'] });
      queryClient.invalidateQueries({ queryKey: ['school-guardian-pairing'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useRevokeStudentGuardianMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ studentId, guardianId }: { studentId: number; guardianId: number }) =>
      GuardianService.revokeStudentGuardian(studentId, guardianId),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guardians'] });
      queryClient.invalidateQueries({ queryKey: ['school-guardian-pairing'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useGeneratePairingShareUrlMutation = () => {
  return useMutation({
    mutationFn: ({ studentId, payload }: { studentId: number; payload: PairingShareUrlPayload }) =>
      GuardianService.generatePairingShareUrl(studentId, payload),
    onSuccess: (res) => {
      toast.success(res.message);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
