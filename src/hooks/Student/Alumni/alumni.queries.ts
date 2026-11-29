import { useQuery } from '@tanstack/vue-query';
import { AlumniPortalService } from '@/services/Student/Alumni/alumni.service';
import type { MaybeRefOrGetter } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useAlumniProfileQuery = () => {
  return useQuery({
    queryKey: ['student-alumni', 'profile'],
    queryFn: () => AlumniPortalService.getProfile(),
    throwOnError: onQueryError,
  });
};

export const useAlumniCertificatesQuery = (enabled?: MaybeRefOrGetter<boolean>) => {
  return useQuery({
    queryKey: ['student-alumni', 'certificates'],
    queryFn: () => AlumniPortalService.getCertificates(),
    enabled,
    throwOnError: onQueryError,
  });
};

export const useLatestTracerQuery = () => {
  return useQuery({
    queryKey: ['student-alumni', 'tracer'],
    queryFn: () => AlumniPortalService.getLatestTracer(),
    throwOnError: onQueryError,
  });
};
