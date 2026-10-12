import { useQuery } from '@tanstack/vue-query';
import { GuardianService } from '@/services/School/Guardians/guardian.service';
import type { GuardianFilters } from '@/types/School/Guardians/guardian';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useGuardiansQuery = (filters: Ref<GuardianFilters>) => {
  return useQuery({
    queryKey: ['school-guardians', filters],
    queryFn: () => GuardianService.getGuardians(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useGuardianDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-guardians', 'detail', id],
    queryFn: () => GuardianService.getGuardianById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useGuardianStudentsQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-guardians', 'students', id],
    queryFn: () => GuardianService.getGuardianStudents(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

// Di bawah prefix 'school-guardians' agar ikut ter-invalidate oleh revoke/attach/detach
export const useStudentGuardiansQuery = (studentId: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-guardians', 'by-student', studentId],
    queryFn: () => GuardianService.getStudentGuardians(studentId.value as number),
    enabled: () => !!studentId.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useClassPairingStatusesQuery = (classId: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-guardian-pairing', classId],
    queryFn: () => GuardianService.getClassPairingStatuses(classId.value as number),
    enabled: () => !!classId.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
