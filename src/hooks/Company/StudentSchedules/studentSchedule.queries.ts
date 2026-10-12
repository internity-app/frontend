import { useQuery } from '@tanstack/vue-query';
import { StudentScheduleService } from '@/services/Company/StudentSchedules/studentSchedule.service';
import { useAuthStore } from '@/stores/auth';
import type {
  MonthlyScheduleParams,
  PlacementOptionFilters,
  WorkScheduleOptionFilters,
} from '@/types/Company/StudentSchedules/studentSchedule';
import { computed, type Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useMonthlyScheduleQuery = (params: Ref<MonthlyScheduleParams | null>) => {
  return useQuery({
    queryKey: ['company-student-schedules', 'monthly', params],
    queryFn: () => StudentScheduleService.getMonthlySchedule(params.value as MonthlyScheduleParams),
    enabled: () => !!params.value,
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

/**
 * Daftar penempatan untuk pemilih siswa. Akun perusahaan memakai alokasi (mentor-allocations:read),
 * akun lain memakai penempatan sekolah (placements:read).
 */
export const usePlacementOptionsQuery = (filters: Ref<PlacementOptionFilters>, enabled?: Ref<boolean>) => {
  const authStore = useAuthStore();
  const isCompany = computed(() => authStore.isCompanyUser);

  return useQuery({
    queryKey: ['company-student-schedules', 'placement-options', isCompany, filters],
    queryFn: () => authStore.isCompanyUser
      ? StudentScheduleService.getAllocatedPlacements(filters.value)
      : StudentScheduleService.getSchoolPlacements(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const usePlacementDetailQuery = (id: Ref<number | null>, enabled?: Ref<boolean>) => {
  const authStore = useAuthStore();
  const isCompany = computed(() => authStore.isCompanyUser);

  return useQuery({
    queryKey: ['company-student-schedules', 'placement-detail', isCompany, id],
    queryFn: () => authStore.isCompanyUser
      ? StudentScheduleService.getAllocatedPlacementById(id.value as number)
      : StudentScheduleService.getSchoolPlacementById(id.value as number),
    enabled: () => !!id.value && (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useWorkScheduleOptionsQuery = (filters: Ref<WorkScheduleOptionFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-student-schedules', 'work-schedule-options', filters],
    queryFn: () => StudentScheduleService.getWorkSchedules(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useScheduleFilterOptionsQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-student-schedules', 'filter-options'],
    queryFn: () => StudentScheduleService.getFilterOptions(),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
