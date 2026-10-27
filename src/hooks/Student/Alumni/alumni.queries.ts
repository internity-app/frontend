import { useQuery } from '@tanstack/vue-query';
import { AlumniPortalService } from '@/services/Student/Alumni/alumni.service';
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

export const useAlumniCertificatesQuery = () => {
  return useQuery({
    queryKey: ['student-alumni', 'certificates'],
    queryFn: () => AlumniPortalService.getCertificates(),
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
